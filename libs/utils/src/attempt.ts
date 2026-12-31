export interface Success<T> {
  data: T;
  error?: never;
}

export interface Failure {
  data?: never;
  error: Error;
}

export type Result<T> = Success<T> | Failure;

const ok = <T>(data: T): Success<T> => ({ data });

const fail = (err: unknown): Failure => {
  if (err instanceof Error) return { error: err };

  let message: string;

  try {
    message = String(err);
  } catch {
    message = 'unstringifiable thrown value';
  }

  return { error: new Error(message, { cause: err }) };
};

function safe<T>(fn: () => Promise<T>): Promise<Result<T>>;
function safe<T>(fn: () => T): Result<T>;

function safe(fn: () => unknown): unknown {
  try {
    const out = fn();

    return out instanceof Promise ? out.then(ok, fail) : ok(out);
  } catch (err) {
    return fail(err);
  }
}

/**
 * Runs a sync or async thunk and returns a Result. Never throws.
 *
 * The `try` wraps the call itself, so a thunk that throws before returning its
 * Promise is caught. Overload order: the promise overload first, the sync
 * overload second.
 *
 * ## Normalization
 *
 * - Errors pass through verbatim: class, code, cause chain, metadata. Preserves
 *   the original instance; classifiers that inspect with `instanceof` do not read
 *   `cause` — rethrow the original when classification matters.
 * - Non-Error values (`null`, `''`, `0`, strings, plain objects) wrap once:
 *   `new Error(String(err), { cause: err })`.
 * - `error` is always a truthy `Error` — the truthy check is total. A value whose
 *   `String()` throws still wraps (message falls back, `cause` keeps the original).
 *   No flattened message is stored; compute the string view at the boundary.
 */
export const attempt = Object.assign(safe, { ok, fail });
