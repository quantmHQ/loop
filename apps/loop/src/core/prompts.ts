import { dirname, join, resolve } from 'node:path';

import nunjucks from 'nunjucks';

import { files } from './files';

export const BUNDLE = join(__dirname, '../prompts');

export type Tree = Record<string, string>;

export type Client = 'opencode' | 'claude' | 'cursor' | 'antigravity';

class Loader extends nunjucks.FileSystemLoader {
  public override resolve(from: string, to: string) {
    if (to.startsWith('./') || to.startsWith('../')) return resolve(dirname(from), to);

    return super.resolve(from, to);
  }
}

const env = (dirs: string[]): nunjucks.Environment =>
  new nunjucks.Environment(new Loader(dirs, { noCache: true }), { autoescape: false });

const render = (dirs: string[]): Tree => {
  const njk = env(dirs);
  const out: Tree = {};

  for (const root of dirs) {
    const base = join(root, 'skills');

    for (const file of files.tree(base)) {
      const key = file.at.join('/');

      if (key in out) continue;

      out[key] = njk.render(`skills/${key}`);
    }
  }

  return out;
};

const agent = (client: Client, dirs: string[]): string => env(dirs).render(`agents/flywheel/${client}.njk`);

export const prompts = { env, render, agent };
