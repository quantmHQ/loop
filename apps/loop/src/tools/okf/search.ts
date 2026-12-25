import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { markdown } from '~/core';
import { hunt, type Line } from '~/tools/hunt';
import { rule } from '~/tools/rule';

import type { Bundle, Page } from './idx';
import { idx } from './idx';

const line =
  (bundle: Bundle): Line =>
  (id, tag) => {
    const page = bundle.at.get(id);

    if (page === undefined) return undefined;

    const lines = [`${page.id}  [${idx.label(page)}]  ${tag}`, markdown.clip(page.desc)];

    if (page.donts !== '') lines.push(`Not about: ${markdown.clip(page.donts)}`);

    return lines.join('\n');
  };

const head = (page: Page): string => `${page.id}  [${idx.label(page)}]`;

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
      .describe('Optional limit, default is 5, maximum is 25.'),
  })
  .superRefine(rule.one(['query', 'path'], 'Pass exactly one of query or path.'));

const run: ToolCallback<typeof SEARCH_SCHEMA> = ({ query, path, limit }) => {
  const bundle = idx.load();
  const text =
    query === undefined
      ? hunt.cover(bundle, bundle.pages, path ?? '', limit ?? 5, head, line(bundle))
      : hunt.find(bundle, query, limit ?? 5, line(bundle));

  return { content: [{ type: 'text', text }] };
};

export const search = { run };
