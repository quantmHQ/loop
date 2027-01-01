<script module lang="ts">
  import { Button, Icon, gtag } from '@quantm.io/ui';
  import { mount, onMount, unmount } from 'svelte';

  import Block from '#lib/components/block.svelte';
  import Pill from '#lib/components/pill.svelte';
  import { format } from '#lib/fns';

  import type { PageProps } from './$types';

  const RECORD_FACTS = [
    { label: 'Window', value: '07:10 to 10:12' },
    { label: 'Wall time', value: '3h 20m' },
    { label: 'Agents', value: '24 (51 dispatches)' },
    { label: 'Blocking', value: '34 to 0' },
    { label: 'Human stops', value: '0 in execution' },
  ];
</script>

<script lang="ts">
  // One route renders every page under src/content/. Frontmatter `kind`
  // picks the grammar from content.css: `guide` takes the reading column
  // (.guide), everything else is a post (.post), and `record` retunes a post's
  // headings and styles its tables (.post.record). A blog post carries no `kind`.
  let { data }: PageProps = $props();
  let root = $state<HTMLElement>();
  let article = $state<HTMLElement>();

  const top = () => {
    article?.scrollIntoView({ behavior: 'smooth' });
  };

  const consult = () => {
    gtag('event', 'banner_click', {
      event_label: 'blog_consult',
      value: 1,
    });
  };

  const isblog = $derived(data.slug.startsWith('blog/'));
  const isrecord = $derived(data.slug === 'all-you-need-is-a-design-document');

  // Swaps the guide's <pre> for copy rows after mount; prerendered HTML keeps
  // the <pre> and the sheet gives both the same row metrics so nothing reflows.
  // Guide only — a multi-line block must not enter the single-line input.
  onMount(() => {
    if (data.kind !== 'guide' || !root) return;
    const container = root;

    const views = [...container.querySelectorAll('pre')].map(pre => {
      const cmd = pre.querySelector('code')?.textContent ?? '';
      const view = mount(Block, { target: container, anchor: pre, props: { cmd } });
      pre.remove();
      return view;
    });

    return () => {
      for (const view of views) unmount(view);
    };
  });
</script>

{#if data.kind === 'guide'}
  <article class="guide q-measure" bind:this={root}>
    <data.content />
  </article>
{:else if isrecord}
  <div class="post record shell">
    <article bind:this={article}>
      <div class="content">
        <data.content />
      </div>
    </article>

    <aside class="aside" aria-label="Run summary and table of contents">
      <dl class="facts">
        {#each RECORD_FACTS as item (item.label)}
          <div class="facts-row">
            <dt>{item.label}</dt>
            <dd class="q-mono">{item.value}</dd>
          </div>
        {/each}
      </dl>

      {#if data.headings.length}
        <nav class="toc" aria-label="Table of Contents">
          <div class="toc-head">
            <p>Table of Contents</p>
            <Button icon="chevronup" size="lg" kind="secondary" onclick={top} aria-label="Scroll back to top" />
          </div>
          <ul>
            {#each data.headings as heading (heading.id)}
              <li class={{ sub: heading.depth === 3 }}>
                <a href={`#${heading.id}`}>{heading.text}</a>
              </li>
            {/each}
          </ul>
        </nav>
      {/if}
    </aside>
  </div>
{:else if isblog}
  <div class="post shell">
    <article bind:this={article}>
      <div class="content">
        <data.content />
      </div>
    </article>

    <aside class="aside card" aria-label="Article table of contents">
      {#if data.category || data.date || data.author}
        <div class="post-meta">
          {#if data.category}
            <Pill title={data.category} />
          {/if}
          {#if data.date}
            <span class="post-meta-item q-mono">
              <Icon name="calendar" size={12} />
              <time datetime={data.date}>{format(data.date)}</time>
            </span>
          {/if}
          {#if data.author}
            <span class="post-meta-item">
              <Icon name="userpen" size={12} />
              {data.author}
            </span>
          {/if}
        </div>
      {/if}

      {#if data.headings.length}
        <nav class="toc" aria-label="Table of Contents">
          <div class="toc-head">
            <p>Table of Contents</p>
            <Button icon="chevronup" size="lg" kind="secondary" onclick={top} aria-label="Scroll back to top" />
          </div>
          <ul>
            {#each data.headings as heading (heading.id)}
              <li class={{ sub: heading.depth === 3 }}>
                <a href={`#${heading.id}`}>{heading.text}</a>
              </li>
            {/each}
          </ul>
        </nav>
      {/if}

      <div class="aside-cta">
        <Button kind="primary" size="lg" href="/consult" rel="external" onclick={consult}>
          Scale Across Repos &amp; Harnesses
        </Button>
      </div>
    </aside>
  </div>
{:else}
  <div class={['post', data.kind === 'record' && 'record']}>
    <article>
      <div class="content">
        <data.content />
      </div>
    </article>
  </div>
{/if}
