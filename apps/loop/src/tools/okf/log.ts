import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { idx } from './idx.js';

export interface Entry {
  date: string;
  adr: string;
  slug: string;
  created: string[];
  updated: string[];
  contradictions: number;
}

const BLOCK = /^(\d{4}-\d{2}-\d{2})\] compile \| ADR-(\d+)/;

const field = (block: string, key: string): string => {
  const line = block.split(/\r?\n/).find((l) => l.startsWith(`- ${key}:`)) ?? '';

  return line.slice(key.length + 3).trim();
};

const clean = (value: string): string[] => {
  const raw = value.replace(/^\[/, '').replace(/\]$/, '').trim();

  if (raw === '' || raw === 'none') return [];

  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s !== '');
};

/** Parses the compiler's log entries — `## [date] compile | ADR-N` headers, `- key: value` bullets beneath. */
const parse = (text: string): Entry[] => {
  const out: Entry[] = [];

  for (const part of text.split(/^## \[/m).slice(1)) {
    const end = part.indexOf('\n');
    const match = BLOCK.exec(end < 0 ? part : part.slice(0, end));

    if (match === null) continue;

    const block = part.slice(end + 1);
    const processed = clean(field(block, 'processed'));

    out.push({
      date: match[1] ?? '',
      adr: match[2] ?? '',
      slug: processed[0] ?? '',
      created: clean(field(block, 'created')),
      updated: clean(field(block, 'updated')),
      contradictions: Number.parseInt(field(block, 'contradictions'), 10) || 0,
    });
  }

  return out;
};

const match = (entry: Entry, adr: string | undefined): boolean => {
  if (adr === undefined) return true;

  const n = adr.trim().replace(/^ADR-?/i, '');

  // The number must keep its zero padding — `00196` matches, `196` matches nothing.
  return entry.adr === n || entry.slug.startsWith(n);
};

const shape = (entry: Entry): string => {
  const lines = [`[${entry.date}] ADR-${entry.adr}  ${entry.slug}`];

  if (entry.created.length > 0)
    lines.push(`  created (${entry.created.length}): ${entry.created.join(', ')}`);

  if (entry.updated.length > 0)
    lines.push(`  updated (${entry.updated.length}): ${entry.updated.join(', ')}`);

  lines.push(`  contradictions: ${entry.contradictions}`);

  return lines.join('\n');
};

export const LOG_SCHEMA = z.object({
  since: z.string().trim().optional().describe('ISO date; entries dated on or after it.'),
  adr: z.string().trim().optional().describe('ADR number or folder.'),
  limit: z.number().int().min(1).max(100).optional().describe('Maximum entries, default 10.'),
});

/** Renders compile history newest-first — the log file's own order is the sort; `limit` slices from the top. */
export const log: ToolCallback<typeof LOG_SCHEMA> = ({ since, adr, limit }) => {
  const entries = parse(idx.load().log)
    .filter((entry) => match(entry, adr))
    .filter((entry) => since === undefined || entry.date >= since)
    .slice(0, limit ?? 10);

  return {
    content: [
      { type: 'text', text: entries.length === 0 ? 'no changes' : entries.map(shape).join('\n\n') },
    ],
  };
};
