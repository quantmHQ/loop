<script lang="ts">
  // Prose rules load before prismjs.css so prism's classed selectors win the
  // equal-specificity cascade over the prose code defaults below.
  import './style.css';
  import './prismjs.css';
  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();
</script>

{@render children()}
