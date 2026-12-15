import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { loadConfig } from '../../config.js';

export const PATH_SCHEMA = z
  .object({})
  .strict()
  .describe('No arguments. Returns the resolved roots — the records root and the OKF bundle root.');

/** Exposes the resolved roots so no caller guesses where records or the bundle live. */
export const path: ToolCallback<typeof PATH_SCHEMA> = () => {
  const config = loadConfig();

  return {
    content: [{ type: 'text', text: `adrs: ${config.adrs.path}\nokf: ${config.okf.path}` }],
    structuredContent: { adrs: config.adrs.path, okf: config.okf.path },
  };
};
