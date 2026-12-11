import { join } from 'node:path';

import { parse } from 'jsonc-parser';

import type { Harness, Scope } from './args.js';
import { flywheel } from '../agents/flywheel.js';
import { type State, entry, read, same, state as check } from './edit.js';
import { type Sources, diff } from './sources.js';

export type Kind = 'server' | 'skill' | 'agent' | 'config';

export interface Action {
  harness?: Harness;
  kind: Kind;
  path: string;
  state: State;
  detail: string;
}

export interface Spot {
  home: string;
  cwd: string;
}

export interface Intent {
  harnesses: Harness[];
  scope: Scope;
  sources?: Sources;
}

export const OPENCODE = { type: 'local', command: ['npx', '-y', '@quantm.io/loop'] };

export const CURSOR = { type: 'stdio', command: 'npx', args: ['-y', '@quantm.io/loop'] };

const KEYS = { opencode: ['mcp', 'servers', 'quantm'], cursor: ['mcpServers', 'quantm'] };

const EXT = ['opencode.json', 'opencode.jsonc'];

const base = (intent: Intent, spot: Spot): string =>
  intent.scope === 'global' ? spot.home : spot.cwd;

const config = (dir: string): string => {
  const direct = EXT.map((name) => join(dir, name));
  const nested = EXT.map((name) => join(dir, '.opencode', name));
  const all = [...nested, ...direct];

  return all.find((path) => read(path) !== undefined) ?? direct[0] ?? join(dir, 'opencode.json');
};

interface Paths {
  server?: string;
  skill: string;
  agent: string;
}

const paths = (harness: Harness, intent: Intent, spot: Spot): Paths => {
  const root = base(intent, spot);
  const global = intent.scope === 'global';

  if (harness === 'opencode')
    return {
      server: global ? config(join(root, '.config', 'opencode')) : config(root),
      skill: join(root, '.agents', 'skills', 'qtm'),
      agent: global
        ? join(root, '.config', 'opencode', 'agents', 'flywheel.md')
        : join(root, '.opencode', 'agents', 'flywheel.md'),
    };

  if (harness === 'claude')
    return {
      skill: join(root, '.claude', 'skills', 'qtm'),
      agent: join(root, '.claude', 'agents', 'flywheel.md'),
    };

  return {
    server: join(root, '.cursor', 'mcp.json'),
    skill: join(root, '.agents', 'skills', 'qtm'),
    agent: join(root, '.cursor', 'agents', 'flywheel.md'),
  };
};

const detail = (state: State, name?: string): string => {
  if (state === 'new') return name === undefined ? 'new' : `+ ${name}`;
  if (state === 'same') return 'already installed';
  if (state === 'shared') return 'shared';
  if (state === 'unreadable') return 'cannot edit (invalid JSON)';

  return 'conflict (use --force)';
};

const server = (harness: Harness, path: string, keys: string[], value: unknown): Action => {
  const text = read(path);
  const now = entry(text, keys);
  let state: State = 'new';

  if (text !== undefined && text.trim() !== '') {
    if (now !== undefined) state = same(now, value) ? 'same' : 'conflict';
    else if (parse(text) === undefined) state = 'unreadable';
  }

  return { harness, kind: 'server', path, state, detail: detail(state, 'MCP server "quantm"') };
};

const item = (harness: Harness, kind: Kind, path: string, text: string): Action => {
  const state = check(path, text);

  return { harness, kind, path, state, detail: detail(state) };
};

const folder = (harness: Harness, directory: string, files: Record<string, string>): Action => {
  const states = Object.entries(files).map(([name, text]) => check(join(directory, name), text));
  const state: State = states.every((s) => s === 'same')
    ? 'same'
    : states.some((s) => s === 'conflict')
      ? 'conflict'
      : 'new';

  return { harness, kind: 'skill', path: directory, state, detail: detail(state) };
};

const add = (list: Action[], action: Action): void => {
  const hit = list.find((item) => item.path === action.path);

  if (hit === undefined) {
    list.push(action);
    return;
  }

  if (hit.state === 'new') hit.state = 'shared';
};

const configure = (intent: Intent, spot: Spot): Action | undefined => {
  if (intent.sources === undefined) return undefined;

  const path = join(base(intent, spot), '.agents', 'quantm', 'config.toml');
  const change = diff(path, intent.sources);
  const keys = Object.keys(change) as (keyof Sources)[];

  return {
    kind: 'config',
    path,
    state: keys.length === 0 ? 'same' : 'new',
    detail:
      keys.length === 0
        ? 'defaults, no file written'
        : keys.map((key) => `${key} ${change[key]}`).join(' · '),
  };
};

export const plan = (intent: Intent, spot: Spot, skill: Record<string, string>): Action[] => {
  const list: Action[] = [];

  for (const harness of intent.harnesses) {
    const target = paths(harness, intent, spot);

    if (target.server !== undefined) {
      const keys = harness === 'opencode' ? KEYS.opencode : KEYS.cursor;
      const value = harness === 'opencode' ? OPENCODE : CURSOR;

      list.push(server(harness, target.server, keys, value));
    }

    add(list, folder(harness, target.skill, skill));
    add(list, item(harness, 'agent', target.agent, flywheel(harness)));
  }

  const config = configure(intent, spot);

  if (config !== undefined) list.push(config);

  return list;
};
