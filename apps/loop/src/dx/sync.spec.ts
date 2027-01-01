import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { VERSION } from '~/install';

import { sync } from './sync';

interface Plugin {
  $schema: string;
  version: string;
}

const dirs: string[] = [];

const fresh = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'quantm-sync-'));

  dirs.push(dir);

  return dir;
};

const plant = (dir: string, rel: string, text: string): void => {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), text);
};

afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

describe('skip', () => {
  it('names bytecode only', () => {
    expect(sync.skip('okf/lint/_cmds/__pycache__/mechanical.cpython-313.pyc')).toBe(true);
    expect(sync.skip('lean/charter.njk')).toBe(false);
    expect(sync.skip('okf/lint/_cmds/mechanical.py')).toBe(false);
  });
});

describe('stamp', () => {
  it('merges marks and stays sorted and idempotent', () => {
    const root = fresh();
    const path = join(root, 'apps', 'loop', 'sync-manifest.json');
    const a = { source: 'live/a.md', source_hash: 'sha-a', hash: 'sha-a' };

    sync.stamp(path, { 'seed/a.md': a });
    sync.stamp(path, { 'seed/b.md': { ...a, source: 'live/b.md' } });
    sync.stamp(path, { 'seed/b.md': { ...a, source: 'live/b.md' } });

    const text = sync.load(path);

    expect(Object.keys(text)).toEqual(['seed/a.md', 'seed/b.md']);
    expect(text['seed/b.md']).toEqual({ source: 'live/b.md', source_hash: 'sha-a', hash: 'sha-a' });
  });
});

describe('promotion', () => {
  it('classifies live vs seed drift and skips bytecode', () => {
    const root = fresh();
    const live = join(root, '.agents', 'quantm', 'workflows');
    const seed = join(root, 'apps', 'loop', 'src', 'prompts', 'workflows');

    plant(live, 'lean/charter.njk', 'live charter');
    plant(seed, 'lean/charter.njk', 'seed charter');
    plant(live, 'lab/observe.njk', 'observe');
    plant(seed, 'core/step.njk', 'step');
    plant(live, 'okf/_cmds/__pycache__/x.cpython-313.pyc', 'old');
    plant(seed, 'okf/_cmds/__pycache__/x.cpython-313.pyc', 'new');

    expect(sync.drift(root)).toEqual({
      changed: ['lean/charter.njk'],
      added: ['lab/observe.njk'],
      gone: ['core/step.njk'],
    });
  });
});

describe('uncovered', () => {
  it('names seed files the manifest does not stamp', () => {
    const root = fresh();
    const seed = join(root, 'apps', 'loop', 'src', 'prompts', 'workflows');

    plant(seed, 'lean/charter.njk', 'charter');
    plant(seed, 'lab/observe.njk', 'observe');
    sync.stamp(join(root, 'apps', 'loop', 'sync-manifest.json'), {
      'apps/loop/src/prompts/workflows/lean/charter.njk': { source: 'live', source_hash: 'a', hash: 'b' },
    });

    expect(sync.uncovered(root)).toEqual(['lab/observe.njk']);
  });
});

describe('assemble', () => {
  it('builds the mirror and leaves the manifest to committed surfaces', () => {
    const root = fresh();

    sync.assemble(root);

    expect(existsSync(join(root, 'apps', 'loop', 'sync-manifest.json'))).toBe(false);

    const manifest = JSON.parse(readFileSync(join(root, 'apps', 'loop', 'dist', 'plugin', 'plugin.json'), 'utf8')) as Plugin;

    expect(manifest.$schema).toBe('https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
    expect(manifest.version).toBe(VERSION);
    expect(existsSync(join(root, 'apps', 'loop', 'dist', 'plugin', 'assets', 'icon.png'))).toBe(true);
    expect(existsSync(join(root, 'apps', 'loop', 'dist', 'skills', 'qtm', 'SKILL.md'))).toBe(true);

    const rules = readFileSync(join(root, 'apps', 'loop', 'dist', 'plugin', 'rules', 'AGENTS.md'), 'utf8');

    expect(rules).toContain('This project is governed by');
    expect(rules).not.toContain('quantm:begin');

    expect(sync.assembled(root)).toEqual({ changed: [], added: [] });

    sync.assemble(root);

    expect(sync.assembled(root)).toEqual({ changed: [], added: [] });
  });

  it('names drift after the mirror is edited', () => {
    const root = fresh();

    sync.assemble(root);
    writeFileSync(join(root, 'apps', 'loop', 'dist', 'plugin', 'README.md'), 'edited');

    expect(sync.assembled(root)).toEqual({ changed: ['README.md'], added: [] });
  });
});

describe('audit and broken links', () => {
  it('reads the render fresh after assemble and stale after an edit', () => {
    const root = fresh();

    sync.assemble(root);

    expect(sync.audit(root)).toEqual({ changed: [], added: [] });
    writeFileSync(join(root, 'apps', 'loop', 'dist', 'skills', 'qtm', 'SKILL.md'), 'edited');

    expect(sync.audit(root)).toEqual({ changed: ['skills/qtm/SKILL.md'], added: [] });
  });

  it('names absent, real-copy, and dangling links', () => {
    const root = fresh();

    expect(sync.broken(root)).toEqual([
      '.agents/skills/instruct',
      '.agents/skills/krisp',
      '.agents/skills/qtm',
      '.opencode/agents/flywheel.md',
    ]);

    sync.assemble(root);
    mkdirSync(join(root, '.agents', 'skills', 'qtm'), { recursive: true });
    symlinkSync(join(root, 'apps', 'loop', 'dist', 'skills', 'krisp'), join(root, '.agents', 'skills', 'krisp'));
    mkdirSync(join(root, '.opencode', 'agents'), { recursive: true });
    symlinkSync('nowhere', join(root, '.opencode', 'agents', 'flywheel.md'));

    expect(sync.broken(root)).toEqual([
      '.agents/skills/instruct',
      '.agents/skills/qtm',
      '.opencode/agents/flywheel.md',
    ]);
  });
});
