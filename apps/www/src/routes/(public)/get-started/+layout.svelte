<script lang="ts">
  // Turns every code block the markdown renders into a copyable command row.
  // `+page.md` is the proposal copy verbatim and cannot carry a component, so the
  // swap runs client-side after mount. The prerendered HTML keeps the plain `<pre>`
  // until then; get-started.css gives `.guide > pre` and `.cmd` the same row metrics
  // so the swap does not reflow. Block language is not read: a multi-line block
  // would be forced into the single-line input.
  import { mount, onMount, unmount } from 'svelte';

  import type { LayoutProps } from './$types';
  import Block from './block.svelte';
  import './get-started.css';

  let { children }: LayoutProps = $props();
  let guide: HTMLElement;

  onMount(() => {
    const views = [...guide.querySelectorAll('pre')].map((pre) => {
      const cmd = pre.querySelector('code')?.textContent ?? '';
      const view = mount(Block, { target: guide, anchor: pre, props: { cmd } });
      pre.remove();
      return view;
    });

    return () => {
      for (const view of views) unmount(view);
    };
  });
</script>

<article class="guide q-measure" bind:this={guide}>
  {@render children()}
</article>
