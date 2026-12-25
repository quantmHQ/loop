import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { applyEdits, modify, parse } from 'jsonc-parser';

import { record } from '../core/datafile.js';

export type State = 'new' | 'same' | 'conflict' | 'unreadable' | 'shared';

export const read = (path: string): string | undefined => (existsSync(path) ? readFileSync(path, 'utf8') : undefined);

export const entry = (text: string | undefined, keys: string[]): unknown => {
  if (text === undefined) return undefined;

  let value: unknown = parse(text);

  for (const key of keys) {
    const table = record(value);

    if (table === undefined) return undefined;

    value = table[key];
  }

  return value;
};

export const same = (a: unknown, b: unknown): boolean => {
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return a === b;

  const left = Object.keys(a).sort();
  const right = Object.keys(b).sort();

  if (left.length !== right.length || left.some((key, i) => key !== right[i])) return false;

  return left.every(key => same((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
};

export const state = (path: string, text: string): State => {
  const old = read(path);

  if (old === undefined) return 'new';

  return old === text ? 'same' : 'conflict';
};

const backup = (path: string): void => {
  if (existsSync(path)) copyFileSync(path, `${path}.bak`);
};

export const put = (path: string, text: string): void => {
  backup(path);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};

export const patch = (path: string, keys: string[], value: unknown): State => {
  const text = read(path) ?? '{}\n';

  if (same(entry(text, keys), value)) return 'same';

  const edits = modify(text, keys, value, {
    formattingOptions: { insertSpaces: true, tabSize: 2 },
  });

  if (edits.length === 0) return 'same';

  backup(path);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, applyEdits(text, edits));

  return 'new';
};
