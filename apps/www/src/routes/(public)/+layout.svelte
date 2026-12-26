<script lang="ts">
  import '@quantm.io/ui/styles';
  import '../../app.css';
  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();
</script>

{@render children()}
