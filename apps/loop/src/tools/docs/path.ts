import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { config } from '~/config';

export const PATH_SCHEMA = z
  .object({})
  .strict()
  .describe('No arguments. Returns the resolved roots — the records root and the OKF bundle root.');

const run: ToolCallback<typeof PATH_SCHEMA> = () => {
  const { adrs, okf } = config.load();

  return {
    content: [{ type: 'text', text: `adrs: ${adrs.path}\nokf: ${okf.path}` }],
    structuredContent: { adrs: adrs.path, okf: okf.path },
  };
};

export const path = { run };
