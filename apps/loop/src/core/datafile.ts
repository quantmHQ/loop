import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parse } from 'smol-toml';
import { parse as parseYaml } from 'yaml';

export interface Loaded {
  file: string;
  data: unknown;
}

export type Table = Record<string, unknown>;

export type Warn = (message: string) => void;

const record = (value: unknown): Table | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Table) : undefined;

const table = (value: unknown): Table => record(value) ?? {};

const FORMATS = [
  { ext: '.toml', read: (text: string): unknown => parse(text) },
  { ext: '.yaml', read: (text: string): unknown => parseYaml(text) },
];

const read = (dir: string, base: string, warn: Warn): Loaded | undefined => {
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

export const datafile = { read, record, table };
