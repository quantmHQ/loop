import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parse } from 'smol-toml';
import { parse as parseYaml } from 'yaml';

export interface Loaded {
  file: string;
  data: unknown;
}

export type Warn = (message: string) => void;

/** Narrows a parsed value to its table; anything else — arrays included — is undefined. */
export const record = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;

const FORMATS = [
  { ext: '.toml', read: (text: string): unknown => parse(text) },
  { ext: '.yaml', read: (text: string): unknown => parseYaml(text) },
];

/**
 * Reads `{dir}/{base}.toml`, then `.yaml` — toml outranks yaml and shadows it, malformed or not;
 * no file or an unreadable one warns and returns undefined.
 */
export const read = (dir: string, base: string, warn: Warn): Loaded | undefined => {
  for (const format of FORMATS) {
    const file = join(dir, base + format.ext);

    if (!existsSync(file)) continue;

    try {
      return { file, data: format.read(readFileSync(file, 'utf8')) };
    } catch (err) {
      warn(`${file}: ${(err as Error).message}`);

      return undefined;
    }
  }

  return undefined;
};
