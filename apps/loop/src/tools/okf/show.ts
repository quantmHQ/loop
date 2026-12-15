import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type { Index, Page } from './idx.js';
import { idx } from './idx.js';

const label = (page: Page): string => (page.kind === '' ? 'Page' : page.kind);

const head = (page: Page): string => {
  const lines = [`${page.id}  [${label(page)}]`, `${page.title} — ${page.desc}`];

  if (page.donts !== '') lines.push(`Not about: ${page.donts}`);

  return lines.join('\n');
};

const sections = (page: Page): string => {
  const lines = page.sections.map(s => `  ${s.name} (${s.text.split(/\r?\n/).length} lines)`);

  return ['Sections', ...(lines.length === 0 ? ['  (none)'] : lines)].join('\n');
};

const around = (w: Index, page: Page): string => {
  const to = page.to.map(id => `  ${id}`);
  const from = w.pages.filter(p => p.to.includes(page.id)).map(p => `  ${p.id}`);

  return [[`Linked to (${to.length})`, ...to].join('\n'), [`Linked from (${from.length})`, ...from].join('\n')].join(
    '\n\n',
  );
};

const cites = (page: Page): string => [`ADRs (${page.adrs.length})`, ...page.adrs.map(adr => `  ${adr}`)].join('\n');

const counts = (page: Page): string => `References (${page.refs.length})`;

const outline = (w: Index, page: Page): string =>
  [head(page), sections(page), around(w, page), cites(page), counts(page)].join('\n\n');

const whole = (w: Index, page: Page): string =>
  [head(page), page.body.trim(), around(w, page), cites(page), counts(page)].join('\n\n');

export const SHOW_SCHEMA = z
  .object({
    page: z.string().trim().min(1).describe('Page ID.'),
    section: z.string().trim().min(1).optional().describe('Exact heading to fetch.'),
    full: z.boolean().optional().describe('Whole page body.'),
  })
  .refine(v => !(v.section !== undefined && v.full === true), {
    error: 'Pass section or full, not both.',
  });

/**
 * Serves one page at three depths — outline by default, one `section`, or the `full` body.
 *
 * The ladder mirrors the reader protocol: outline first, the one heading needed
 * next, the whole record only when the outline cannot answer.
 */
export const show: ToolCallback<typeof SHOW_SCHEMA> = ({ page, section, full }) => {
  const w = idx.load();
  const found = idx.resolve(w, page);

  if (found === undefined) return { content: [{ type: 'text', text: `not_found: ${page}` }], isError: true };

  if (section !== undefined) {
    const hit = found.sections.find(s => s.name.toLowerCase() === section.toLowerCase());

    if (hit === undefined)
      return {
        content: [
          {
            type: 'text',
            text: `not_found: ${page}#${section} — sections: ${
              found.sections.length === 0 ? '(none)' : found.sections.map(s => s.name).join(', ')
            }`,
          },
        ],
        isError: true,
      };

    return { content: [{ type: 'text', text: hit.text }] };
  }

  return { content: [{ type: 'text', text: full === true ? whole(w, found) : outline(w, found) }] };
};
