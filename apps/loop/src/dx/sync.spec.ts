import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { load, promotion, skip, stamp, uncovered } from './sync.js';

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
