import { type ErrorCtor, walk } from './walk.js';

export type As = <T>(src: unknown, destination: ErrorCtor<T>) => T | undefined;

/**
 * Extracts the first error on `src`'s chain matching `destination`.
 *
 * Walks the shared traversal and returns the first match in pinned visit
 * order — the node, then the `cause` subtree, then `AggregateError` members
 * left to right. Total function — never throws. Guards against
 * null/undefined/primitive sources and non-constructor destinations;
 * `instanceof` is wrapped in try/catch: broken prototype chains and
 * non-constructable callables (arrow functions) throw TypeError at runtime
 * even after the typeof guard.
 *
 * @param src Value to search.
 * @param destination Error class to extract.
 * @returns The matched node typed `T`, `undefined` when nothing matches.
 */
export const as: As = (src, destination) => {
  if (!src || typeof destination !== 'function') return undefined;

  for (const node of walk(src)) {
    try {
      if (node instanceof destination) return node;
    } catch {
      continue;
    }
  }

  return undefined;
};
