<script lang="ts">
  import type { LayoutProps } from './$types';
  import '../blog/[slug]/style.css';
  import './style.css';

  let { children }: LayoutProps = $props();
</script>

<div class="post record">
  <article>
    <div class="content">
      {@render children()}
    </div>
  </article>
</div>
