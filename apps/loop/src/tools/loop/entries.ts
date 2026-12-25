import { readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

import { AGENT, config } from '~/config';
import { BUNDLE } from '~/core';

import type { Leap } from './schemas';

export interface Entry {
  at: string[];
  leap: Leap;
  root: string;
  file: string;
}

export interface RootOptions {
  cwd?: string;
  home?: string;
  protocol?: string[];
}

const EXT = ['.qtm', '.md', '.njk'];

const isdir = (path: string): boolean => statSync(path, { throwIfNoEntry: false })?.isDirectory() === true;

const locate = (candidates: string[]): string | undefined => {
  for (const candidate of candidates) {
    const found = config.discover(candidate);

    if (found !== undefined) return join(found, AGENT);
  }

  return undefined;
};

const roots = ({ cwd = process.cwd(), home = homedir(), protocol = [] }: RootOptions = {}): string[] =>
  [...new Set([locate([...protocol, cwd]), join(home, AGENT), BUNDLE])].filter(
    (root): root is string => root !== undefined && isdir(root),
  );

const installed = (dirs: string[]): string[] => dirs.filter(dir => dir !== BUNDLE);

const call = (at: string[]): Leap => {
  const [root, workflow, second, third, fourth] = at;
  const last = at[at.length - 1];

  if (root !== 'workflows' || workflow === undefined) {
    return { at };
  } else if (second === undefined) {
    return { name: workflow };
  } else if (second === 'charter' && third === undefined) {
    return { name: workflow };
  } else if (last === 'charter' && fourth === undefined) {
    return { name: workflow, routine: second };
  } else if (second === 'steps' && third !== undefined && fourth === undefined) {
    return { name: workflow, step: third };
  } else if (third === 'steps' && fourth !== undefined) {
    return { name: workflow, routine: second, step: fourth };
  } else {
    return { name: workflow, routine: second };
  }
};

const walk = (root: string, dir: string, at: string[]): Entry[] => {
  const files = new Map<string, { name: string; rank: number }>();
  const out: Entry[] = [];

  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('_')) continue;

    if (at.length === 0 && (e.name === 'agents' || e.name === 'skills')) continue;

    const path = join(dir, e.name);

    if (isdir(path)) {
      out.push(...walk(root, path, [...at, e.name]));
      continue;
    }

    const ext = EXT.find(value => e.name.endsWith(value));

    if (ext === undefined) continue;

    const base = e.name.slice(0, -ext.length);
    const rank = EXT.indexOf(ext);
    const hit = files.get(base);

    if (hit === undefined || rank < hit.rank) files.set(base, { name: e.name, rank });
  }

  for (const [base, file] of files) {
    const next = [...at, base];

    out.push({
      at: next,
      leap: call(next),
      root,
      file: [...at, file.name].join('/'),
    });
  }

  return out;
};

const scan = (dirs: string[]): Entry[] => {
  const seen = new Set<string>();
  const entries: Entry[] = [];

  for (const root of installed(dirs)) {
    for (const entry of walk(root, root, [])) {
      const key = entry.at.join('/');

      if (seen.has(key)) continue;

      seen.add(key);
      entries.push(entry);
    }
  }

  return entries;
};

export const entries = { locate, roots, installed, call, scan };
