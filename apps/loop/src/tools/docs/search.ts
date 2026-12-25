import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { config } from '../../config.js';
import { markdown } from '../../core/markdown.js';
import { ranker } from '../../core/ranker.js';
import { type Index, idx } from './idx.js';

const MAX = 400;

const clip = (text: string): string => (text.length <= MAX ? text : `${text.slice(0, MAX).replace(/\s+\S*$/, '')}…`);

const shape = (w: Index, id: string, tag: string): string => {
  const entry = w.at.get(id);

  if (entry === undefined) return '';

  const kind = 'documents' in entry ? 'Record' : 'Document';
  const desc = entry.desc === '' ? '' : `\n${clip(entry.desc)}`;

  return `${id}  [${kind}]  ${tag}${desc}`;
};

const find = (w: Index, query: string, limit: number, tag?: string): string => {
  const hits = ranker.rank(w.docs, query, limit);

  if (hits.length === 0) return 'no matches';

  return hits
    .map(hit => shape(w, hit.id, tag ?? hit.score.toFixed(2)))
    .filter(line => line !== '')
    .join('\n\n');
};

/**
 * Maps a repo path to the records whose documents cite it, most references first.
 *
 * A path nothing covers degrades to a keyword search tagged `by name`; a reference
 * whose file is gone on disk renders flagged `(missing)`.
 */
const cover = (w: Index, path: string, limit: number): string => {
  const found = w.records.flatMap(rec => {
    const refs = rec.documents.flatMap(d => d.refs.filter(ref => markdown.covers(ref, path)));

    return refs.length === 0 ? [] : [{ rec, refs }];
  });

  if (found.length === 0) return find(w, path, limit, 'by name');

  return found
    .sort((a, b) => b.refs.length - a.refs.length || (a.rec.id < b.rec.id ? -1 : 1))
    .slice(0, limit)
    .map(({ rec, refs }) => {
      const lines = [rec.id];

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
    path: z.string().trim().min(1).optional().describe('Repo path cited by a record.'),
    limit: z
      .number()
      .int()
      .min(1)
      .max(25)
      .default(5)
      .optional()
      .describe('Optional limit, default is 5, maximum is 25.'),
  })
  .refine(v => (v.query === undefined) !== (v.path === undefined), {
    error: 'Pass exactly one of query or path.',
  });

/** Hunts the records two ways — `query` ranks keywords, `path` maps records citing a repo path; exactly one per call. */
export const search: ToolCallback<typeof SEARCH_SCHEMA> = ({ query, path, limit }) => {
  const w = idx.load();
  const n = limit ?? 5;
  const text = query === undefined ? cover(w, path ?? '', n) : find(w, query, n);

  return { content: [{ type: 'text', text }] };
};
