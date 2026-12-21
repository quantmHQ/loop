import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { assemble, assembled, load, promotion, skip, stamp, uncovered } from './sync.js';
import { version } from '../install/version.js';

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
    expect(skip('okf/lint/_cmds/__pycache__/mechanical.cpython-313.pyc')).toBe(true);
    expect(skip('lean/charter.njk')).toBe(false);
    expect(skip('okf/lint/_cmds/mechanical.py')).toBe(false);
  });
});

describe('stamp', () => {
  it('merges marks and stays sorted and idempotent', () => {
    const root = fresh();
    const path = join(root, 'apps', 'loop', 'sync-manifest.json');
    const a = { source: 'live/a.md', source_hash: 'sha-a', hash: 'sha-a' };

    stamp(path, { 'seed/a.md': a });
    stamp(path, { 'seed/b.md': { ...a, source: 'live/b.md' } });
    stamp(path, { 'seed/b.md': { ...a, source: 'live/b.md' } });

    const text = load(path);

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

    expect(promotion(root)).toEqual({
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
    stamp(join(root, 'apps', 'loop', 'sync-manifest.json'), {
      'apps/loop/src/prompts/workflows/lean/charter.njk': { source: 'live', source_hash: 'a', hash: 'b' },
    });

    expect(uncovered(root)).toEqual(['lab/observe.njk']);
  });
});

describe('assemble', () => {
  it('mirrors the seed, stamps the manifest, and re-runs clean', () => {
    const root = fresh();

    assemble(root);

    const stamped = load(join(root, 'apps', 'loop', 'sync-manifest.json'));
    const marks = Object.keys(stamped).filter(key => key.startsWith('apps/loop/plugin/'));

    expect(marks.length).toBeGreaterThan(0);
    expect(stamped['apps/loop/plugin/plugin.json']).toBeDefined();

    const manifest = JSON.parse(readFileSync(join(root, 'apps', 'loop', 'plugin', 'plugin.json'), 'utf8')) as {
      version: string;
    };

    expect(manifest.version).toBe(version());
    expect(manifest.$schema).toBe('https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
    expect(existsSync(join(root, 'apps', 'loop', 'plugin', 'assets', 'icon.png'))).toBe(true);

    const rules = readFileSync(join(root, 'apps', 'loop', 'plugin', 'rules', 'AGENTS.md'), 'utf8');

    expect(rules).toContain('This project is governed by');
    expect(rules).not.toContain('quantm:begin');

    expect(assembled(root)).toEqual({ stale: [], missing: [] });

    assemble(root);

    expect(assembled(root)).toEqual({ stale: [], missing: [] });
  });

  it('names drift after the mirror is edited', () => {
    const root = fresh();

    assemble(root);
    writeFileSync(join(root, 'apps', 'loop', 'plugin', 'README.md'), 'edited');

    expect(assembled(root)).toEqual({ stale: ['README.md'], missing: [] });
  });
});
