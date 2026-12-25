import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { Harness } from './args';
import { type Spot } from './detect';
import { plan } from './plan';
import { VERSION } from './version';

const dirs: string[] = [];

const agents: Record<Harness, string> = {
  opencode: 'opencode agent',
  claude: 'claude agent',
  cursor: 'cursor agent',
};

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
    const list = plan.make({ harnesses: ['opencode', 'claude'], scope: 'global', agents }, spot, {
      'qtm/SKILL.md': 'skill',
    });

    expect(list.map(action => action.kind)).toEqual([
      'server',
      'skill',
      'agent',
      'server',
      'agent',
      'config',
      'workflows',
    ]);
    expect(list[0]?.path).toBe(join(spot.home, '.config', 'opencode', 'opencode.json'));
    expect(list[2]?.path).toBe(join(spot.home, '.config', 'opencode', 'agents', 'flywheel.md'));
  });

  it('plans the claude project server at .mcp.json', () => {
    const spot = fresh();
    const list = plan.make({ harnesses: ['claude'], scope: 'project', agents }, spot, { 'qtm/SKILL.md': 'skill' });
    const action = list.find(item => item.kind === 'server');

    expect(action?.path).toBe(join(spot.cwd, '.mcp.json'));
    expect(action?.state).toBe('new');
  });

  it('plans the claude global server at .claude.json', () => {
    const spot = fresh();
    const list = plan.make({ harnesses: ['claude'], scope: 'global', agents }, spot, { 'qtm/SKILL.md': 'skill' });
    const action = list.find(item => item.kind === 'server');

    expect(action?.path).toBe(join(spot.home, '.claude.json'));
    expect(action?.state).toBe('new');
  });

  it('reads an equal claude server entry as installed', () => {
    const spot = fresh();
    const file = join(spot.home, '.claude.json');

    writeFileSync(
      file,
      JSON.stringify({ mcpServers: { quantm: { type: 'stdio', command: 'npx', args: ['-y', '@quantm.io/loop'] } } }),
    );

    const list = plan.make({ harnesses: ['claude'], scope: 'global', agents }, spot, { 'qtm/SKILL.md': 'skill' });

    expect(list.find(item => item.kind === 'server')?.state).toBe('same');
  });

  it('marks a claude server entry with different args as conflicting', () => {
    const spot = fresh();
    const file = join(spot.home, '.claude.json');

    writeFileSync(file, JSON.stringify({ mcpServers: { quantm: { type: 'stdio', command: 'npx', args: ['other'] } } }));

    const list = plan.make({ harnesses: ['claude'], scope: 'global', agents }, spot, { 'qtm/SKILL.md': 'skill' });

    expect(list.find(item => item.kind === 'server')?.state).toBe('conflict');
  });

  it('marks an unreadable claude server file', () => {
    const spot = fresh();
    const file = join(spot.home, '.claude.json');

    writeFileSync(file, 'not json');

    const list = plan.make({ harnesses: ['claude'], scope: 'global', agents }, spot, { 'qtm/SKILL.md': 'skill' });

    expect(list.find(item => item.kind === 'server')?.state).toBe('unreadable');
  });

  it('plans one server action per harness', () => {
    const spot = fresh();
    const list = plan.make({ harnesses: ['opencode', 'claude', 'cursor'], scope: 'global', agents }, spot, {
      'qtm/SKILL.md': 'skill',
    });
    const servers = list.filter(action => action.kind === 'server');

    expect(servers.map(action => action.harness)).toEqual(['opencode', 'claude', 'cursor']);
    expect(servers.map(action => action.path)).toEqual([
      join(spot.home, '.config', 'opencode', 'opencode.json'),
      join(spot.home, '.claude.json'),
      join(spot.home, '.cursor', 'mcp.json'),
    ]);
  });

  it('shares the skill path between opencode and cursor', () => {
    const list = plan.make({ harnesses: ['opencode', 'cursor'], scope: 'global', agents }, fresh(), {
      'qtm/SKILL.md': 'skill',
    });
    const skills = list.filter(action => action.kind === 'skill');

    expect(skills).toHaveLength(1);
    expect(skills[0]?.state).toBe('shared');
  });

  it('marks a conflicting server entry', () => {
    const spot = fresh();
    const file = join(spot.home, '.config', 'opencode', 'opencode.json');

    mkdirSync(join(spot.home, '.config', 'opencode'), { recursive: true });
    writeFileSync(file, JSON.stringify({ mcp: { servers: { quantm: { type: 'local', command: ['other'] } } } }));

    expect(
      plan.make({ harnesses: ['opencode'], scope: 'global', agents }, spot, { 'qtm/SKILL.md': 'skill' })[0]?.state,
    ).toBe('conflict');
  });

  it('plans a config action for changed sources', () => {
    const spot = fresh();
    const list = plan.make({ harnesses: [], scope: 'global', sources: { okf: 'wiki' }, agents }, spot, {
      'qtm/SKILL.md': 'skill',
    });

    expect(list.map(action => action.kind)).toEqual(['config', 'workflows']);
    expect(list[0]?.path).toBe(join(spot.home, '.config', 'quantm', 'config.toml'));
    expect(list[0]?.state).toBe('new');
  });

  it('plans the project config at quantm.toml', () => {
    const spot = fresh();
    const list = plan.make({ harnesses: [], scope: 'project', sources: { adrs: 'records' }, agents }, spot, {
      'qtm/SKILL.md': 'skill',
    });

    expect(list.find(action => action.kind === 'config')?.path).toBe(join(spot.cwd, 'quantm.toml'));
  });

  it('plans the install marker on a fresh install', () => {
    const spot = fresh();
    const list = plan.make({ harnesses: [], scope: 'global', agents }, spot, { 'qtm/SKILL.md': 'skill' });
    const action = list.find(item => item.kind === 'config');

    expect(action?.state).toBe('new');
  });

  it('marks the config same when sources match and the marker is current', () => {
    const spot = fresh();
    const file = join(spot.home, '.config', 'quantm', 'config.toml');

    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `[install]\nversion = "${VERSION}"\n`);

    const action = plan
      .make({ harnesses: [], scope: 'global', agents }, spot, { 'qtm/SKILL.md': 'skill' })
      .find(item => item.kind === 'config');

    expect(action?.state).toBe('same');
  });

  it('plans one workflows action at the installed root', () => {
    const spot = fresh();
    const list = plan.make({ harnesses: ['opencode'], scope: 'global', agents }, spot, { 'qtm/SKILL.md': 'skill' });
    const action = list.find(item => item.kind === 'workflows');

    expect(action?.path).toBe(join(spot.home, '.agents', 'quantm', 'workflows'));
    expect(action?.state).toBe('new');
    expect(Object.keys(action?.files ?? {}).length).toBeGreaterThan(0);
  });

  it('plans project workflows at the project root', () => {
    const spot = fresh();
    const list = plan.make({ harnesses: ['opencode'], scope: 'project', agents }, spot, { 'qtm/SKILL.md': 'skill' });

    expect(list.find(item => item.kind === 'workflows')?.path).toBe(join(spot.cwd, '.agents', 'quantm', 'workflows'));
  });

  it('marks installed workflows same only when every file matches', () => {
    const spot = fresh();
    const action = plan
      .make({ harnesses: ['opencode'], scope: 'global', agents }, spot, {
        'qtm/SKILL.md': 'skill',
      })
      .find(item => item.kind === 'workflows');

    for (const [name, text] of Object.entries(action?.files ?? {})) {
      const path = join(action?.path ?? '', name);

      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    }

    expect(
      plan
        .make({ harnesses: ['opencode'], scope: 'global', agents }, spot, { 'qtm/SKILL.md': 'skill' })
        .find(item => item.kind === 'workflows')?.state,
    ).toBe('same');

    const first = Object.keys(action?.files ?? {})[0];

    writeFileSync(join(action?.path ?? '', first ?? ''), 'edited');

    expect(
      plan
        .make({ harnesses: ['opencode'], scope: 'global', agents }, spot, { 'qtm/SKILL.md': 'skill' })
        .find(item => item.kind === 'workflows')?.state,
    ).toBe('conflict');
  });

  it('carries the supplied agent text without rendering', () => {
    const spot = fresh();
    const list = plan.make({ harnesses: ['opencode'], scope: 'global', agents }, spot, { 'qtm/SKILL.md': 'skill' });
    const action = list.find(item => item.kind === 'agent');

    expect(action?.text).toBe(agents.opencode);

    mkdirSync(join(spot.home, '.config', 'opencode', 'agents'), { recursive: true });
    writeFileSync(join(spot.home, '.config', 'opencode', 'agents', 'flywheel.md'), agents.opencode);

    const same = plan
      .make({ harnesses: ['opencode'], scope: 'global', agents }, spot, { 'qtm/SKILL.md': 'skill' })
      .find(item => item.kind === 'agent');

    expect(same?.state).toBe('same');
  });

  it('targets the harness skills root and keeps the record prefix in the keys', () => {
    const spot = fresh();
    const list = plan.make({ harnesses: ['opencode', 'claude', 'cursor'], scope: 'global', agents }, spot, {
      'qtm/SKILL.md': 'skill',
      'instruct/SKILL.md': 'skill',
    });
    const skills = list.filter(action => action.kind === 'skill');
    const paths = skills.map(action => action.path);

    expect(skills).toHaveLength(1);
    expect(paths).toContain(join(spot.home, '.agents', 'skills'));
    expect(paths).not.toContain(join(spot.home, '.claude', 'skills'));
    expect(paths).not.toContain(join(spot.home, '.agents', 'skills', 'qtm'));
  });

  it('plans no skill copy for claude', () => {
    const list = plan.make({ harnesses: ['claude'], scope: 'global', agents }, fresh(), { 'qtm/SKILL.md': 'skill' });

    expect(list.map(action => action.kind)).toEqual(['server', 'agent', 'config', 'workflows']);
  });
});
