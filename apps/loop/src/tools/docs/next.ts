import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { type Config, config } from '../../config.js';

const SLUG = /^[a-z][a-z0-9-]*$/;
const RECORD = /^[a-z0-9][a-z0-9-]*$/;

export const NEXT_SCHEMA = z.object({
  record: z
    .string()
    .trim()
    .regex(RECORD, 'record must be a record name')
    .optional()
    .describe('A record name returned by an earlier call. Omit it to allocate a new record.'),
  name: z
    .string()
    .trim()
    .regex(SLUG, 'name must be lowercase letters, digits, and dashes')
    .describe('Short label for the new record or document.'),
});

export const NEXT_OUTPUT_SCHEMA = z.object({
  name: z.string().describe('The allocated name. Use it verbatim.'),
});

interface Result {
  [key: string]: unknown;
  content: { type: 'text'; text: string }[];
  structuredContent?: { name: string };
  isError?: boolean;
}

const success = (name: string): Result => ({
  content: [{ type: 'text', text: name }],
  structuredContent: { name },
});

const failure = (text: string): Result => ({ content: [{ type: 'text', text }], isError: true });

const pad = (n: number, width: number): string => String(n).padStart(width, '0');

/** Local date, not UTC. */
const day = (d = new Date()): string =>
  `${String(d.getFullYear()).slice(-2)}${pad(d.getMonth() + 1, 2)}${pad(d.getDate(), 2)}`;

const dir = async (path: string): Promise<boolean> => {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
};

const entries = async (dir: string): Promise<string[]> => {
  try {
    return await readdir(dir);
  } catch {
    return [];
  }
};

const CALENDAR = /^(\d{6}|\d{8})-(\d+)-/;
const SERIAL = /^(\d+)(?:-|\.)/;

const peak = {
  /** Highest record sequence for the day. A calendar-shaped name never counts as serial. */
  record: (files: string[], strategy: 'serial' | 'calendar', date: string): number =>
    files.reduce((max, file) => {
      const calendar = CALENDAR.exec(file);

      if (strategy === 'calendar') {
        return calendar?.[1] === date ? Math.max(max, Number(calendar[2])) : max;
      }

      if (calendar !== null) return max;

      const serial = SERIAL.exec(file);

      return serial?.[1] === undefined ? max : Math.max(max, Number(serial[1]));
    }, 0),

  /** Highest document sequence. Legacy `3.claim` files count. */
  doc: (files: string[]): number =>
    files.reduce((max, file) => {
      const serial = SERIAL.exec(file);

      return serial?.[1] === undefined ? max : Math.max(max, Number(serial[1]));
    }, 0),
};

/** The claim file is the lock: `wx` lets one process win a sequence. */
const take = async (
  dir: string,
  start: number,
  key: (n: number) => string,
  form: (n: number) => string,
): Promise<string> => {
  for (let n = start; n < start + 1000; n += 1) {
    try {
      await writeFile(join(dir, `${key(n)}.claim`), '', { flag: 'wx' });

      return form(n);
    } catch (err) {
      if ((err as { code?: string }).code !== 'EEXIST') throw err;
    }
  }

  throw new Error(`next: no free name in ${dir}`);
};

export const allocate = async (input: z.infer<typeof NEXT_SCHEMA>, resolved: Config): Promise<Result> => {
  const home = input.record === undefined ? resolved.adrs.path : join(resolved.adrs.path, input.record);

  if (!(await dir(home))) return failure(`not_found: ${home}`);

  const files = await entries(home);
  const { strategy, record, doc } = resolved.claim.padding;

  if (input.record === undefined) {
    const date = day();
    const key = (n: number): string => (strategy === 'calendar' ? `${date}-${pad(n, record)}` : pad(n, record));
    const name = await take(home, peak.record(files, strategy, date) + 1, key, n => `${key(n)}-${input.name}`);

    // The returned name is the record folder: it must exist for the documented follow-up call to resolve.
    await mkdir(join(home, name), { recursive: true });

    return success(name);
  }

  const name = await take(
    home,
    peak.doc(files) + 1,
    n => pad(n, doc),
    n => `${pad(n, doc)}-${input.name}`,
  );

  return success(name);
};

export const next: ToolCallback<typeof NEXT_SCHEMA> = input => allocate(input, config.load());
