import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Every file of the skill, keyed by its path relative to the skill folder. */
export const skill = (base: string): Record<string, string> => {
  const root = join(base, 'skills', 'qtm');
  const files: Record<string, string> = {};

  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;

    const path = join(entry.parentPath, entry.name);

    files[relative(root, path)] = readFileSync(path, 'utf8');
  }

  return files;
};
