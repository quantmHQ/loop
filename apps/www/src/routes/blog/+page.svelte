<script module lang="ts">
  import IconCalendar from 'lucide-svelte/icons/calendar';
  import IconAuthor from 'lucide-svelte/icons/user-pen';

  import { format } from '#lib/fns';

  import type { PageProps } from './$types';
  import './blog.css';
  import Pill from './pill.svelte';
</script>

<script lang="ts">
  let { data }: PageProps = $props();
</script>

<div class="blog">
  <section>
    <h1 class="sr-only">Blog</h1>
    {#each data.posts as post (post.slug)}
      <article>
        <header>
          <div class="eyebrow">
            <Pill title={post.category} />
          </div>
          <h2>
            <a href={`/blog/${post.slug}`}>{post.title} </a>
          </h2>
          <div class="meta">
            <div class="meta-date">
              <IconCalendar size={12} aria-hidden="true" />
              <time datetime={post.date}>{format(post.date)}</time>
            </div>
            <div class="meta-author">
              <IconAuthor size={12} aria-hidden="true" />
              {post.author}
            </div>
          </div>
        </header>
        <div class="excerpt">
          <p>{post.excerpt}</p>
        </div>
      </article>
    {/each}
  </section>
</div>
