import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { LOG_SCHEMA, log } from './log.js';
import { SEARCH_SCHEMA, search } from './search.js';
import { SHOW_SCHEMA, show } from './show.js';

export const OKFS_SCHEMA = z
  .object({
    search: SEARCH_SCHEMA.optional(),
    show: SHOW_SCHEMA.optional(),
    log: LOG_SCHEMA.optional(),
  })
  .strict()
  .superRefine((raw, ctx) => {
    const keys = [raw.search, raw.show, raw.log].filter((key) => key !== undefined);

    if (keys.length !== 1) {
      ctx.addIssue({ code: 'custom', message: 'Pass exactly one of search, show, log.' });
    }
  });

/**
 * Dispatches the archive's three modes — search, show, log — behind one tool entry.
 * Exactly one mode per call; the schema's refine is the guard.
 */
export const okfs: ToolCallback<typeof OKFS_SCHEMA> = (input, ctx) => {
  if (input.search !== undefined) return search(input.search, ctx);

  if (input.show !== undefined) return show(input.show, ctx);

  if (input.log !== undefined) return log(input.log, ctx);

  throw new Error('okfs: unreachable');
};
