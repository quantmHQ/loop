<script lang="ts">
  import { page } from '$app/state';
  import '@quantm.io/ui/styles';

  import '../app.css';
  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();
</script>

<svelte:head>
  <title>{page.data.title}</title>
  <meta name="description" content={page.data.description} />
</svelte:head>

{@render children()}
