import { error } from '@sveltejs/kit';

import { one } from '#lib/content';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
  try {
    const post = await one(params.slug);

    return {
      ...post,
      title: `${post.meta.title} | Quantm`,
      description: `${post.meta.title} — ${post.meta.category} post on the Quantm blog.`,
    };
  } catch {
    throw error(404, `Could not find ${params.slug}`);
  }
};
