import type { ToolCallback } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { markdown } from '~/core';

import type { Bundle, Page } from './idx';
import { idx } from './idx';

const head = (page: Page): string => {
  const lines = [`${page.id}  [${idx.label(page)}]`, `${page.title} — ${page.desc}`];

  if (page.donts !== '') lines.push(`Not about: ${page.donts}`);

  return lines.join('\n');
};

const around = (bundle: Bundle, page: Page): string => {
  const to = page.to.map(id => `  ${id}`);
  const from = bundle.pages.filter(p => p.to.includes(page.id)).map(p => `  ${p.id}`);

  return [[`Linked to (${to.length})`, ...to].join('\n'), [`Linked from (${from.length})`, ...from].join('\n')].join(
    '\n\n',
  );
};

const cites = (page: Page): string => [`ADRs (${page.adrs.length})`, ...page.adrs.map(adr => `  ${adr}`)].join('\n');

const counts = (page: Page): string => `References (${page.refs.length})`;

const outline = (bundle: Bundle, page: Page): string =>
  [head(page), markdown.list(page.sections), around(bundle, page), cites(page), counts(page)].join('\n\n');

const whole = (bundle: Bundle, page: Page): string =>
  [head(page), page.body.trim(), around(bundle, page), cites(page), counts(page)].join('\n\n');

export const SHOW_SCHEMA = z
  .object({
    page: z.string().trim().min(1).describe('Page ID.'),
    section: z.string().trim().min(1).optional().describe('Exact heading to fetch.'),
    full: z.boolean().optional().describe('Whole page body.'),
  })
  .refine(v => !(v.section !== undefined && v.full === true), {
    error: 'Pass section or full, not both.',
  });

const run: ToolCallback<typeof SHOW_SCHEMA> = ({ page, section, full }) => {
  const bundle = idx.load();
  const found = idx.resolve(bundle, page);

  if (found === undefined) return { content: [{ type: 'text', text: `not_found: ${page}` }], isError: true };

  if (section !== undefined) {
    const hit = found.sections.find(s => s.name.toLowerCase() === section.toLowerCase());

    if (hit === undefined) {
      return { content: [{ type: 'text', text: markdown.miss(page, section, found.sections) }], isError: true };
    }

    return { content: [{ type: 'text', text: hit.text }] };
  }

  return { content: [{ type: 'text', text: full === true ? whole(bundle, found) : outline(bundle, found) }] };
};

export const show = { run };
