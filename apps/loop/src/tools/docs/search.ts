import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { markdown } from '~/core';
import { hunt, type Line } from '~/tools/hunt';
import { rule } from '~/tools/rule';

import type { Dossier, Index } from './idx';
import { idx } from './idx';

const line =
  (index: Index): Line =>
  (id, tag) => {
    const entry = index.at.get(id);

    if (entry === undefined) return undefined;

    const desc = entry.desc === '' ? '' : `\n${markdown.clip(entry.desc)}`;

    return `${id}  [${'documents' in entry ? 'Record' : 'Document'}]  ${tag}${desc}`;
  };

const head = (dossier: Dossier): string => dossier.id;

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
  .superRefine(rule.one(['query', 'path'], 'Pass exactly one of query or path.'));

const run: ToolCallback<typeof SEARCH_SCHEMA> = ({ query, path, limit }) => {
  const index = idx.load();
  const text =
    query === undefined
      ? hunt.cover(index, index.records, path ?? '', limit ?? 5, head, line(index))
      : hunt.find(index, query, limit ?? 5, line(index));

  return { content: [{ type: 'text', text }] };
};

export const search = { run };
