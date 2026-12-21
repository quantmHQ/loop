import { existsSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import type { Environment } from 'nunjucks';

import type { Harness } from '../install/args.js';
import { roots } from '../tools/loop/entries.js';
import { renderer } from './renderer.js';

export const env = (dirs: string[] = roots()): Environment => renderer(dirs);

export const record = (env: Environment, dirs: string[] = roots()): Record<string, string> => {
  const files: Record<string, string> = {};

  for (const root of dirs) {
    const base = join(root, 'skills');

    if (!existsSync(base)) continue;

    for (const e of readdirSync(base, { recursive: true, withFileTypes: true })) {
      if (!e.isFile()) continue;

      const path = join(e.parentPath, e.name);
      const key = relative(base, path).split(sep).join('/');

      if (key in files) continue;

      files[key] = env.render(`skills/${key}`);
    }
  }

  return files;
};

export type Client = Harness | 'antigravity';

export const agent = (env: Environment, client: Client): string => env.render(`agents/flywheel/${client}.njk`);
