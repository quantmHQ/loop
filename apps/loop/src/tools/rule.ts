import { z } from 'zod';

import type { Table } from '~/core';

type Form = Table;

type Check = (raw: Form, ctx: z.RefinementCtx) => void;

const one =
  (keys: string[], error: string): Check =>
  (raw, ctx) => {
    if (keys.filter(key => raw[key] !== undefined).length !== 1) ctx.addIssue({ code: 'custom', message: error });
  };

export const rule = { one };
