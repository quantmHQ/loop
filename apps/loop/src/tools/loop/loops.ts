import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { ServerContext, ToolCallback } from '@modelcontextprotocol/server';

import { markdown } from '../../core/markdown.js';
import { type RankerSource, ranker } from '../../core/ranker.js';
import { scan } from './entries.js';
import { kind } from './kind.js';
import type { Space } from './leap.js';
import { LOOPS_SCHEMA, type LoopsOutput } from './schemas.js';

/** The searchable surface is the loop's full text: title and description weigh more, the body and the rest still match. */
const source = (id: string, keys: Record<string, string>, body: string): RankerSource => ({
  id,
  title: keys.title ?? '',
  desc: keys.description ?? '',
  body: [
    ...Object.entries(keys)
      .filter(([key]) => key !== 'title' && key !== 'description')
      .map(([, value]) => value),
    body,
  ].join(' '),
});

/** Finds loops by ranking their full text with BM25; each match carries its description. */
export const loops =
  (space: (ctx: ServerContext) => Promise<Pick<Space, 'dirs'>>): ToolCallback<typeof LOOPS_SCHEMA> =>
  async ({ query }, ctx) => {
    const all = scan((await space(ctx)).dirs);
    const pages = all.flatMap(entry => {
      const id = entry.at.join('/');
      const { keys, body } = markdown.meta(readFileSync(join(entry.root, entry.file), 'utf8'));

      // Frontmatter marks loop material — bare files (steps, notes) are never indexed.
      if (Object.keys(keys).length === 0) return [];

      return [{ entry, id, keys, body }];
    });
    const docs = ranker.build(pages.map(({ id, keys, body }) => source(id, keys, body)));
    const index = new Map(pages.map(({ entry }) => [entry.at.join('/'), entry]));
    const about = new Map(pages.map(({ id, keys }) => [id, keys.description ?? '']));
    const kinds = new Map(pages.map(({ id, keys }) => [id, kind(keys)]));
    const matches = ranker.rank(docs, query, docs.length).flatMap(hit => {
      const entry = index.get(hit.id);

      return entry === undefined
        ? []
        : [
            {
              leap: entry.leap,
              about: about.get(hit.id) ?? '',
              kind: kinds.get(hit.id) ?? 'agent',
            },
          ];
    });

    return {
      content: [{ type: 'text', text: JSON.stringify({ matches }) }],
      structuredContent: { matches } satisfies LoopsOutput,
    };
  };
