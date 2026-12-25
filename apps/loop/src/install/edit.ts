import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { applyEdits, modify, parse } from 'jsonc-parser';

import { datafile } from '~/core';

export type State = 'new' | 'same' | 'conflict' | 'unreadable' | 'shared';

const read = (path: string): string | undefined => (existsSync(path) ? readFileSync(path, 'utf8') : undefined);

const entry = (text: string | undefined, keys: string[]): unknown => {
  if (text === undefined) return undefined;

  let value: unknown = parse(text);

  for (const key of keys) {
    const table = datafile.record(value);

    if (table === undefined) return undefined;

    value = table[key];
  }

  return value;
};

const same = (a: unknown, b: unknown): boolean => {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]));

  const left = datafile.record(a);
  const right = datafile.record(b);

  if (left === undefined || right === undefined) return a === b;

  const x = Object.keys(left).sort();
  const y = Object.keys(right).sort();

  if (x.length !== y.length || x.some((key, i) => key !== y[i])) return false;

  return x.every(key => same(left[key], right[key]));
};

const state = (path: string, text: string): State => {
  const old = read(path);

  if (old === undefined) return 'new';

  return old === text ? 'same' : 'conflict';
};

const backup = (path: string): void => {
  if (existsSync(path)) copyFileSync(path, `${path}.bak`);
};

const put = (path: string, text: string): void => {
  backup(path);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};

const patch = (path: string, keys: string[], value: unknown): State => {
  const text = read(path) ?? '{}\n';

  if (same(entry(text, keys), value)) return 'same';

  const edits = modify(text, keys, value, {
    formattingOptions: { insertSpaces: true, tabSize: 2 },
  });

  if (edits.length === 0) return 'same';

  put(path, applyEdits(text, edits));

  return 'new';
};

export const edit = { read, entry, same, state, put, patch };
