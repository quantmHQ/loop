import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

import { parse } from 'smol-toml';

export interface Padding {
  strategy: 'serial' | 'calendar';
  record: number;
  doc: number;
}

export interface Claim {
  source: 'filesystem';
  padding: Padding;
}

export interface Config {
  /** Project root: the directory that carries `.agents`, or cwd when none exists. */
  root: string;
  /** OKF bundle root. */
  okf: { path: string };
  /** Records root: the parent of claim-named folders and documents. */
  adrs: { path: string };
  claim: Claim;
}

export interface Options {
  cwd?: string;
  home?: string;
  warn?: (message: string) => void;
}

interface Part {
  okf?: string;
  adrs?: string;
  source?: 'filesystem';
  strategy?: 'serial' | 'calendar';
  record?: number;
  doc?: number;
}

type Raw = Record<string, unknown>;
type Warn = (message: string) => void;

const AGENT = join('.agents', 'quantm');

const DEFAULTS: Padding = { strategy: 'serial', record: 5, doc: 2 };

const table = (value: unknown): Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Raw) : {};

/** Walks up from cwd to the directory that carries `.agents`; cwd when none exists. */
const locate = (cwd: string): string => {
  for (let dir = cwd; ; dir = dirname(dir)) {
    if (existsSync(join(dir, AGENT))) return dir;

    if (dirname(dir) === dir) return cwd;
  }
};

const read = (file: string, warn: Warn): Raw => {
  if (!existsSync(file)) return {};

  try {
    return table(parse(readFileSync(file, 'utf8')));
  } catch (err) {
    warn(`${file}: ${(err as Error).message}`);

    return {};
  }
};

const resolvePath = (value: string, base: string, home: string): string => {
  const expanded =
    value === '~' ? home : value.startsWith('~/') ? join(home, value.slice(2)) : value;

  return isAbsolute(expanded) ? expanded : resolve(base, expanded);
};

const width = (value: unknown, key: string, file: string, warn: Warn): number | undefined => {
  if (value === undefined) return undefined;

  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value;

  warn(`${file}: ${key} must be a positive integer`);

  return undefined;
};

const collect = (raw: Raw, file: string, base: string, home: string, warn: Warn): Part => {
  const part: Part = {};
  const okf = table(raw.okf).path;

  if (okf !== undefined) {
    if (typeof okf === 'string' && okf.trim() !== '')
      part.okf = resolvePath(okf.trim(), base, home);
    else warn(`${file}: okf.path must be a non-empty string`);
  }

  const adrs = table(raw.adrs);
  const path = adrs.path;

  if (path !== undefined) {
    if (typeof path === 'string' && path.trim() !== '')
      part.adrs = resolvePath(path.trim(), base, home);
    else warn(`${file}: adrs.path must be a non-empty string`);
  }

  const claim = table(adrs.claim);
  const source = claim.source;

  if (source !== undefined) {
    if (source === 'filesystem') part.source = 'filesystem';
    else warn(`${file}: adrs.claim.source must be "filesystem"`);
  }

  const padding = table(table(claim.filesystem).padding);
  const strategy = padding.strategy;

  if (strategy !== undefined) {
    if (strategy === 'serial' || strategy === 'calendar') part.strategy = strategy;
    else warn(`${file}: adrs.claim.filesystem.padding.strategy must be "serial" or "calendar"`);
  }

  const record = width(padding.record, 'adrs.claim.filesystem.padding.record', file, warn);
  const doc = width(padding.doc, 'adrs.claim.filesystem.padding.doc', file, warn);

  if (record !== undefined) part.record = record;
  if (doc !== undefined) part.doc = doc;

  return part;
};

/** Nearest `adrs` bundle that carries a wiki, else `<root>/adrs`. */
const nearest = (root: string, cwd: string): string => {
  for (let dir = cwd; ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'adrs', 'wiki'))) return join(dir, 'adrs');

    if (dirname(dir) === dir) return join(root, 'adrs');
  }
};

export const resolveConfig = (options: Options = {}): Config => {
  const cwd = resolve(options.cwd ?? process.cwd());
  const home = resolve(options.home ?? homedir());
  const warn = options.warn ?? ((message: string) => console.error(`[config] ${message}`));
  const root = locate(cwd);

  const userFile = join(home, AGENT, 'config.toml');
  const projectFile = join(root, AGENT, 'config.toml');
  const user = collect(read(userFile, warn), userFile, home, home, warn);
  const project = collect(read(projectFile, warn), projectFile, root, home, warn);
  const merged = { ...user, ...project };

  return {
    root,
    okf: { path: merged.okf ?? nearest(root, cwd) },
    adrs: { path: merged.adrs ?? join(root, 'adrs', 'src') },
    claim: {
      source: merged.source ?? 'filesystem',
      padding: {
        strategy: merged.strategy ?? DEFAULTS.strategy,
        record: merged.record ?? DEFAULTS.record,
        doc: merged.doc ?? DEFAULTS.doc,
      },
    },
  };
};

let cached: Config | undefined;

/** Process configuration, read once. Never throws on a bad file. */
export const loadConfig = (): Config => (cached ??= resolveConfig());

/** Project-relative roots for template prose; absolute when outside the project. */
export const paths = (config: Config): { adrs: string; okf: string } => {
  const display = (path: string): string => {
    const rel = relative(config.root, path);

    return rel === '' ? '.' : rel.startsWith('..') || isAbsolute(rel) ? path : rel;
  };

  return { adrs: display(config.adrs.path), okf: display(config.okf.path) };
};
