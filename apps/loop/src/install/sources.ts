import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { parse, stringify } from 'smol-toml';

import type { Scope } from './args.js';

export interface Sources {
  okf?: string;
  adrs?: string;
}

type Table = Record<string, unknown>;

const DEFAULT: Sources = { okf: '.okfs', adrs: 'docs' };

const KEY = ['okf', 'adrs'] as const;

const table = (value: unknown): Table =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Table) : {};

/** The config file of a scope: user config under the home, project config at the root. */
export const path = (base: string, scope: Scope): string =>
  scope === 'global' ? join(base, '.config', 'quantm', 'config.toml') : join(base, 'quantm.toml');

export const read = (path: string): Sources => {
  if (!existsSync(path)) return {};

  const raw = table(parse(readFileSync(path, 'utf8')));
  const okf = table(raw.okf).path;
  const adrs = table(raw.adrs).path;

  return {
    ...(typeof okf === 'string' ? { okf } : {}),
    ...(typeof adrs === 'string' ? { adrs } : {}),
  };
};

export const diff = (path: string, next: Sources): Sources => {
  const old = read(path);
  const out: Sources = {};

  for (const key of KEY) {
    const value = next[key];

    if (value === undefined || value === old[key]) continue;

    if (old[key] === undefined && value === DEFAULT[key]) continue;

    out[key] = value;
  }

  return out;
};

/** The `[install]` version a config file carries, if any. */
export const stamped = (file: string): string | undefined => {
  if (!existsSync(file)) return undefined;

  const found = table(table(parse(readFileSync(file, 'utf8'))).install).version;

  return typeof found === 'string' ? found : undefined;
};

/** True when the file exists and carries this installer version in its `[install]` marker. */
export const marked = (file: string, version: string): boolean => stamped(file) === version;

export const write = (path: string, next: Sources, version: string): boolean => {
  const change = diff(path, next);

  if (Object.keys(change).length === 0 && marked(path, version)) return false;

  const raw = existsSync(path) ? table(parse(readFileSync(path, 'utf8'))) : {};
  const merged: Table = { ...raw };

  for (const key of KEY) {
    const value = change[key];

    if (value !== undefined) merged[key] = { ...table(raw[key]), path: value };
  }

  merged.install = { ...table(raw.install), version };

  if (existsSync(path)) copyFileSync(path, `${path}.bak`);

  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stringify(merged));

  return true;
};
