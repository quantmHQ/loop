import { as } from './as.js';
import { type ErrorCtor } from './walk.js';

export type Is = (src: unknown, destination: ErrorCtor) => boolean;

/**
 * Determines whether any error on `src`'s chain matches `destination`.
 *
 * Total predicate — never throws, asserts nothing about `src`. A wrapped chain
 * can match deep, so a `src is InstanceType<T>` return would be unsound exactly
 * where the walk is most useful; `errors.as` does extraction.
 *
 * Walks the shared traversal and matches on any node — direct `instanceof` is
 * the depth-1 special case. Guards against null/undefined/primitive sources
 * and non-constructor destinations; `instanceof` runs inside `errors.as`'s
 * try/catch, so broken prototype chains and non-constructable callables (arrow
 * functions) throw TypeError at runtime even after the typeof guard.
 *
 * @param src Value to test.
 * @param destination Error class to test against.
 * @returns True when any walked node is an instance of `destination`.
 */
export const is: Is = (src, destination) => as(src, destination) !== undefined;
