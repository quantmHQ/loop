import { basename, dirname } from 'node:path';

import { stringify } from 'smol-toml';

import { config, type Sources, WARN } from '~/config';
import { datafile, type Table } from '~/core';

import { edit } from './edit';

const DEFAULT: Sources = { okf: '.okfs', adrs: 'docs' };

const KEY = ['okf', 'adrs'] as const;

const load = (file: string) => datafile.read(dirname(file), basename(file, '.toml'), WARN);

const read = (file: string): Sources => {
  const part = config.collect(load(file)?.data, file, WARN);

  return { okf: part.okf, adrs: part.adrs };
};

const diff = (file: string, next: Sources): Sources => {
  const old = read(file);
  const out: Sources = {};

  for (const key of KEY) {
    const value = next[key];

    if (value === undefined || value === old[key]) continue;

    if (old[key] === undefined && value === DEFAULT[key]) continue;

    out[key] = value;
  }

  return out;
};

const stamped = (file: string): string | undefined => {
  const found = datafile.table(datafile.table(load(file)?.data).install).version;

  return typeof found === 'string' ? found : undefined;
};

const marked = (file: string, version: string): boolean => stamped(file) === version;

const write = (file: string, next: Sources, version: string): boolean => {
  const change = diff(file, next);

  if (Object.keys(change).length === 0 && marked(file, version)) return false;

  const raw = datafile.table(load(file)?.data);
  const merged: Table = { ...raw };

  for (const key of KEY) {
    const value = change[key];

    if (value !== undefined) merged[key] = { ...datafile.table(raw[key]), path: value };
  }

  merged.install = { ...datafile.table(raw.install), version };

  edit.put(file, stringify(merged));

  return true;
};

export const sources = { read, diff, stamped, marked, write };
