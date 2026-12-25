import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { markdown, type Section } from '~/core';

import type { Dossier, Document } from './idx';
import { idx } from './idx';

type Page = Dossier | Document;

const nested = (entry: Page): entry is Dossier => 'documents' in entry;

const all = (entry: Page): Section[] => (nested(entry) ? entry.documents.flatMap(d => d.sections) : entry.sections);

const head = (entry: Page): string =>
  [`${entry.id}  [${nested(entry) ? 'Record' : 'Document'}]`, `${entry.title} — ${entry.desc}`].join('\n');

const outline = (entry: Page): string =>
  nested(entry)
    ? [
        head(entry),
        ['Documents', ...entry.documents.map(d => `  ${d.id}`)].join('\n'),
        ...entry.documents.map(d => `${d.id}\n${markdown.list(d.sections)}`),
      ].join('\n\n')
    : [head(entry), markdown.list(all(entry))].join('\n\n');

const whole = (entry: Page): string =>
  nested(entry)
    ? [head(entry), ...entry.documents.map(d => `${d.id}\n${d.body.trim()}`)].join('\n\n')
    : [head(entry), entry.body.trim()].join('\n\n');

export const SHOW_SCHEMA = z
  .object({
    page: z.string().trim().min(1).describe('Record or document ID.'),
    section: z.string().trim().min(1).optional().describe('Exact heading to fetch.'),
    full: z.boolean().optional().describe('Whole body.'),
  })
  .refine(v => !(v.section !== undefined && v.full === true), {
    error: 'Pass section or full, not both.',
  });

const run: ToolCallback<typeof SHOW_SCHEMA> = ({ page, section, full }) => {
  const index = idx.load();
  const found = idx.resolve(index, page);

  if (found === undefined) return { content: [{ type: 'text', text: `not_found: ${page}` }], isError: true };

  if (section !== undefined) {
    const hit = all(found).find(s => s.name.toLowerCase() === section.toLowerCase());

    if (hit === undefined) {
      return { content: [{ type: 'text', text: markdown.miss(page, section, all(found)) }], isError: true };
    }

    return { content: [{ type: 'text', text: hit.text }] };
  }

  return { content: [{ type: 'text', text: full === true ? whole(found) : outline(found) }] };
};

export const show = { run };
