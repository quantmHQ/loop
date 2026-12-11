import { readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import type { Leap } from './schemas.js';

export const PROMPTS = join(__dirname, '../../prompts');

export interface Address {
  segments: string[];
  leap: Leap;
  root: string;
  file: string;
}

export interface RootOptions {
  cwd?: string;
  home?: string;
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

/** Nearest ancestor carrying a project `.agents/quantm`. */
const locate = (cwd: string): string | undefined => {
  for (let dir = cwd; ; dir = dirname(dir)) {
    const path = join(dir, '.agents', 'quantm');

    if (stat(path)?.isDirectory()) return path;

    if (dirname(dir) === dir) return undefined;
  }
};

/** Project, then global, then bundled — the first root wins an address. */
export const roots = ({ cwd = process.cwd(), home = homedir() }: RootOptions = {}): string[] =>
  [...new Set([locate(cwd), join(home, '.agents', 'quantm'), PROMPTS])].filter(
    (root): root is string => root !== undefined && stat(root)?.isDirectory() === true,
  );

export const homes = roots;

/** Inverts resolution — files under `workflows/` become workflow calls (routine files included), the rest is `{path}` content. */
const invert = (segments: string[]): Leap => {
  const [root, workflowName, second, third, fourth] = segments;
  const last = segments[segments.length - 1];

  if (root !== 'workflows' || workflowName === undefined) {
    return { path: segments };
  } else if (second === 'charter' && third === undefined) {
    return { name: workflowName };
  } else if (last === 'charter' && second !== undefined && fourth === undefined) {
    return { name: workflowName, routine: second };
  } else if (second === 'steps' && third !== undefined && fourth === undefined) {
    return { name: workflowName, step: third };
  } else if (third === 'steps' && second !== undefined && fourth !== undefined) {
    return { name: workflowName, routine: second, step: fourth };
  } else if (second !== undefined) {
    return { name: workflowName, routine: second };
  } else {
    return { path: segments };
  }
};

/**
 * Skips `_`-prefixed entries and unknown extensions. One address per base name,
 * keeping the highest-priority extension: `.qtm`, then `.md`, then `.njk`.
 */
const walk = (root: string, dir: string, segments: string[]): Address[] => {
  const files = new Map<string, { name: string; rank: number }>();
  const out: Address[] = [];

  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('_')) continue;

    if (segments.length === 0 && (e.name === 'agents' || e.name === 'skills')) continue;

    const path = join(dir, e.name);

    if (stat(path)?.isDirectory()) {
      out.push(...walk(root, path, [...segments, e.name]));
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
    const next = [...segments, base];

    out.push({
      segments: next,
      leap: invert(next),
      root,
      file: [...segments, file.name].join('/'),
    });
  }

  return out;
};

/** Enforces root precedence — the first root to list an address keeps it; later roots cannot shadow it. */
export const list = (templateRoots: string[] = roots()): Address[] => {
  const seen = new Set<string>();
  const addresses: Address[] = [];

  for (const root of templateRoots) {
    for (const address of walk(root, root, [])) {
      const key = address.segments.join('/');

      if (seen.has(key)) continue;

      seen.add(key);
      addresses.push(address);
    }
  }

  return addresses;
};
