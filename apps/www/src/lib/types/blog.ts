import type { Component } from 'svelte';

export type Categories = 'sveltekit' | 'svelte' | 'golang';

export interface PostMeta {
  title: string;
  slug: string;
  excerpt: string;
  date: string;
  category: Categories;
  author: string;
  published: boolean;
}

export interface Post {
  /** The markdown body, compiled by mdsvex into a component. */
  content: Component;
  /** The slug is the filename; the content loader assigns it, frontmatter never carries it. */
  meta: Omit<PostMeta, 'slug'>;
}

export interface PostHeading {
  text?: string;
  id?: string;
}
