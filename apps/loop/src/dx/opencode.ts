import { existsSync, lstatSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import { agent, env, record } from '../core/prompts.js';
import type { Harness } from '../install/args.js';
import { plan } from '../install/plan.js';
import { BUNDLE } from '../tools/loop/entries.js';

const spot = () => ({ home: homedir(), cwd: process.cwd() });

const write = (path: string, text: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  console.log(`wrote ${path}`);
};

const free = (path: string): void => {
  if (existsSync(path) && lstatSync(path).isSymbolicLink()) unlinkSync(path);
};

const run = (): void => {
  const roots = [BUNDLE];
  const nunjucks = env(roots);
  const files = record(nunjucks, roots);
  const agents = { opencode: agent(nunjucks, 'opencode') } as Record<Harness, string>;

  for (const action of plan({ harnesses: ['opencode'], scope: 'project', agents }, spot(), files)) {
    if (action.kind === 'skill') {
      for (const [name, text] of Object.entries(files)) {
        free(join(action.path, name.split('/')[0] ?? ''));
        write(join(action.path, name), text);
      }
    } else if (action.kind === 'agent' && action.text !== undefined) {
      write(action.path, action.text);
    } else if (action.kind === 'workflows' && action.files !== undefined) {
      for (const [name, text] of Object.entries(action.files)) {
        free(join(action.path, name));
        write(join(action.path, name), text);
      }
    }
  }
};

run();
