import { readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import type { Leap } from './schemas.js';

export const BUNDLE = join(__dirname, '../../prompts');

export interface Entry {
  at: string[];
  leap: Leap;
  root: string;
  file: string;
}

export interface RootOptions {
  cwd?: string;
  home?: string;
  /** The client's declared workspace roots — the highest-precedence project source. */
  protocol?: string[];
}

const EXT = ['.qtm', '.md', '.njk'];

/** Never throws — a missing path is simply absent. */
const stat = (path: string) => {
  try {
    return statSync(path);
  } catch {
    return undefined;
  }
};

/** Nearest ancestor carrying a project `.agents/quantm` — candidates walked in order, so protocol roots outrank the cwd walk. */
export const locate = (candidates: string[]): string | undefined => {
  for (const candidate of candidates)
    for (let dir = candidate; ; dir = dirname(dir)) {
      const path = join(dir, '.agents', 'quantm');

      if (stat(path)?.isDirectory()) return path;

      if (dirname(dir) === dir) break;
    }

  return undefined;
};

/** Project, then global, then bundled — the first root wins an entry; the protocol's roots are the highest-precedence project source. */
export const roots = ({ cwd = process.cwd(), home = homedir(), protocol = [] }: RootOptions = {}): string[] =>
  [...new Set([locate([...protocol, cwd]), join(home, '.agents', 'quantm'), BUNDLE])].filter(
    (root): root is string => root !== undefined && stat(root)?.isDirectory() === true,
  );

/** The bundled root is the install source, never a runtime root — workflows resolve from installed homes only. */
export const installed = (dirs: string[]): string[] => dirs.filter(dir => dir !== BUNDLE);

/** Inverts resolution — files under `workflows/` become workflow calls (routine files included), the rest is `{at}` content. */
export const name = (at: string[]): Leap => {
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

/**
 * Skips `_`-prefixed entries and unknown extensions. One entry per base name,
 * keeping the highest-priority extension: `.qtm`, then `.md`, then `.njk`.
 */
const walk = (root: string, dir: string, at: string[]): Entry[] => {
  const files = new Map<string, { name: string; rank: number }>();
  const out: Entry[] = [];

  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('_')) continue;

    if (at.length === 0 && (e.name === 'agents' || e.name === 'skills')) continue;

    const path = join(dir, e.name);

    if (stat(path)?.isDirectory()) {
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
      leap: name(next),
      root,
      file: [...at, file.name].join('/'),
    });
  }

  return out;
};

/** Enforces root precedence — the first root to list an entry keeps it; later roots cannot shadow it. */
export const scan = (dirs: string[] = roots()): Entry[] => {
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
