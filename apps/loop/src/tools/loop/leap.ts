import type { ToolCallback } from '@modelcontextprotocol/server';
import type { Environment } from 'nunjucks';

import { meta } from '../../core/markdown.js';
import { type Address, list, roots } from './addresses.js';
import { LEAP_SCHEMA, PATH_SCHEMA, WORKFLOW_SCHEMA } from './schemas.js';

/** Leap call → file segments under `workflows/` — folder precedent: the routine's charter outranks its sibling file. */
const compose = ({
  name,
  routine,
  step,
}: {
  name: string;
  routine?: string;
  step?: string;
}): string[][] => {
  if (step && routine) return [['workflows', name, routine, 'steps', step]];

  if (step) return [['workflows', name, 'steps', step]];

  if (routine)
    return [
      ['workflows', name, routine, 'charter'],
      ['workflows', name, routine],
    ];

  return [['workflows', name, 'charter']];
};

/** Levenshtein edit distance — one rolling row. */
const distance = (a: string, b: string): number => {
  const row: number[] = Array.from({ length: a.length + 1 }, (_, i) => i);

  for (let j = 1; j <= b.length; j++) {
    let prev = row[0] ?? 0;

    row[0] = j;

    for (let i = 1; i <= a.length; i++) {
      const tmp = row[i] ?? 0;

      row[i] = Math.min(
        (row[i] ?? 0) + 1,
        (row[i - 1] ?? 0) + 1,
        prev + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      prev = tmp;
    }
  }

  return row[a.length] ?? 0;
};

/** Per-requested-segment best match anywhere in the candidate — a typo or a swap still lands. */
const score = (requested: string[], candidate: string[]): number =>
  requested.reduce((sum, r) => sum + Math.min(...candidate.map((c) => distance(r, c))), 0) +
  Math.abs(requested.length - candidate.length);

const nearest = (segments: string[], templateRoots: string[]): string => {
  let best = { path: '', rank: Infinity };

  for (const { segments: candidate } of list(templateRoots)) {
    const rank = score(segments, candidate);

    if (rank < best.rank) best = { path: candidate.join('/'), rank };
  }

  return best.path;
};

/** Distinguishes nunjucks' miss from real failures — a miss is the not_found path, anything else is a bug. */
const missing = (err: unknown): boolean =>
  err instanceof Error && err.message.includes('template not found');

/**
 * Renders one resolved template through nunjucks — bodies compose (bench `_base` inheritance), the engine owns delivery.
 *
 * Frontmatter is metadata: it is removed from the page before delivery.
 *
 * not_found carries `isError: true` — the flag is transport, the text prefix is the
 * semantic the tool description teaches (report and stop, never improvise).
 */
export const leap =
  (
    njk: Environment,
    templateRoots?: string[],
    context: Record<string, unknown> = {},
  ): ToolCallback<typeof LEAP_SCHEMA> =>
  (input) => {
    const parsed =
      'path' in input ? PATH_SCHEMA.safeParse(input) : WORKFLOW_SCHEMA.safeParse(input);

    if (!parsed.success) {
      return {
        content: [
          {
            type: 'text',
            text: parsed.error.issues
              .map((i) => `${i.path.join('.') || 'input'}: ${i.message}`)
              .join('\n'),
          },
        ],
        isError: true,
      };
    }

    const data = parsed.data;
    const candidates = 'path' in data ? [data.path] : compose(data);
    const params = 'params' in data ? data.params : undefined;
    const all = list(templateRoots ?? roots());
    const at = new Map(all.map((entry) => [entry.segments.join('/'), entry]));

    for (const segments of candidates) {
      const hit: Address | undefined = at.get(segments.join('/'));

      if (hit === undefined) continue;

      try {
        const text = njk.render(hit.file, { ...context, ...params });

        return { content: [{ type: 'text', text: meta(text).body }] };
      } catch (err) {
        if (!missing(err)) throw err;

        console.error(`[leap] template not found: ${hit.file}`, err);
      }
    }

    const preferred = candidates[0];

    // candidates is never empty — compose and the path form always yield one;
    // the guard only narrows the indexed access for the type checker.
    if (preferred === undefined) {
      return { content: [{ type: 'text', text: 'not_found' }], isError: true };
    }

    return {
      content: [
        {
          type: 'text',
          text: `not_found: ${preferred.join('/')}\ndid you mean: ${nearest(preferred, templateRoots ?? roots())}`,
        },
      ],
      isError: true,
    };
  };
