import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { config } from '../../config.js';
import { markdown } from '../../core/markdown.js';
import { ranker } from '../../core/ranker.js';
import type { Index, Page } from './idx.js';
import { idx } from './idx.js';

const MAX = 400;

const clip = (text: string): string => (text.length <= MAX ? text : `${text.slice(0, MAX).replace(/\s+\S*$/, '')}…`);

const label = (page: Page): string => (page.kind === '' ? 'Page' : page.kind);

const shape = (page: Page, head: string): string => {
  const lines = [`${page.id}  [${label(page)}]  ${head}`, clip(page.desc)];

  if (page.donts !== '') lines.push(`Not about: ${clip(page.donts)}`);

  return lines.join('\n');
};

const find = (w: Index, query: string, limit: number, tag?: string): string => {
  const hits = ranker.rank(w.docs, query, limit);

  if (hits.length === 0) return 'no matches';

  return hits
    .flatMap(hit => {
      const page = w.at.get(hit.id);

      return page === undefined ? [] : [shape(page, tag ?? hit.score.toFixed(2))];
    })
    .join('\n\n');
};

/**
 * Maps a repo path to the pages whose references cover it, most references first.
 *
 * A path nothing covers degrades to a keyword search tagged `by name` — a path is
 * still a name, so a miss is never a dead end. A reference whose file is gone on
 * disk renders flagged `(missing)`.
 */
const cover = (w: Index, path: string, limit: number): string => {
  const found = w.pages.flatMap(page => {
    const refs = page.refs.filter(ref => markdown.covers(ref, path));

    return refs.length === 0 ? [] : [{ page, refs }];
  });

  if (found.length === 0) return find(w, path, limit, 'by name');

  return found
    .sort((a, b) => b.refs.length - a.refs.length || (a.page.id < b.page.id ? -1 : 1))
    .slice(0, limit)
    .map(({ page, refs }) => {
      const lines = [`${page.id}  [${label(page)}]`];

      for (const ref of refs.slice(0, 5)) {
        const dead = config.exists(ref.path) ? '' : ' (missing)';

        lines.push(`- \`${ref.path}\`${dead}${ref.note === '' ? '' : ` — ${ref.note}`}`);
      }

      return lines.join('\n');
    })
    .join('\n\n');
};

export const SEARCH_SCHEMA = z
  .object({
    query: z.string().trim().min(1).optional().describe('Query string.'),
    path: z.string().trim().min(1).optional().describe('Page path.'),
    limit: z
      .number()
      .int()
      .min(1)
      .max(25)
      .default(5)
      .optional()
      .describe('Optional  limit, default is 5, maximum is  25.'),
  })
  .refine(v => (v.query === undefined) !== (v.path === undefined), {
    error: 'Pass exactly one of query or path.',
  });

/** Hunts the archive two ways — `query` ranks keywords, `path` maps the pages covering a repo path; exactly one per call. */
export const search: ToolCallback<typeof SEARCH_SCHEMA> = ({ query, path, limit }) => {
  const w = idx.load();
  const n = limit ?? 5;
  const text = query === undefined ? cover(w, path ?? '', n) : find(w, query, n);

  return { content: [{ type: 'text', text }] };
};
