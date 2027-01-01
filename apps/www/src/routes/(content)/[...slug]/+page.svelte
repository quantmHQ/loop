<script module lang="ts">
  import { mount, onMount, unmount } from 'svelte';

  import Block from '#lib/components/block.svelte';

  import type { PageProps } from './$types';
</script>

<script lang="ts">
  // One route renders every page under src/content/. Frontmatter `kind`
  // picks the grammar from content.css: `guide` takes the reading column
  // (.guide), everything else is a post (.post), and `record` retunes a post's
  // headings and styles its tables (.post.record). A blog post carries no `kind`.
  let { data }: PageProps = $props();
  let root = $state<HTMLElement>();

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
{:else}
  <div class={['post', data.kind === 'record' && 'record']}>
    <article>
      <div class="content">
        <data.content />
      </div>
    </article>
  </div>
{/if}
