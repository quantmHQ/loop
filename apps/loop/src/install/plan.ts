import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { parse } from 'jsonc-parser';

import { BUNDLE } from '../tools/loop/entries.js';
import type { Harness, Scope } from './args.js';
import { type State, entry, read, same, state as check } from './edit.js';
import { type Sources, diff, marked, path } from './sources.js';
import { version } from './version.js';

export type Kind = 'server' | 'skill' | 'agent' | 'config' | 'workflows';

export interface Action {
  harness?: Harness;
  kind: Kind;
  path: string;
  state: State;
  detail: string;
  text?: string;
  files?: Record<string, string>;
}

export interface Spot {
  home: string;
  cwd: string;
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

const config = (dir: string): string => {
  const direct = EXT.map(name => join(dir, name));
  const nested = EXT.map(name => join(dir, '.opencode', name));
  const all = [...nested, ...direct];

  return all.find(path => read(path) !== undefined) ?? direct[0] ?? join(dir, 'opencode.json');
};

interface Paths {
  server?: string;
  skill?: string; // undefined when the harness reads skills over the wire
  agent: string;
}

const paths = (harness: Harness, intent: Intent, spot: Spot): Paths => {
  const root = base(intent, spot);
  const global = intent.scope === 'global';

  if (harness === 'opencode')
    return {
      server: global ? config(join(root, '.config', 'opencode')) : config(root),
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

  return { harness, kind, path, state, detail: detail(state), text };
};

const folder = (harness: Harness, directory: string, files: Record<string, string>): Action => {
  const states = Object.entries(files).map(([name, text]) => check(join(directory, name), text));
  const state: State = states.every(s => s === 'same')
    ? 'same'
    : states.some(s => s === 'conflict')
      ? 'conflict'
      : 'new';

  return { harness, kind: 'skill', path: directory, state, detail: detail(state) };
};

const add = (list: Action[], action: Action): void => {
  const hit = list.find(item => item.path === action.path);

  if (hit === undefined) {
    list.push(action);
    return;
  }

  if (hit.state === 'new') hit.state = 'shared';
};

/** The bundled workflow tree, as-is — the install source, never rendered. */
export const workflows = (): Record<string, string> => {
  const root = join(BUNDLE, 'workflows');
  const files: Record<string, string> = {};

  if (!existsSync(root)) return files;

  for (const e of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;

    const path = join(e.parentPath, e.name);

    files[relative(root, path).split(sep).join('/')] = readFileSync(path, 'utf8');
  }

  return files;
};

const configure = (intent: Intent, spot: Spot): Action => {
  const file = path(base(intent, spot), intent.scope);
  const change = diff(file, intent.sources ?? {});
  const keys = Object.keys(change) as (keyof Sources)[];
  const stamp = marked(file, version()) ? [] : [`install ${version()}`];
  const lines = [...keys.map(key => `${key} ${change[key]}`), ...stamp];

  return {
    kind: 'config',
    path: file,
    state: lines.length === 0 ? 'same' : 'new',
    detail: lines.join(' · ') || 'defaults, no file written',
  };
};

/** The workflows copy — one action at the installed root; same only when every file matches, any difference is a conflict. */
const workflowsCopy = (intent: Intent, spot: Spot): Action | undefined => {
  const files = workflows();

  if (Object.keys(files).length === 0) return undefined;

  const path = join(base(intent, spot), '.agents', 'quantm', 'workflows');
  const states = Object.entries(files).map(([name, text]) => check(join(path, name), text));
  const state: State = states.every(s => s === 'same')
    ? 'same'
    : states.some(s => s === 'conflict')
      ? 'conflict'
      : 'new';

  return { kind: 'workflows', path, state, detail: detail(state), files };
};

export const plan = (intent: Intent, spot: Spot, skill: Record<string, string>): Action[] => {
  const list: Action[] = [];

  for (const harness of intent.harnesses) {
    const target = paths(harness, intent, spot);

    if (target.server !== undefined) list.push(server(harness, target.server, KEYS[harness], VALUES[harness]));

    if (target.skill !== undefined) add(list, folder(harness, target.skill, skill));
    add(list, item(harness, 'agent', target.agent, intent.agents[harness]));
  }

  list.push(configure(intent, spot));

  const copy = workflowsCopy(intent, spot);

  if (copy !== undefined) list.push(copy);

  return list;
};
