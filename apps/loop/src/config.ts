import { existsSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

import { read, record, type Warn } from './core/datafile.js';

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

export const AGENT = join('.agents', 'quantm');

const DEFAULTS: Padding = { strategy: 'calendar', record: 2, doc: 2 };

const table = (value: unknown): Raw => record(value) ?? {};

/** Walks up from cwd to the directory that carries `.agents/quantm`; undefined when none exists. */
const discover = (cwd: string): string | undefined => {
  for (let dir = cwd; ; dir = dirname(dir)) {
    if (statSync(join(dir, AGENT), { throwIfNoEntry: false })?.isDirectory()) return dir;

    if (dirname(dir) === dir) return undefined;
  }
};

const resolvePath = (value: string, base: string, home: string): string => {
  const expanded = value === '~' ? home : value.startsWith('~/') ? join(home, value.slice(2)) : value;

  return isAbsolute(expanded) ? expanded : resolve(base, expanded);
};

const width = (value: unknown, key: string, file: string, warn: Warn): number | undefined => {
  if (value === undefined) return undefined;

  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value;

  warn(`${file}: ${key} must be a positive integer`);

  return undefined;
};

const collect = (raw: unknown, file: string, base: string, home: string, warn: Warn): Part => {
  const part: Part = {};
  const raw0 = table(raw);
  const okf = table(raw0.okf).path;

  if (okf !== undefined) {
    if (typeof okf === 'string' && okf.trim() !== '') part.okf = resolvePath(okf.trim(), base, home);
    else warn(`${file}: okf.path must be a non-empty string`);
  }

  const adrs = table(raw0.adrs);
  const path = adrs.path;

  if (path !== undefined) {
    if (typeof path === 'string' && path.trim() !== '') part.adrs = resolvePath(path.trim(), base, home);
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

const resolveConfig = (options: Options = {}): Config => {
  const cwd = resolve(options.cwd ?? process.cwd());
  const home = resolve(options.home ?? homedir());
  const warn = options.warn ?? ((message: string) => console.error(`[config] ${message}`));
  const root = discover(cwd) ?? cwd;

  const user = read(join(home, '.config', 'quantm'), 'config', warn);
  const project = read(root, 'quantm', warn);
  const merged = {
    ...(user === undefined ? {} : collect(user.data, user.file, home, home, warn)),
    ...(project === undefined ? {} : collect(project.data, project.file, root, home, warn)),
  };

  return {
    root,
    okf: { path: merged.okf ?? join(root, '.okfs') },
    adrs: { path: merged.adrs ?? join(root, 'docs') },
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
const loadConfig = (): Config => (cached ??= resolveConfig());

/** The roots a rendered page or a resolved command receives. */
export interface Facts {
  adrs: string;
  okf: string;
}

/** Project-relative roots for template prose; absolute when outside the project. */
const paths = (resolved: Config): Facts => {
  const display = (path: string): string => {
    const rel = relative(resolved.root, path);

    return rel === '' ? '.' : rel.startsWith('..') || isAbsolute(rel) ? path : rel;
  };

  return { adrs: display(resolved.adrs.path), okf: display(resolved.okf.path) };
};

const exists = (path: string): boolean => existsSync(resolve(loadConfig().root, path));

export const config = { resolve: resolveConfig, load: loadConfig, paths, discover, exists };
