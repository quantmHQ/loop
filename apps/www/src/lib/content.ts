import type { Post, PostMeta } from '#lib/types';

interface Entry {
  default: Post['content'];
  metadata: Omit<PostMeta, 'slug'>;
}

// Posts compile at build: mdsvex turns each content/*.md into a Svelte
// component and the eager glob inlines them all. Listing and reading a post
// never touch the filesystem at runtime — the site has no server.
const entries = import.meta.glob<Entry>('../content/*.md', { eager: true });

/**
 * Fetches all markdown files from the content directory and returns them as an array of blog posts.
 * The posts are sorted by date in descending order.
 *
 * @returns Array of blog posts with metadata and slug.
 */
export const meta = async (): Promise<PostMeta[]> => {
  const posts = Object.entries(entries)
    // add slug to post metadata
    .map(([path, file]) => {
      const slug = path.split('/').at(-1)?.replace('.md', '');

      return slug ? { ...file.metadata, slug } : undefined;
    })
    // no undefined posts
    .filter((post): post is PostMeta => !!post)
    // sort by date
    .sort(descend);

  return posts;
};

/**
 * Fetches a markdown file by slug and returns its content and metadata.
 * Error handling is managed in the `load` function.
 *
 * @param {string} slug - The post's slug.
 * @returns  The post content and metadata.
 */
export const one = async (slug: string): Promise<Post> => {
  const entry = entries[`../content/${slug}.md`];

  if (!entry) {
    throw new Error(`Post ${slug} is not found`);
  }

  if (!entry.metadata.published) {
    throw new Error(`Post ${slug} is not published`);
  }

  return {
    content: entry.default,
    meta: entry.metadata,
  };
};

/**
 * Compares posts by date in descending order.
 *
 * @param {PostMeta} current - The current post.
 * @param {PostMeta} next - The next post.
 * @returns {number} Negative if next is newer, positive if current is newer, zero if same date.
 */
const descend = (current: PostMeta, next: PostMeta): number =>
  new Date(next.date).getTime() - new Date(current.date).getTime();
