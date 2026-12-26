<script lang="ts">
  import './prismjs.css';
  import './style.css';
  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();
</script>

{@render children()}
