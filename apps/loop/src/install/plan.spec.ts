import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type Spot, plan } from './plan.js';

const dirs: string[] = [];

const fresh = (): Spot => {
  const home = mkdtempSync(join(tmpdir(), 'quantm-plan-home-'));
  const cwd = mkdtempSync(join(tmpdir(), 'quantm-plan-cwd-'));

  dirs.push(home, cwd);

  return { home, cwd };
};

afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

describe('plan', () => {
  it('plans the artifacts for each harness', () => {
    const spot = fresh();
    const list = plan({ harnesses: ['opencode', 'claude'], scope: 'global' }, spot, {
      'SKILL.md': 'skill',
    });

    expect(list.map((action) => action.kind)).toEqual([
      'server',
      'skill',
      'agent',
      'skill',
      'agent',
    ]);
    expect(list[0]?.path).toBe(join(spot.home, '.config', 'opencode', 'opencode.json'));
    expect(list[2]?.path).toBe(join(spot.home, '.config', 'opencode', 'agents', 'flywheel.md'));
  });

  it('shares the skill path between opencode and cursor', () => {
    const list = plan({ harnesses: ['opencode', 'cursor'], scope: 'global' }, fresh(), {
      'SKILL.md': 'skill',
    });
    const skills = list.filter((action) => action.kind === 'skill');

    expect(skills).toHaveLength(1);
    expect(skills[0]?.state).toBe('shared');
  });

  it('marks a conflicting server entry', () => {
    const spot = fresh();
    const file = join(spot.home, '.config', 'opencode', 'opencode.json');

    mkdirSync(join(spot.home, '.config', 'opencode'), { recursive: true });
    writeFileSync(
      file,
      JSON.stringify({ mcp: { servers: { quantm: { type: 'local', command: ['other'] } } } }),
    );

    expect(
      plan({ harnesses: ['opencode'], scope: 'global' }, spot, { 'SKILL.md': 'skill' })[0]?.state,
    ).toBe('conflict');
  });

  it('plans a config action only for changed sources', () => {
    const list = plan({ harnesses: [], scope: 'global', sources: { okf: 'wiki' } }, fresh(), {
      'SKILL.md': 'skill',
    });

    expect(list.map((action) => action.kind)).toEqual(['config']);
    expect(list[0]?.detail).toContain('okf wiki');

    const same = plan(
      { harnesses: [], scope: 'global', sources: { okf: '.okfs', adrs: 'docs' } },
      fresh(),
      { 'SKILL.md': 'skill' },
    );

    expect(same[0]?.state).toBe('same');
    expect(same[0]?.detail).toBe('defaults, no file written');
  });
});
