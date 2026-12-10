import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { parse, stringify } from 'smol-toml';

export interface Sources {
  okf?: string;
  adrs?: string;
}

interface Table {
  [key: string]: unknown;
}

const DEFAULT: Sources = { okf: '.okfs', adrs: 'docs' };

const KEY = ['okf', 'adrs'] as const;

const table = (value: unknown): Table =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Table) : {};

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

export const write = (path: string, next: Sources): boolean => {
  const change = diff(path, next);

  if (Object.keys(change).length === 0) return false;

  const raw = existsSync(path) ? table(parse(readFileSync(path, 'utf8'))) : {};
  const merged: Table = { ...raw };

  for (const key of KEY) {
    const value = change[key];

    if (value !== undefined) merged[key] = { ...table(raw[key]), path: value };
  }

  if (existsSync(path)) copyFileSync(path, `${path}.bak`);

  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stringify(merged));

  return true;
};
