import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { NEXT_SCHEMA, next } from './next.js';
import { SEARCH_SCHEMA, search } from './search.js';
import { SHOW_SCHEMA, show } from './show.js';

export const DOCS_SCHEMA = z
  .object({
    next: NEXT_SCHEMA.optional(),
    search: SEARCH_SCHEMA.optional(),
    show: SHOW_SCHEMA.optional(),
  })
  .strict()
  .superRefine((raw, ctx) => {
    const keys = [raw.next, raw.search, raw.show].filter((key) => key !== undefined);

    if (keys.length !== 1) {
      ctx.addIssue({ code: 'custom', message: 'Pass exactly one of next, search, show.' });
    }
  });

/**
 * Dispatches the records tool's three modes — next, search, show.
 * Exactly one mode per call; the schema's refine is the guard.
 */
export const docs: ToolCallback<typeof DOCS_SCHEMA> = (input, ctx) => {
  if (input.next !== undefined) return next(input.next, ctx);

  if (input.search !== undefined) return search(input.search, ctx);

  if (input.show !== undefined) return show(input.show, ctx);

  throw new Error('docs: unreachable');
};
