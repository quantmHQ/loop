import { z } from 'zod';

const SLUG = /^[a-z][a-z0-9-]*$/;
const SLUG_SCHEMA = z.string().regex(SLUG);

/** The leap call contract — workflow form or free-form entry, exclusive. */
export const WORKFLOW_SCHEMA = z
  .object({
    name: SLUG_SCHEMA.describe('Workflow name'),
    routine: SLUG_SCHEMA.optional().describe('Routine within the workflow'),
    step: SLUG_SCHEMA.optional().describe('Current step name, not number'),
    params: z.record(z.string(), z.unknown()).optional().describe('Optional extra data for dynamic steps'),
  })
  .strict();

export const AT_SCHEMA = z
  .object({
    at: z.array(SLUG_SCHEMA).min(1).max(4).describe('Entry location under the template root, one slug per level'),
  })
  .strict();

export const CMDS_SCHEMA = z
  .object({
    cmds: z
      .object({
        name: SLUG_SCHEMA.describe('Workflow name'),
        routine: SLUG_SCHEMA.optional().describe('Routine within the workflow'),
        step: SLUG_SCHEMA.describe('Step whose commands to return'),
      })
      .strict(),
  })
  .strict();

export const PROBES_SCHEMA = z
  .object({
    probes: z
      .object({
        name: SLUG_SCHEMA.describe('Workflow name'),
        routine: SLUG_SCHEMA.optional().describe('Routine within the workflow'),
      })
      .strict(),
  })
  .strict();

export const LEAP_SCHEMA = z.union([WORKFLOW_SCHEMA, AT_SCHEMA, CMDS_SCHEMA, PROBES_SCHEMA]);

export type Leap = z.input<typeof LEAP_SCHEMA>;

export const LOOPS_SCHEMA = z.object({
  query: z.string().describe('Text to match against template entries'),
});

export const LOOPS_OUTPUT_SCHEMA = z.object({
  matches: z.array(z.object({ leap: LEAP_SCHEMA, about: z.string(), kind: z.enum(['agent', 'inline']) })),
});

export type LoopsOutput = z.infer<typeof LOOPS_OUTPUT_SCHEMA>;

export type Matches = LoopsOutput['matches'];
