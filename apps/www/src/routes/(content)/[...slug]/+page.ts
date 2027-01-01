import { error } from '@sveltejs/kit';

import { SLUGS, lookup } from '#lib/content';

import type { PageLoad } from './$types';

// Prerender entries come from the registry, not a list in vite.config.ts: one
// source of pages, so adding a page is still one file.
export const entries = () => SLUGS.map((slug) => ({ slug }));

export const load: PageLoad = ({ params }) => {
  try {
    const page = lookup(params.slug);

    return {
      content: page.content,
      kind: page.kind,
      title: `${page.title} | Quantm`,
      description: page.description,
    };
  } catch {
    throw error(404, `Could not find ${params.slug}`);
  }
};
