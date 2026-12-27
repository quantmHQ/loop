<script module lang="ts">
  import IconCalendar from 'lucide-svelte/icons/calendar';
  import IconChevronUp from 'lucide-svelte/icons/chevron-up';
  import IconPhoneOutgoing from 'lucide-svelte/icons/phone-outgoing';
  import IconAuthor from 'lucide-svelte/icons/user-pen';
  import { onMount } from 'svelte';

  import { format } from '#lib/fns';
  import type { PostHeading } from '#lib/types';

  import Pill from '../pill.svelte';
  import type { PageProps } from './$types';
</script>

<script lang="ts">
  let { data }: PageProps = $props();

  let headings: PostHeading[] = $state([]);
  let article: HTMLElement | undefined = $state();
  let content: HTMLDivElement | undefined = $state();

  const top = () => {
    article?.scrollIntoView({ behavior: 'smooth' });
  };

  // mdsvex gives headings their ids at build but exposes no heading list, so
  // the TOC is scraped from the rendered DOM after mount.
  onMount(() => {
    const elms = content?.querySelectorAll('h1, h2, h3, h4, h5, h6') ?? [];

    headings = Array.from(elms).map((heading: Element) => {
      const h = heading as HTMLElement;
      return {
        text: h.textContent ?? '',
        id: h.id || h.textContent?.toLowerCase().replace(/\s+/g, '-'),
      };
    });
  });
</script>

<div class="post">
  <article bind:this={article}>
    <header>
      <div class="eyebrow">
        <Pill title={data.meta.category} href="/blog" />
      </div>
      <h1>
        {data.meta.title}
      </h1>
      <div class="meta">
        <div class="meta-date">
          <IconCalendar size={12} aria-hidden="true" />
          <time datetime={data.meta.date}>{format(data.meta.date)}</time>
        </div>
        <div class="meta-author">
          <IconAuthor size={12} aria-hidden="true" />
          {data.meta.author}
        </div>
      </div>
    </header>
    <div class="content" bind:this={content}>
      <data.content />
    </div>
  </article>
  <aside>
    <div class="header">
      <h2 class="toc-title">Table of Contents</h2>
      <button class="scroll-to-top" onclick={top} aria-label="Scroll back to top">
        <IconChevronUp size={16} strokeWidth={4} aria-hidden="true" />
      </button>
    </div>
    <div class="toc">
      {#each headings as heading (heading.id)}
        <a href={`#${heading.id}`}>
          {heading.text}
        </a>
      {/each}
    </div>
    <div class="actions">
      <a href="#" class="action">
        <span>Talk to An Expert</span>
        <IconPhoneOutgoing size={24} strokeWidth={2} aria-hidden="true" />
      </a>
    </div>
  </aside>
</div>
