// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ErrorCtor<T = unknown> = abstract new (...args: any[]) => T;

const DEPTH = 4;
const CAP = 32;

/**
 * Walks an error graph and yields every reachable `Error` node in a pinned order.
 *
 * One traversal serving `errors.is`, `errors.as`, and `errors.why` — a second
 * walker would let the three projections drift apart on the same input. Direct
 * `instanceof` is the depth-1 special case of this walk.
 *
 * ## Visit order (pinned)
 *
 * 1. The node itself.
 * 2. The `cause` subtree, depth-first.
 * 3. `AggregateError.errors` members, left to right, one level below their aggregate.
 *
 * `errors.as` returns the first match in this order and `errors.why` joins
 * messages in it — the order is a spec decision, not implementation luck.
 *
 * ## Bounds
 *
 * - `DEPTH` caps each branch at 4 levels. Fan-out members sit one level below
 *   their aggregate, so a multi-address connect failure (wrapper → `cause` →
 *   `AggregateError` → members) stays inside the bound.
 * - `CAP` stops the work after 32 visited nodes. Fan-out multiplies visited
 *   nodes at constant depth — the cap is what ends a 40-member aggregate.
 *
 * A non-`Error` node ends its branch. The Error test is `instanceof`, wrapped
 * in try/catch — the repo compiles against `lib: es2022`, which has no
 * `Error.isError`. Known consequence: error objects from foreign realms (vm
 * isolates, worker threads) fail the test; if a consumer appears, the check is
 * one line behind this traversal.
 */
export function* walk(src: unknown): Generator<Error> {
  let visited = 0;

  function* visit(node: unknown, depth: number): Generator<Error> {
    if (visited >= CAP || depth >= DEPTH || !error(node)) return;

    visited++;
    yield node;
    yield* visit(node.cause, depth + 1);

    if (node instanceof AggregateError) {
      for (const member of node.errors) yield* visit(member, depth + 1);
    }
  }

  yield* visit(src, 0);
}

/**
 * Tests Error-ness through the guarded instanceof the walk's bounds rely on.
 *
 * Single home for the invariant — `errors.why` consumes it for the
 * top-level branch instead of keeping an unguarded second form.
 */
export function error(value: unknown): value is Error {
  try {
    return value instanceof Error;
  } catch {
    return false;
  }
}
