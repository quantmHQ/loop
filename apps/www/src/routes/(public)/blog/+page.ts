import { meta } from '#lib/content';

import type { PageLoad } from './$types';

export const load: PageLoad = async () => {
  const posts = await meta();

  return {
    posts,
    title: 'Blog | Quantm',
    description: 'The latest posts from the Quantm blog.',
  };
};
