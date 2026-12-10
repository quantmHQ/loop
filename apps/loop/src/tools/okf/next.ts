import { readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

export const NEXT_SCHEMA = z.object({
  folder: z
    .string()
    .trim()
    .min(1)
    .describe('adrs/src for a new ADR folder, or an existing ADR folder for its next document'),
  slug: z.string().trim().min(1).describe('Label recorded with the claim'),
});

export const NEXT_OUTPUT_SCHEMA = z.object({
  claim: z.string().describe('Document Number. You must left pad as per the requirements.'),
});

/** Folder entries, empty when the folder does not exist yet. */
const entries = async (dir: string): Promise<string[]> => {
  try {
    return await readdir(dir);
  } catch {
    return [];
  }
};

/** Highest number already on disk — docs, folders and claims all parse. */
const disk = async (dir: string): Promise<number> =>
  (await entries(dir)).reduce((n, f) => Math.max(n, Number.parseInt(f, 10) || 0), 0);

const take = async (folder: string, slug: string): Promise<number> => {
  const ns = resolve(process.cwd(), folder);
  let n = (await disk(ns)) + 1;

  for (let i = 0; i < 1000; i += 1) {
    try {
      // `wx` — atomic across processes; only one creator ever wins a number.
      await writeFile(join(ns, `${n}.claim`), slug, { flag: 'wx' });

      return n;
    } catch (err) {
      if ((err as { code?: string }).code !== 'EEXIST') throw err;

      n += 1;
    }
  }

  throw new Error(`next: no free number in ${ns}`);
};

export const next: ToolCallback<typeof NEXT_SCHEMA> = async ({ folder, slug }) => {
  const claim = String(await take(folder, slug));

  return {
    content: [{ type: 'text', text: claim }],
    structuredContent: { claim } satisfies z.infer<typeof NEXT_OUTPUT_SCHEMA>,
  };
};
