import { ConditionNotMetError, type ErrorOptions } from './base.js';

export type Enforce = (condition: unknown, options?: ErrorOptions) => asserts condition;

/**
 * Asserts that a value holds — throws a {@link ConditionNotMetError} on any
 * falsy argument: `null`, `undefined`, `''`, `0`, `false`, `NaN`.
 *
 * Truthiness is the contract, and it is the narrow one: a boolean guard written
 * with `enforce` fires — the guard's own failure branch is the assert. The
 * assertion narrows the argument downstream by truthiness, so optional fields
 * (`T | null | undefined`) resolve to `T` after the call.
 *
 * ## Performance & Execution
 * - **Low Overhead** — Executes a simple conditional branch; no stack trace or
 *   exception object is allocated unless the assertion fails.
 *
 * @param condition Evaluated value. Throws if falsy.
 * @param options Exception options supplying custom HTTP codes and diagnostic messages.
 * @throws {@link ConditionNotMetError} when the value is falsy.
 */
export const enforce: Enforce = (condition, options) => {
  if (!condition) throw new ConditionNotMetError(options);
};

export type ThrowIf = (condition: boolean, options?: ErrorOptions) => void;

/**
 * Asserts that a boolean condition is false, throwing a {@link ConditionNotMetError}
 * when true — the inverse branch of {@link enforce} for boolean guards.
 *
 * Sugar only: carries no assertion signature, because TypeScript has no negative
 * assertion — nothing downstream narrows. Use {@link enforce} when the narrowed
 * value is what matters, `throwif` when the refusal itself is the point.
 *
 * ## Performance & Execution
 * - **Low Overhead** — Executes a simple conditional branch; no stack trace or
 *   exception object is allocated unless the assertion fails.
 *
 * @param condition Evaluated boolean condition. Throws if true.
 * @param options Exception options supplying custom HTTP codes and diagnostic messages.
 * @throws {@link ConditionNotMetError} when the condition evaluates to true.
 */
export const throwif: ThrowIf = (condition, options) => {
  if (condition) throw new ConditionNotMetError(options);
};
