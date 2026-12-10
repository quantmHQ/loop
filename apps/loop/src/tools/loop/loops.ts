import type { ToolCallback } from '@modelcontextprotocol/server';

import { list, roots } from './addresses.js';
import { LOOPS_SCHEMA, type LoopsOutput } from './schemas.js';

/** Finds loops by substring over template addresses — each match is a complete leap call the caller relays verbatim. */
export const loops =
  (templateRoots?: string[]): ToolCallback<typeof LOOPS_SCHEMA> =>
  ({ query }) => {
    const needle = query.toLowerCase();

    const matches = list(templateRoots ?? roots())
      .filter(({ segments }) => segments.join('/').includes(needle))
      .map(({ leap }) => ({ leap }));

    return {
      content: [{ type: 'text', text: JSON.stringify({ matches }) }],
      structuredContent: { matches } satisfies LoopsOutput,
    };
  };
