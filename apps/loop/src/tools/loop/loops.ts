import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { ToolCallback } from '@modelcontextprotocol/server';

import { meta } from '../../core/markdown.js';
import { type Source, ranker } from '../../core/ranker.js';
import { list, roots } from './addresses.js';
import { kind } from './kind.js';
import { LOOPS_SCHEMA, type LoopsOutput } from './schemas.js';

/** Frontmatter is the searchable surface: title and description weigh more, the rest still matches. */
const source = (id: string, keys: Record<string, string>): Source => ({
  id,
  title: keys.title ?? '',
  desc: keys.description ?? '',
  body: Object.entries(keys)
    .filter(([key]) => key !== 'title' && key !== 'description')
    .map(([, value]) => value)
    .join(' '),
});

/** Finds loops by ranking their frontmatter with BM25; each match carries its description. */
export const loops =
  (templateRoots?: string[]): ToolCallback<typeof LOOPS_SCHEMA> =>
  ({ query }) => {
    const all = list(templateRoots ?? roots());
    const pages = all.map((entry) => {
      const id = entry.segments.join('/');
      const { keys } = meta(readFileSync(join(entry.root, entry.file), 'utf8'));

      return { entry, id, keys };
    });
    const docs = ranker.build(pages.map(({ id, keys }) => source(id, keys)));
    const at = new Map(pages.map(({ entry }) => [entry.segments.join('/'), entry]));
    const about = new Map(pages.map(({ id, keys }) => [id, keys.description ?? '']));
    const kinds = new Map(pages.map(({ id, keys }) => [id, kind(keys)]));
    const matches = ranker.rank(docs, query, docs.length).flatMap((hit) => {
      const entry = at.get(hit.id);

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
