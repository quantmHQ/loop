import { type As, as } from './as.js';
import { type Enforce, type ThrowIf, enforce, throwif } from './fns.js';
import { type Is, is } from './is.js';
import { why, type Why } from './why.js';

export { BaseError, ConditionNotMetError } from './base.js';
export type { As, Enforce, Is, ThrowIf, Why };

export { as, enforce, is, throwif, why };

export interface Errors {
  enforce: Enforce;
  throwif: ThrowIf;
  is: Is;
  as: As;
  why: Why;
}

export const errors: Errors = { enforce, throwif, is, as, why };
