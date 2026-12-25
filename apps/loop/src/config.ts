import { existsSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve as absolute } from 'node:path';

import { datafile, type Warn } from '~/core';

export type Scope = 'global' | 'project';

export interface Padding {
  strategy: 'serial' | 'calendar';
  rec: number;
  doc: number;
}

export interface Claim {
  source: 'filesystem';
  padding: Padding;
}

export interface Root {
  path: string;
}

export interface Config {
  root: string;
  okf: Root;
  adrs: Root;
  claim: Claim;
}

export interface Options {
  cwd?: string;
  home?: string;
  root?: string;
  warn?: Warn;
}

export interface Sources {
  okf?: string;
  adrs?: string;
  source?: 'filesystem';
  strategy?: 'serial' | 'calendar';
  rec?: number;
  doc?: number;
}

export interface Facts {
  adrs: string;
  okf: string;
}

export const AGENT = join('.agents', 'quantm');

export const WARN: Warn = message => console.error(`[config] ${message}`);

export interface Roots {
  okf: string;
  adrs: string;
}

export const ROOTS: Roots = { okf: '.okfs', adrs: 'docs' };

const DEFAULTS: Padding = { strategy: 'calendar', rec: 2, doc: 2 };

const discover = (cwd: string): string | undefined => {
  for (let dir = cwd; ; dir = dirname(dir)) {
    if (statSync(join(dir, AGENT), { throwIfNoEntry: false })?.isDirectory()) return dir;

    if (dirname(dir) === dir) return undefined;
  }
};

const expand = (value: string, base: string, home: string): string => {
  const at = value === '~' ? home : value.startsWith('~/') ? join(home, value.slice(2)) : value;

  return isAbsolute(at) ? at : absolute(base, at);
};

const width = (value: unknown, key: string, file: string, warn: Warn): number | undefined => {
  if (value === undefined) return undefined;

  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value;

  warn(`${file}: ${key} must be a positive integer`);

  return undefined;
};

const collect = (raw: unknown, file: string, warn: Warn): Sources => {
  const out: Sources = {};
  const top = datafile.table(raw);
  const okf = datafile.table(top.okf).path;

  if (okf !== undefined) {
    if (typeof okf === 'string' && okf.trim() !== '') out.okf = okf.trim();
    else warn(`${file}: okf.path must be a non-empty string`);
  }

  const adrs = datafile.table(top.adrs);
  const path = adrs.path;

  if (path !== undefined) {
    if (typeof path === 'string' && path.trim() !== '') out.adrs = path.trim();
    else warn(`${file}: adrs.path must be a non-empty string`);
  }

  const claim = datafile.table(adrs.claim);
  const source = claim.source;

  if (source !== undefined) {
    if (source === 'filesystem') out.source = 'filesystem';
    else warn(`${file}: adrs.claim.source must be "filesystem"`);
  }

  const padding = datafile.table(datafile.table(claim.filesystem).padding);
  const strategy = padding.strategy;

  if (strategy !== undefined) {
    if (strategy === 'serial' || strategy === 'calendar') out.strategy = strategy;
    else warn(`${file}: adrs.claim.filesystem.padding.strategy must be "serial" or "calendar"`);
  }

  const rec = width(padding.record, 'adrs.claim.filesystem.padding.record', file, warn);
  const doc = width(padding.doc, 'adrs.claim.filesystem.padding.doc', file, warn);

  if (rec !== undefined) out.rec = rec;
  if (doc !== undefined) out.doc = doc;

  return out;
};

const file = (base: string, scope: Scope): string =>
  scope === 'global' ? join(base, '.config', 'quantm', 'config.toml') : join(base, 'quantm.toml');

const read = (path: string, base: string, home: string, warn: Warn): Sources => {
  const hit = datafile.read(dirname(path), basename(path, '.toml'), warn);

  if (hit === undefined) return {};

  const part = collect(hit.data, hit.file, warn);
  const okf = part.okf;
  const adrs = part.adrs;

  return {
    ...part,
    ...(okf === undefined ? {} : { okf: expand(okf, base, home) }),
    ...(adrs === undefined ? {} : { adrs: expand(adrs, base, home) }),
  };
};

const resolve = (options: Options = {}): Config => {
  const cwd = absolute(options.cwd ?? process.cwd());
  const home = absolute(options.home ?? homedir());
  const warn = options.warn ?? WARN;
  const root = options.root ?? discover(cwd) ?? cwd;
  const merged: Sources = {
    ...read(file(home, 'global'), home, home, warn),
    ...read(file(root, 'project'), root, home, warn),
  };

  return {
    root,
    okf: { path: merged.okf ?? join(root, ROOTS.okf) },
    adrs: { path: merged.adrs ?? join(root, ROOTS.adrs) },
    claim: {
      source: merged.source ?? 'filesystem',
      padding: {
        strategy: merged.strategy ?? DEFAULTS.strategy,
        rec: merged.rec ?? DEFAULTS.rec,
        doc: merged.doc ?? DEFAULTS.doc,
      },
    },
  };
};

let cached: Config | undefined;

const load = (): Config => (cached ??= resolve());

const paths = (resolved: Config): Facts => {
  const display = (path: string): string => {
    const rel = relative(resolved.root, path);

    return rel === '' ? '.' : rel.startsWith('..') || isAbsolute(rel) ? path : rel;
  };

  return { adrs: display(resolved.adrs.path), okf: display(resolved.okf.path) };
};

const exists = (path: string): boolean => existsSync(absolute(load().root, path));

export const config = { file, collect, read, resolve, load, paths, discover, exists };
