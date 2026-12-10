import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const skill = (base: string): string =>
  readFileSync(join(base, 'skills', 'quantm', 'SKILL.md'), 'utf8');
