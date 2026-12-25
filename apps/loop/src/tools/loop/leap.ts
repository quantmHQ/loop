import { existsSync } from 'node:fs';
import { join, sep } from 'node:path';

import type { ServerContext, ToolCallback } from '@modelcontextprotocol/server';
import type { Environment } from 'nunjucks';
import type { z } from 'zod';

import type { Facts } from '~/config';
import { datafile, markdown, type Table, type Warn } from '~/core';

import { entries, type Entry } from './entries';
import { CMDS_SCHEMA, LEAP_SCHEMA, PROBES_SCHEMA, WORKFLOW_SCHEMA } from './schemas';

export interface Space {
  env: Environment;
  dirs: string[];
  facts: Facts;
}

type Workflow = z.infer<typeof WORKFLOW_SCHEMA>;
type CmdsForm = z.infer<typeof CMDS_SCHEMA>;
type ProbesForm = z.infer<typeof PROBES_SCHEMA>;
type Level = ProbesForm['probes'];

interface Kept {
  file: string;
  dir: string;
  table: Table;
}

type Keep = (data: Table) => Table | undefined;

export type Resolver = (ctx: ServerContext) => Promise<Space>;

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

const tagged =
  (tag: string): Warn =>
  message =>
    console.error(`[${tag}] ${message}`);

const trawl = (ref: Level, file: string, dirs: string[], warn: Warn, keep: Keep): Kept | undefined => {
  for (const root of entries.installed(dirs)) {
    const dir = join(root, 'workflows', ref.name, ...(ref.routine ? [ref.routine] : []));
    const loaded = datafile.read(dir, file, warn);

    if (loaded === undefined) continue;

    const data = datafile.record(loaded.data);

    if (data === undefined) continue;

    const table = keep(data);

    if (table !== undefined) return { file: loaded.file, dir, table };
  }

  return undefined;
};

const line = (cmd: string, row: Table, hit: Kept, facts: Facts, warn: Warn): string => {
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

        parts.push(String(arg).replaceAll('{okf}', facts.okf).replaceAll('{adrs}', facts.adrs));
      }
    } else {
      warn(`${hit.file}: ${cmd} args must be a list of strings`);
    }
  }

  return `${cmd}: ${parts.join(' ')}`.trimEnd();
};

const cmds = ({ cmds: ref }: CmdsForm, dirs: string[], facts: Facts): string => {
  const warn = tagged('cmds');
  const hit = trawl(ref, 'cmds', dirs, warn, data => datafile.record(data[ref.step]));

  if (hit === undefined) return 'no_commands';

  const lines = Object.entries(hit.table).map(([cmd, value]) => {
    const row = datafile.record(value);

    if (typeof value === 'string') return `${cmd}: ${value}`;
    if (row !== undefined) return line(cmd, row, hit, facts, warn);

    warn(`${hit.file}: ${cmd} must be a string or a command table`);

    return `${cmd}: ${JSON.stringify(value)}`;
  });

  return lines.join('\n') || 'no_commands';
};

const probes = ({ probes: ref }: ProbesForm, dirs: string[]): string => {
  const warn = tagged('probes');
  const hit = trawl(ref, 'probes', dirs, warn, data => data);

  if (hit === undefined) return 'no_probes';

  const lines = Object.entries(hit.table).map(([probe, request]) => {
    if (typeof request !== 'string') warn(`${hit.file}: ${probe} must be a string`);

    return `${probe}: ${typeof request === 'string' ? request : JSON.stringify(request)}`;
  });

  return lines.join('\n') || 'no_probes';
};

const distance = (a: string, b: string): number => {
  const row: number[] = Array.from({ length: a.length + 1 }, (_, i) => i);

  for (let j = 1; j <= b.length; j++) {
    let prev = row[0];

    row[0] = j;

    for (let i = 1; i <= a.length; i++) {
      const tmp = row[i];

      row[i] = Math.min(row[i] + 1, row[i - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }

  return row[a.length];
};

const score = (requested: string[], candidate: string[]): number =>
  requested.reduce((sum, r) => sum + Math.min(...candidate.map(c => distance(r, c))), 0) +
  Math.abs(requested.length - candidate.length);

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

const missing = (err: unknown): boolean => err instanceof Error && err.message.includes('template not found');

const run =
  (space: Resolver): ToolCallback<typeof LEAP_SCHEMA> =>
  async (input, ctx) => {
    const { env, dirs, facts } = await space(ctx);

    if ('cmds' in input) return { content: [{ type: 'text', text: cmds(input, dirs, facts) }] };

    if ('probes' in input) return { content: [{ type: 'text', text: probes(input, dirs) }] };

    const candidates = 'at' in input ? [input.at] : seek(input);
    const params = 'params' in input ? input.params : undefined;
    const all = entries.scan(dirs);
    const index = new Map(all.map(entry => [entry.at.join('/'), entry]));

    for (const at of candidates) {
      const hit = index.get(at.join('/'));

      if (hit === undefined) continue;

      try {
        const text = env.render(hit.file, { ...facts, ...params });

        return { content: [{ type: 'text', text: markdown.meta(text).body }] };
      } catch (err) {
        if (!missing(err)) throw err;

        tagged('leap')(`template not found: ${hit.file}`);
      }
    }

    const preferred = candidates[0];
    const miss = JSON.stringify(entries.call(preferred));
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

export const leap = { run };
