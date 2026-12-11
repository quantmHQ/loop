import { z } from 'zod';

const SLUG = /^[a-z][a-z0-9-]*$/;
const SLUG_SCHEMA = z.string().regex(SLUG);

/** The leap call contract — workflow form or content address, exclusive. */
export const WORKFLOW_SCHEMA = z
  .object({
    name: SLUG_SCHEMA.describe('Workflow name'),
    routine: SLUG_SCHEMA.optional().describe('Routine within the workflow'),
    step: SLUG_SCHEMA.optional().describe('Current step name, not number'),
    params: z
      .record(z.string(), z.unknown())
      .optional()
      .describe('Optional extra data for dynamic steps'),
  })
  .strict();

export const PATH_SCHEMA = z
  .object({
    path: z
      .array(SLUG_SCHEMA)
      .min(1)
      .max(4)
      .describe('Content address under the template root, one slug per level'),
  })
  .strict();

export const LEAP_SCHEMA = z.union([WORKFLOW_SCHEMA, PATH_SCHEMA]);

export type Leap = z.input<typeof LEAP_SCHEMA>;

export const LOOPS_SCHEMA = z.object({
  query: z.string().describe('Text to match against template addresses'),
});

export const LOOPS_OUTPUT_SCHEMA = z.object({
  matches: z.array(
    z.object({ leap: LEAP_SCHEMA, about: z.string(), kind: z.enum(['agent', 'interactive']) }),
  ),
});

export type LoopsOutput = z.infer<typeof LOOPS_OUTPUT_SCHEMA>;

export type Matches = LoopsOutput['matches'];
