export type Categories = 'sveltekit' | 'svelte' | 'golang';

/**
 * The frontmatter content/blog/*.svx carries beyond `Meta`; the blog index
 * widens `lookup` to it. Nothing validates a post against this shape.
 */
export interface PostMeta {
  title: string;
  slug: string;
  description: string;
  excerpt: string;
  date: string;
  category: Categories;
  author: string;
  published: boolean;
}
