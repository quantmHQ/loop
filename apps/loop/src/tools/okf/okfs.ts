import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { rule } from '~/tools/rule';

import { LOG_SCHEMA, log } from './log';
import { SEARCH_SCHEMA, search } from './search';
import { SHOW_SCHEMA, show } from './show';

export const OKFS_SCHEMA = z
  .object({
    search: SEARCH_SCHEMA.optional(),
    show: SHOW_SCHEMA.optional(),
    log: LOG_SCHEMA.optional(),
  })
  .strict()
  .superRefine(rule.one(['search', 'show', 'log'], 'Pass exactly one of search, show, log.'));

const run: ToolCallback<typeof OKFS_SCHEMA> = (input, ctx) => {
  if (input.search !== undefined) return search.run(input.search, ctx);

  if (input.show !== undefined) return show.run(input.show, ctx);

  if (input.log !== undefined) return log.run(input.log, ctx);

  throw new Error('okfs: unreachable');
};

export const okfs = { run };
