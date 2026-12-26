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
  content: Component;
  meta: Omit<PostMeta, 'slug'>;
}

export interface PostHeading {
  text?: string;
  id?: string;
}
