import { existsSync } from 'node:fs';
import { join } from 'node:path';

import type { ServerContext, ToolCallback } from '@modelcontextprotocol/server';
import type { Environment } from 'nunjucks';

import { read } from '../../core/datafile.js';
import { meta } from '../../core/markdown.js';
import { type Entry, installed, name, scan } from './entries.js';
import { AT_SCHEMA, CMDS_SCHEMA, LEAP_SCHEMA, PROBES_SCHEMA, WORKFLOW_SCHEMA } from './schemas.js';

/** The server's render space — templates and roots resolved per connection, the cmds facts with them. */
export interface Space {
  njk: Environment;
  dirs: string[];
  facts: { adrs: string; okf: string };
}

interface Cmds {
  name: string;
  routine?: string;
  step: string;
}

interface Probes {
  name: string;
  routine?: string;
}

/** Leap call → candidate at arrays under `workflows/` — folder precedent: the routine's charter outranks its sibling file. */
const seek = ({ name: workflow, routine, step }: { name: string; routine?: string; step?: string }): string[][] => {
  if (step && routine) return [['workflows', workflow, routine, 'steps', step]];

  if (step) return [['workflows', workflow, 'steps', step]];

  if (routine)
    return [
      ['workflows', workflow, routine, 'charter'],
      ['workflows', workflow, routine],
    ];

  return [['workflows', workflow, 'charter']];
};

/** The cmds resolver — the first root whose `[step]` table wins; no merge, no cross-level fallback. */
const cmds = (
  { name: workflow, routine, step }: Cmds,
  dirs: string[],
  context: Record<string, unknown> = {},
): string => {
  const warn = (message: string): void => console.error(`[cmds] ${message}`);

  for (const root of dirs) {
    const base = join(root, 'workflows', workflow, ...(routine ? [routine] : []));
    const hit = read(base, 'cmds', warn);

    if (hit === undefined) continue;

    const map =
      typeof hit.data === 'object' && hit.data !== null && !Array.isArray(hit.data)
        ? (hit.data as Record<string, unknown>)
        : undefined;
    const table = map?.[step];

    if (typeof table !== 'object' || table === null || Array.isArray(table)) continue;

    const lines = Object.entries(table).flatMap(([cmd, command]) => {
      if (typeof command === 'string') return [`${cmd}: ${command}`];

      if (command !== null && typeof command === 'object' && !Array.isArray(command)) {
        const { command: lead, filename, args } = command as Record<string, unknown>;
        const parts: string[] = [];

        if (typeof lead === 'string' && lead !== '') parts.push(lead);
        else warn(`${hit.file}: ${cmd} needs a string command`);

        if (filename !== undefined) {
          if (typeof filename === 'string' && filename !== '') {
            const path = join(base, '_cmds', filename);

            if (!existsSync(path)) warn(`${hit.file}: ${cmd}: _cmds/${filename} does not exist`);

            parts.push(path);
          } else {
            warn(`${hit.file}: ${cmd} filename must be a string`);
          }
        }

        if (args !== undefined) {
          if (Array.isArray(args)) {
            for (const arg of args) {
              if (typeof arg !== 'string') warn(`${hit.file}: ${cmd} arg must be a string`);

              let value = String(arg);

              // {okf}/{adrs} are engine facts — the same source the pages receive; every other braced word is a hint.
              if (typeof context.okf === 'string') value = value.replaceAll('{okf}', context.okf);
              if (typeof context.adrs === 'string') value = value.replaceAll('{adrs}', context.adrs);

              parts.push(value);
            }
          } else {
            warn(`${hit.file}: ${cmd} args must be a list of strings`);
          }
        }

        return [`${cmd}: ${parts.join(' ')}`.trimEnd()];
      }

      warn(`${hit.file}: ${cmd} must be a string or a command table`);

      return [`${cmd}: ${JSON.stringify(command)}`];
    });

    return lines.join('\n') || 'no_commands';
  }

  return 'no_commands';
};

/** The probes resolver — the first root with a probes map wins; no merge, no cross-level fallback. */
const probes = ({ name: workflow, routine }: Probes, dirs: string[]): string => {
  const warn = (message: string): void => console.error(`[probes] ${message}`);

  for (const root of dirs) {
    const hit = read(join(root, 'workflows', workflow, ...(routine ? [routine] : [])), 'probes', warn);

    if (hit === undefined) continue;

    if (typeof hit.data !== 'object' || hit.data === null || Array.isArray(hit.data)) continue;

    const lines = Object.entries(hit.data).flatMap(([probe, request]) => {
      if (typeof request === 'string') return [`${probe}: ${request}`];

      console.error(`[probes] ${hit.file}: ${probe} must be a string`);

      return [];
    });

    return lines.join('\n') || 'no_probes';
  }

  return 'no_probes';
};

/** Levenshtein edit distance — one rolling row. */
const distance = (a: string, b: string): number => {
  const row: number[] = Array.from({ length: a.length + 1 }, (_, i) => i);

  for (let j = 1; j <= b.length; j++) {
    let prev = row[0] ?? 0;

    row[0] = j;

    for (let i = 1; i <= a.length; i++) {
      const tmp = row[i] ?? 0;

      row[i] = Math.min((row[i] ?? 0) + 1, (row[i - 1] ?? 0) + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }

  return row[a.length] ?? 0;
};

/** Per-requested-segment best match anywhere in the candidate — a typo or a swap still lands. */
const score = (requested: string[], candidate: string[]): number =>
  requested.reduce((sum, r) => sum + Math.min(...candidate.map(c => distance(r, c))), 0) +
  Math.abs(requested.length - candidate.length);

/** Closest entry to a missed call, or nothing when no entry exists. */
const nearest = (at: string[], dirs: string[]): Entry | undefined => {
  let best: Entry | undefined;
  let rank = Infinity;

  for (const entry of scan(dirs)) {
    const next = score(at, entry.at);

    if (next < rank) {
      best = entry;
      rank = next;
    }
  }

  return best;
};

/** Distinguishes nunjucks' miss from real failures — a miss is the not_found path, anything else is a bug. */
const missing = (err: unknown): boolean => err instanceof Error && err.message.includes('template not found');

/**
 * Renders one resolved template through nunjucks — bodies compose (bench `_base` inheritance), the engine owns delivery.
 *
 * Frontmatter is metadata: it is removed from the page before delivery.
 *
 * not_found carries `isError: true` — the flag is transport, the text prefix is the
 * semantic the tool description teaches (report and stop, never improvise).
 */
export const leap =
  (space: (ctx: ServerContext) => Promise<Space>): ToolCallback<typeof LEAP_SCHEMA> =>
  async (input, ctx) => {
    const { njk, dirs, facts } = await space(ctx);
    const parsed =
      'probes' in input
        ? PROBES_SCHEMA.safeParse(input)
        : 'cmds' in input
          ? CMDS_SCHEMA.safeParse(input)
          : 'at' in input
            ? AT_SCHEMA.safeParse(input)
            : WORKFLOW_SCHEMA.safeParse(input);

    if (!parsed.success) {
      return {
        content: [
          {
            type: 'text',
            text: parsed.error.issues.map(i => `${i.path.join('.') || 'input'}: ${i.message}`).join('\n'),
          },
        ],
        isError: true,
      };
    }

    const data = parsed.data;

    if ('cmds' in data) {
      return { content: [{ type: 'text', text: cmds(data.cmds, installed(dirs), facts) }] };
    }

    if ('probes' in data) {
      return { content: [{ type: 'text', text: probes(data.probes, installed(dirs)) }] };
    }

    const candidates = 'at' in data ? [data.at] : seek(data);
    const params = 'params' in data ? data.params : undefined;
    const all = scan(dirs);
    const index = new Map(all.map(entry => [entry.at.join('/'), entry]));

    for (const at of candidates) {
      const hit: Entry | undefined = index.get(at.join('/'));

      if (hit === undefined) continue;

      try {
        const text = njk.render(hit.file, { ...facts, ...params });

        return { content: [{ type: 'text', text: meta(text).body }] };
      } catch (err) {
        if (!missing(err)) throw err;

        console.error(`[leap] template not found: ${hit.file}`, err);
      }
    }

    const preferred = candidates[0];

    // candidates is never empty — seek and the at form always yield one;
    // the guard only narrows the indexed access for the type checker.
    if (preferred === undefined) {
      return { content: [{ type: 'text', text: 'not_found' }], isError: true };
    }

    const miss = JSON.stringify(name(preferred));
    const hint = nearest(preferred, dirs);

    return {
      content: [
        {
          type: 'text',
          text:
            hint === undefined
              ? `not_found: ${miss}`
              : `not_found: ${miss}\ndid you mean: ${JSON.stringify(hint.leap)}`,
        },
      ],
      isError: true,
    };
  };
