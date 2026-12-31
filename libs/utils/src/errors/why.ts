import { error, walk } from './walk.js';

interface Coded {
  code?: unknown;
}

export type Why = (err: unknown) => string;

/**
 * Flattens an error graph to a single message.
 *
 * `Error.message` drops the fault when the top-level error is a wrapper. undici
 * raises `TypeError: fetch failed` and puts the cause — `ECONNRESET`,
 * `ConnectTimeoutError`, a TLS reset — on `cause`. Logged by message alone, the
 * failure reads as two words and needs a curl probe to diagnose (ADR-00168
 * D-138).
 *
 * Traversal is {@link walk}; visit order and bounds are pinned there. Messages
 * are joined in visit order, deduplicated, with `: ` as the separator.
 *
 * A string `code` is appended in parentheses when the message does not already
 * contain it. Non-string codes are ignored.
 *
 * ## Input contract
 *
 * A top-level non-`Error` formats with `String(err)`. A plain `{ message, code }`
 * object formats as `[object Object]`: only `Error` instances are walked. This
 * is consumer misuse, not a case to handle.
 *
 * Consumers call this at the string boundary — logger metadata, user-facing
 * messages. No failure computes a message automatically.
 *
 * @returns Joined messages of the visited nodes.
 */
export const why: Why = err => {
  if (!error(err)) return String(err);

  const chain: string[] = [];

  for (const at of walk(err)) {
    const code = (at as Error & Coded).code;
    const tagged = typeof code === 'string' && !at.message.includes(code) ? `${at.message} (${code})` : at.message;

    if (tagged && !chain.includes(tagged)) chain.push(tagged);
  }

  return chain.join(': ');
};
