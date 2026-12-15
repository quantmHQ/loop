import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type { Document, Index, Record } from './idx.js';
import { idx } from './idx.js';

const record = (entry: Record | Document): entry is Record => (entry as Record).documents !== undefined;

const sections = (entry: Document | Record): string => {
  const list = record(entry) ? entry.documents.flatMap(d => d.sections) : entry.sections;
  const lines = list.map(s => `  ${s.name} (${s.text.split(/\r?\n/).length} lines)`);

  return ['Sections', ...(lines.length === 0 ? ['  (none)'] : lines)].join('\n');
};

const head = (entry: Record | Document): string =>
  [`${entry.id}  [${record(entry) ? 'Record' : 'Document'}]`, `${entry.title} — ${entry.desc}`].join('\n');

/** A record lists its documents; a document lists its headings. */
const outline = (entry: Record | Document): string =>
  record(entry)
    ? [
        head(entry),
        ['Documents', ...entry.documents.map(d => `  ${d.id}`)].join('\n'),
        ...entry.documents.map(d => `${d.id}\n${sections(d)}`),
      ].join('\n\n')
    : [head(entry), sections(entry)].join('\n\n');

const whole = (w: Index, entry: Record | Document): string =>
  record(entry)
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

/**
 * Serves one record page at three depths — outline by default, one `section`, or the `full` body.
 *
 * A record outline lists its documents; each document's outline is still addressable by id.
 */
export const show: ToolCallback<typeof SHOW_SCHEMA> = ({ page, section, full }) => {
  const w = idx.load();
  const found = idx.resolve(w, page);

  if (found === undefined) return { content: [{ type: 'text', text: `not_found: ${page}` }], isError: true };

  if (section !== undefined) {
    const list = record(found) ? found.documents.flatMap(d => d.sections) : found.sections;
    const hit = list.find(s => s.name.toLowerCase() === section.toLowerCase());

    if (hit === undefined)
      return {
        content: [
          {
            type: 'text',
            text: `not_found: ${page}#${section} — sections: ${
              list.length === 0 ? '(none)' : list.map(s => s.name).join(', ')
            }`,
          },
        ],
        isError: true,
      };

    return { content: [{ type: 'text', text: hit.text }] };
  }

  return { content: [{ type: 'text', text: full === true ? whole(w, found) : outline(found) }] };
};
