import { existsSync } from 'node:fs';
import { join } from 'node:path';

import type { Harness } from './args';

export interface Spot {
  home: string;
  cwd: string;
  path?: string;
}

const bin = (path: string | undefined, name: string): boolean =>
  (path ?? '').split(':').some(dir => dir !== '' && existsSync(join(dir, name)));

const harness = (spot: Spot): Harness[] => {
  const list: Harness[] = [];

  if (bin(spot.path, 'opencode') || existsSync(join(spot.home, '.config', 'opencode'))) list.push('opencode');

  if (bin(spot.path, 'claude') || existsSync(join(spot.home, '.claude'))) list.push('claude');

  if (existsSync(join(spot.home, '.cursor')) || existsSync(join(spot.cwd, '.cursor'))) list.push('cursor');

  return list;
};

const agy = (spot: Spot): boolean => bin(spot.path, 'agy') || existsSync(join(spot.home, '.gemini', 'config'));

export const detect = { harness, agy };
