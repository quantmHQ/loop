<script lang="ts">
  import { page } from '$app/state';

  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();
</script>

<svelte:head>
  <!-- Single writer: every route returns title and description from its load; this is the only place they reach the document. -->
  <title>{page.data.title}</title>
  <meta name="description" content={page.data.description} />
</svelte:head>

{@render children()}
