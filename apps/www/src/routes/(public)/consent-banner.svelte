<script module lang="ts">
  // The consent prompt. Rendered only while no decision is stored. Both buttons
  // write a terminal decision; "Decline" persists, so it suppresses GA and this
  // banner for good — it is not a dismiss.
  import { Button } from '@quantm.io/ui';

  import { consent } from '../../lib/stores/consent.svelte';
</script>

<!-- the banner carries its own theme scope: dark tokens are pinned here, independent of the page theme -->
<aside data-theme="dark">
  <p>This site uses Google Analytics to measure traffic.</p>
  <Button kind="primary" size="sm" onclick={() => consent.accept()}>Accept</Button>
  <Button kind="secondary" size="sm" onclick={() => consent.decline()}>Decline</Button>
</aside>

<style lang="postcss">
  aside {
    position: fixed;
    inset-inline: var(--q-space-md);
    bottom: var(--q-space-md);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--q-space-md);
    padding: var(--q-space-md);
    background: var(--q-ink);
    color: var(--q-text-on-dark-muted);
  }
</style>
