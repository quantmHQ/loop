import { existsSync } from 'node:fs';
import { join, sep } from 'node:path';

import type { ServerContext, ToolCallback } from '@modelcontextprotocol/server';
import type { Environment } from 'nunjucks';
import type { z } from 'zod';

import { type Facts } from '../../config.js';
import { read, record, type Warn } from '../../core/datafile.js';
import { markdown } from '../../core/markdown.js';
import { type Entry, installed, name, scan } from './entries.js';
import { CMDS_SCHEMA, LEAP_SCHEMA, PROBES_SCHEMA, WORKFLOW_SCHEMA } from './schemas.js';

/** The server's render space — templates and roots resolved per connection, the cmds facts with them. */
export interface Space {
  njk: Environment;
  dirs: string[];
  facts: Facts;
}

type Workflow = z.infer<typeof WORKFLOW_SCHEMA>;
type CmdsForm = z.infer<typeof CMDS_SCHEMA>;
type ProbesForm = z.infer<typeof PROBES_SCHEMA>;
type Level = ProbesForm['probes'];

/** A table a resolver kept, the file it came from, and the folder that owns `_cmds/`. */
interface Hit {
  file: string;
  dir: string;
  table: Record<string, unknown>;
}

/** Chooses the table a root's file must hold for that root to win; undefined defers to the next root. */
type Keep = (data: Record<string, unknown>) => Record<string, unknown> | undefined;

/** Leap call → candidate at arrays under `workflows/` — folder precedent: the routine's charter outranks its sibling file. */
const seek = ({ name: workflow, routine, step }: Workflow): string[][] => {
  if (step && routine) return [['workflows', workflow, routine, 'steps', step]];

  if (step) return [['workflows', workflow, 'steps', step]];

  if (routine)
    return [
      ['workflows', workflow, routine, 'charter'],
      ['workflows', workflow, routine],
    ];

  return [['workflows', workflow, 'charter']];
};

/** The `[tag]` stderr warner — one closure behind every resolver. */
const tagged =
  (tag: string): Warn =>
  message =>
    console.error(`[${tag}] ${message}`);

/** Walks the installed roots for a ref's data file — the first whose table the resolver keeps wins; no merge, no cross-level fallback. */
const walk = (ref: Level, file: string, dirs: string[], warn: Warn, keep: Keep): Hit | undefined => {
  for (const root of installed(dirs)) {
    const dir = join(root, 'workflows', ref.name, ...(ref.routine ? [ref.routine] : []));
    const loaded = read(dir, file, warn);

    if (loaded === undefined) continue;

    const data = record(loaded.data);

    if (data === undefined) continue;

    const table = keep(data);

    if (table !== undefined) return { file: loaded.file, dir, table };
  }

  return undefined;
};

/** One table-shaped command — an anomaly warns and the line still returns, miss visible. */
const line = (cmd: string, row: Record<string, unknown>, hit: Hit, facts: Facts, warn: Warn): string => {
  const parts: string[] = [];
  const command = row.command;

  if (typeof command === 'string' && command !== '') parts.push(command);
  else warn(`${hit.file}: ${cmd} needs a string command`);

  const filename = row.filename;

  if (filename !== undefined) {
    if (typeof filename === 'string' && filename !== '') {
      const base = join(hit.dir, '_cmds');
      const path = join(base, filename);

      if (!path.startsWith(`${base}${sep}`)) warn(`${hit.file}: ${cmd}: _cmds/${filename} escapes _cmds`);
      if (!existsSync(path)) warn(`${hit.file}: ${cmd}: _cmds/${filename} does not exist`);

      parts.push(path);
    } else {
      warn(`${hit.file}: ${cmd} filename must be a string`);
    }
  }

  const args = row.args;

  if (args !== undefined) {
    if (Array.isArray(args)) {
      for (const arg of args) {
        if (typeof arg !== 'string') warn(`${hit.file}: ${cmd} arg must be a string`);

        // {okf}/{adrs} are engine facts — the same source the pages receive; every other braced word is a hint.
        parts.push(String(arg).replaceAll('{okf}', facts.okf).replaceAll('{adrs}', facts.adrs));
      }
    } else {
      warn(`${hit.file}: ${cmd} args must be a list of strings`);
    }
  }

  return `${cmd}: ${parts.join(' ')}`.trimEnd();
};

/** The cmds resolver — the first root whose `[step]` table wins; no merge, no cross-level fallback. */
const cmds = ({ cmds: ref }: CmdsForm, dirs: string[], facts: Facts): string => {
  const warn = tagged('cmds');
  const hit = walk(ref, 'cmds', dirs, warn, data => record(data[ref.step]));

  if (hit === undefined) return 'no_commands';

  const lines = Object.entries(hit.table).map(([cmd, value]) => {
    const row = record(value);

    if (typeof value === 'string') return `${cmd}: ${value}`;
    if (row !== undefined) return line(cmd, row, hit, facts, warn);

    warn(`${hit.file}: ${cmd} must be a string or a command table`);

    return `${cmd}: ${JSON.stringify(value)}`;
  });

  return lines.join('\n') || 'no_commands';
};

/** The probes resolver — the first root with a probes map wins; no merge, no cross-level fallback. */
const probes = ({ probes: ref }: ProbesForm, dirs: string[]): string => {
  const warn = tagged('probes');
  const hit = walk(ref, 'probes', dirs, warn, data => data);

  if (hit === undefined) return 'no_probes';

  const lines = Object.entries(hit.table).map(([probe, request]) => {
    if (typeof request !== 'string') warn(`${hit.file}: ${probe} must be a string`);

    return `${probe}: ${typeof request === 'string' ? request : JSON.stringify(request)}`;
  });

  return lines.join('\n') || 'no_probes';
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
const nearest = (at: string[], all: Entry[]): Entry | undefined => {
  let best: Entry | undefined;
  let rank = Infinity;

  for (const entry of all) {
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

    if ('cmds' in input) return { content: [{ type: 'text', text: cmds(input, dirs, facts) }] };

    if ('probes' in input) return { content: [{ type: 'text', text: probes(input, dirs) }] };

    const candidates = 'at' in input ? [input.at] : seek(input);
    const params = 'params' in input ? input.params : undefined;
    const all = scan(dirs);
    const index = new Map(all.map(entry => [entry.at.join('/'), entry]));

    for (const at of candidates) {
      const hit = index.get(at.join('/'));

      if (hit === undefined) continue;

      try {
        const text = njk.render(hit.file, { ...facts, ...params });

        return { content: [{ type: 'text', text: markdown.meta(text).body }] };
      } catch (err) {
        if (!missing(err)) throw err;

        console.error(`[leap] template not found: ${hit.file}`, err);
      }
    }

    const preferred = candidates[0];
    const miss = JSON.stringify(name(preferred));
    const hint = nearest(preferred, all);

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
