import { SLUGS, lookup } from '#lib/content';

import type { RequestHandler } from './$types';

interface Entry {
  loc: string;
  lastmod?: string;
}

interface Dated {
  date?: unknown;
}

// Hardcodes production origin so prerendering never emits SvelteKit's synthetic prerender host.
const ORIGIN = 'https://quantm.io';

/** Prerenders `/sitemap.xml` at build time since every indexed route comes from static `SLUGS`. */
export const prerender = true;

const escape = (raw: string): string =>
  raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const stamp = (raw: unknown): string | undefined => {
  if (typeof raw !== 'string') return undefined;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString().slice(0, 10);
};

const render = (entry: Entry): string => {
  const mod = entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : '';
  return `<url><loc>${escape(entry.loc)}</loc>${mod}</url>`;
};

/**
 * Generates `/sitemap.xml` from explicit index routes (`/`, `/blog`) plus every
 * `(content)` entry in {@link SLUGS}, excluding `/consult` and `/api/*`.
 */
export const GET: RequestHandler = () => {
  const pages: Entry[] = [{ loc: `${ORIGIN}/` }, { loc: `${ORIGIN}/blog` }];

  for (const slug of SLUGS) {
    const page = lookup(slug) as Dated;
    pages.push({
      loc: `${ORIGIN}/${slug}`,
      lastmod: stamp(page.date),
    });
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(render).join('\n')}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml',
    },
  });
};
