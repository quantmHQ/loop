import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export interface File {
  at: string[];
  path: string;
}

export type Signatures = ReadonlyMap<string, Buffer>;

export interface Drift {
  changed: string[];
  added: string[];
  gone: string[];
}

export interface Gap {
  changed: string[];
  added: string[];
}

interface Kept<T> {
  stamp: string;
  value: T;
}

type Find = () => string;

type Build<T> = (root: string) => T;

type Loaded<T> = () => T;

const tree = (dir: string): File[] => {
  if (!existsSync(dir)) return [];

  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile())
    .map(e => {
      const path = join(e.parentPath, e.name);

      return { at: relative(dir, path).split(sep), path };
    });
};

const gap = (want: Signatures, have: Signatures): Gap => {
  const out: Gap = { changed: [], added: [] };

  for (const [rel, text] of want) {
    const old = have.get(rel);

    if (old === undefined) out.added.push(rel);
    else if (!old.equals(text)) out.changed.push(rel);
  }

  return out;
};

const drift = (want: Signatures, have: Signatures): Drift => ({
  ...gap(want, have),
  gone: [...have.keys()].filter(rel => !want.has(rel)),
});

const stamp = (dir: string): string =>
  tree(dir)
    .filter(file => file.path.endsWith('.md'))
    .map(file => `${file.path}:${statSync(file.path).mtimeMs}`)
    .join('|');

const keep = <T>(find: Find, miss: string, build: Build<T>): Loaded<T> => {
  let kept: Kept<T> | undefined;

  return () => {
    const root = find();

    if (!existsSync(root)) throw new Error(`${miss}: ${root}`);

    const now = `${root}|${stamp(root)}`;

    if (kept?.stamp !== now) kept = { stamp: now, value: build(root) };

    return kept.value;
  };
};

export const files = { tree, gap, drift, stamp, keep };
