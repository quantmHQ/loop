import { existsSync } from 'node:fs';
import { join } from 'node:path';

import type { Harness } from './args.js';

export interface Spot {
  home: string;
  cwd: string;
  path?: string;
}

const has = (path: string): boolean => existsSync(path);

const bin = (path: string | undefined, name: string): boolean =>
  (path ?? '').split(':').some(dir => dir !== '' && has(join(dir, name)));

export const detect = (spot: Spot): Harness[] => {
  const list: Harness[] = [];

  if (bin(spot.path, 'opencode') || has(join(spot.home, '.config', 'opencode'))) list.push('opencode');

  if (bin(spot.path, 'claude') || has(join(spot.home, '.claude'))) list.push('claude');

  if (has(join(spot.home, '.cursor')) || has(join(spot.cwd, '.cursor'))) list.push('cursor');

  return list;
};

export const antigravity = (spot: Spot): boolean => bin(spot.path, 'agy') || has(join(spot.home, '.gemini', 'config'));
