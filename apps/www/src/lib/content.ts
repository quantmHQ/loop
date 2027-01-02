import type { Component } from 'svelte';

import type { Heading } from '#lib/toc';

// `kind` selects the page's grammar; the catch-all route and content.css name
// its values.
interface Meta {
  title: string;
  description: string;
  kind?: string;
  published?: boolean;
  date?: string;
  author?: string;
  category?: string;
  image?: string;
}

interface Toc {
  headings?: Heading[];
}

interface PluginData {
  toc?: Toc;
}

interface Entry {
  default: Component;
  metadata: Meta;
  plugin_data?: PluginData;
}

export interface Page {
  slug: string;
  content: Component;
  headings: Heading[];
}

// Pages compile at build: mdsvex turns each content/**/*.svx into a Svelte
// component and the eager glob inlines them all. Listing and reading a page
// never touch the filesystem at runtime — the site has no server.
const entries = import.meta.glob<Entry>('../content/**/*.svx', { eager: true });

// The slug is also the URL: content/blog/x.svx serves at /blog/x.
const strip = (path: string) => path.slice('../content/'.length, -'.svx'.length);

// Absent means live. A draft (`published: false`) is more than unlisted:
// lookup refuses it too, so no URL reaches it.
const live = (entry: Entry) => entry.metadata.published !== false;

export const SLUGS = Object.entries(entries)
  .filter(([, entry]) => live(entry))
  .map(([path]) => strip(path));

/**
 * Reads one live page. `T` is the caller's claim about frontmatter beyond
 * `Meta`: the spread returns every key, but nothing validates the file against
 * the claim.
 * @throws For an unknown or unpublished slug; the catch-all route maps it to 404.
 */
export const lookup = (slug: string): Page & Meta => {
  const entry = entries[`../content/${slug}.svx`] as Entry | undefined;

  if (!entry || !live(entry)) {
    throw new Error(`Page ${slug} is not found`);
  }

  return {
    slug,
    content: entry.default,
    headings: entry.plugin_data?.toc?.headings ?? [],
    ...entry.metadata,
  };
};
