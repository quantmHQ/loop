import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const skill = (base: string): string =>
  readFileSync(join(base, 'skills', 'qtm', 'SKILL.md'), 'utf8');
