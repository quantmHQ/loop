import { type Page, SLUGS, lookup } from '#lib/content';
import type { PostMeta } from '#lib/types';

import type { PageLoad } from './$types';

const descend = (current: PostMeta, next: PostMeta): number =>
  new Date(next.date).getTime() - new Date(current.date).getTime();

// Posts are the registry pages under content/blog/ — the directory is the
// membership rule, so the blog keeps no registry of its own.
export const load: PageLoad = () => {
  const posts = SLUGS.filter(slug => slug.startsWith('blog/'))
    .map(slug => ({ ...(lookup(slug) as Page & PostMeta), slug: slug.slice('blog/'.length) }))
    .sort(descend);

  return {
    posts,
    title: 'Blog | Quantm',
    description: 'Engineering posts from Quantm on Go concurrency, agentic workflows, and context engineering.',
  };
};
