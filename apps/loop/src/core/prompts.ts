import { existsSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import type { Environment } from 'nunjucks';

import type { Harness } from '../install/args.js';
import { homes } from '../tools/loop/addresses.js';
import { renderer } from './renderer.js';

export const env = (roots: string[] = homes()): Environment => renderer(roots);

export const record = (env: Environment, roots: string[] = homes()): Record<string, string> => {
  const files: Record<string, string> = {};

  for (const root of roots) {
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

export const agent = (env: Environment, harness: Harness): string => env.render(`agents/flywheel/${harness}.njk`);
