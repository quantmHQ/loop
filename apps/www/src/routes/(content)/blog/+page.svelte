<script module lang="ts">
  import { Icon } from '@quantm.io/ui';

  import Pill from '#lib/components/pill.svelte';
  import { format } from '#lib/fns';

  import type { PageProps } from './$types';
</script>

<script lang="ts">
  let { data }: PageProps = $props();
</script>

<div class="blog">
  <section>
    <h1 class="q-title">Blog</h1>
    {#each data.posts as post (post.slug)}
      <article>
        <header>
          <div class="eyebrow">
            <Pill title={post.category} />
          </div>
          <h2>
            <a href={`/blog/${post.slug}`}>{post.title}</a>
          </h2>
          <div class="meta">
            <div class="meta-date">
              <Icon name="calendar" size={12} />
              <time datetime={post.date}>{format(post.date)}</time>
            </div>
            <div class="meta-author">
              <Icon name="userpen" size={12} />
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
