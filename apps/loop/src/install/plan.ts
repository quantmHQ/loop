import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parse } from 'jsonc-parser';

import { config, type Scope, type Sources } from '~/config';
import { BUNDLE, files, type Tree } from '~/core';

import type { Harness } from './args';
import { type Spot } from './detect';
import { edit, type State } from './edit';
import { sources } from './sources';
import { VERSION } from './version';

export type Target = 'server' | 'skill' | 'agent' | 'config' | 'workflows';

export interface Action {
  harness?: Harness;
  kind: Target;
  path: string;
  state: State;
  text?: string;
  files?: Tree;
}

export interface Intent {
  harnesses: Harness[];
  scope: Scope;
  sources?: Sources;
  agents: Record<Harness, string>;
}

export const OPENCODE = { type: 'local', command: ['npx', '-y', '@quantm.io/loop'] };

export const CURSOR = { type: 'stdio', command: 'npx', args: ['-y', '@quantm.io/loop'] };

export const CLAUDE = { type: 'stdio', command: 'npx', args: ['-y', '@quantm.io/loop'] };

export const KEYS: Record<Harness, string[]> = {
  opencode: ['mcp', 'servers', 'quantm'],
  claude: ['mcpServers', 'quantm'],
  cursor: ['mcpServers', 'quantm'],
};

export const VALUES: Record<Harness, unknown> = { opencode: OPENCODE, claude: CLAUDE, cursor: CURSOR };

const EXT = ['opencode.json', 'opencode.jsonc'];

const base = (intent: Intent, spot: Spot): string => (intent.scope === 'global' ? spot.home : spot.cwd);

const file = (dir: string): string => {
  const direct = EXT.map(name => join(dir, name));
  const nested = EXT.map(name => join(dir, '.opencode', name));

  return [...nested, ...direct].find(p => edit.read(p) !== undefined) ?? direct[0];
};

interface Paths {
  server?: string;
  skill?: string;
  agent: string;
}

const paths = (harness: Harness, intent: Intent, spot: Spot): Paths => {
  const root = base(intent, spot);
  const global = intent.scope === 'global';

  if (harness === 'opencode')
    return {
      server: global ? file(join(root, '.config', 'opencode')) : file(root),
      skill: join(root, '.agents', 'skills'),
      agent: global
        ? join(root, '.config', 'opencode', 'agents', 'flywheel.md')
        : join(root, '.opencode', 'agents', 'flywheel.md'),
    };

  if (harness === 'claude')
    // Skills are served by the quantm server itself (main.ts, extensions: [skills]),
    // and claude's client reads them over MCP. A .claude/skills copy only duplicates
    // the served catalog — it was never intentional. Do not reintroduce it.
    return {
      server: join(root, global ? '.claude.json' : '.mcp.json'),
      agent: join(root, '.claude', 'agents', 'flywheel.md'),
    };

  return {
    server: join(root, '.cursor', 'mcp.json'),
    skill: join(root, '.agents', 'skills'),
    agent: join(root, '.cursor', 'agents', 'flywheel.md'),
  };
};

const server = (harness: Harness, path: string, keys: string[], value: unknown): Action => {
  const text = edit.read(path);
  const now = edit.entry(text, keys);
  let state: State = 'new';

  if (text !== undefined && text.trim() !== '') {
    if (now !== undefined) state = edit.same(now, value) ? 'same' : 'conflict';
    else if (parse(text) === undefined) state = 'unreadable';
  }

  return { harness, kind: 'server', path, state };
};

const item = (harness: Harness, kind: Target, path: string, text: string): Action => ({
  harness,
  kind,
  path,
  state: edit.state(path, text),
  text,
});

const fold = (path: string, tree: Tree): State => {
  const states = Object.entries(tree).map(([name, text]) => edit.state(join(path, name), text));

  return states.every(s => s === 'same') ? 'same' : states.some(s => s === 'conflict') ? 'conflict' : 'new';
};

const add = (list: Action[], action: Action): void => {
  const hit = list.find(other => other.path === action.path);

  if (hit === undefined) {
    list.push(action);
    return;
  }

  if (hit.state === 'new') hit.state = 'shared';
};

const tree = (): Tree =>
  Object.fromEntries(
    files.tree(join(BUNDLE, 'workflows')).map(leaf => [leaf.at.join('/'), readFileSync(leaf.path, 'utf8')]),
  );

const configure = (intent: Intent, spot: Spot): Action => {
  const at = config.file(base(intent, spot), intent.scope);
  const change = sources.diff(at, intent.sources ?? {});
  const keys = Object.keys(change) as (keyof Sources)[];
  const mark = sources.marked(at, VERSION) ? [] : [`install ${VERSION}`];

  return {
    kind: 'config',
    path: at,
    state: keys.length + mark.length === 0 ? 'same' : 'new',
  };
};

const copy = (intent: Intent, spot: Spot): Action | undefined => {
  const bundled = tree();

  if (Object.keys(bundled).length === 0) return undefined;

  const path = join(base(intent, spot), '.agents', 'quantm', 'workflows');

  return { kind: 'workflows', path, state: fold(path, bundled), files: bundled };
};

const make = (intent: Intent, spot: Spot, skill: Tree): Action[] => {
  const list: Action[] = [];

  for (const harness of intent.harnesses) {
    const target = paths(harness, intent, spot);

    if (target.server !== undefined) list.push(server(harness, target.server, KEYS[harness], VALUES[harness]));

    if (target.skill !== undefined)
      add(list, { harness, kind: 'skill', path: target.skill, state: fold(target.skill, skill) });
    add(list, item(harness, 'agent', target.agent, intent.agents[harness]));
  }

  list.push(configure(intent, spot));

  const copied = copy(intent, spot);

  if (copied !== undefined) list.push(copied);

  return list;
};

export const plan = { tree, make };
