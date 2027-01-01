import { SLUGS, lookup } from '#lib/content';
import type { PostMeta } from '#lib/types';

import type { PageLoad } from './$types';

const descend = (current: PostMeta, next: PostMeta): number =>
  new Date(next.date).getTime() - new Date(current.date).getTime();

// Posts are the registry pages under content/blog/ — the directory is the
// membership rule, so the blog keeps no registry of its own.
export const load: PageLoad = async () => {
  const posts = SLUGS.filter(slug => slug.startsWith('blog/'))
    .map(slug => ({ ...lookup<PostMeta>(slug), slug: slug.slice('blog/'.length) }))
    .sort(descend);

  return {
    posts,
    title: 'Blog | Quantm',
    description: 'The latest posts from the Quantm blog.',
  };
};
