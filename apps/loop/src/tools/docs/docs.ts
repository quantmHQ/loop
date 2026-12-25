import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { rule } from '~/tools/rule';

import { NEXT_SCHEMA, next } from './next';
import { PATH_SCHEMA, path } from './path';
import { SEARCH_SCHEMA, search } from './search';
import { SHOW_SCHEMA, show } from './show';

export const DOCS_SCHEMA = z
  .object({
    next: NEXT_SCHEMA.optional(),
    path: PATH_SCHEMA.optional(),
    search: SEARCH_SCHEMA.optional(),
    show: SHOW_SCHEMA.optional(),
  })
  .strict()
  .superRefine(rule.one(['next', 'path', 'search', 'show'], 'Pass exactly one of next, path, search, show.'));

const run: ToolCallback<typeof DOCS_SCHEMA> = (input, ctx) => {
  if (input.next !== undefined) return next.run(input.next, ctx);

  if (input.path !== undefined) return path.run(input.path, ctx);

  if (input.search !== undefined) return search.run(input.search, ctx);

  if (input.show !== undefined) return show.run(input.show, ctx);

  throw new Error('docs: unreachable');
};

export const docs = { run };
