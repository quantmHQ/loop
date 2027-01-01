<script lang="ts">
  // The one document grammar: every page rendered from src/content/ shares
  // this layout and this sheet, so a page brings no stylesheet of its own.
  // Chrome stays in the root layout; the group marks the only boundary — the
  // landing page is not content.
  import './content.css';
  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();
</script>

{@render children()}
