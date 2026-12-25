import { existsSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import type { Environment } from 'nunjucks';

import { renderer } from './renderer.js';

const env = (dirs: string[]): Environment => renderer(dirs);

const render = (env: Environment, dirs: string[]): Record<string, string> => {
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

export type Client = 'opencode' | 'claude' | 'cursor' | 'antigravity';

const agent = (env: Environment, client: Client): string => env.render(`agents/flywheel/${client}.njk`);

export const prompts = { env, render, agent };
