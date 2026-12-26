<script module lang="ts">
  // The consent prompt. Rendered only while no decision is stored. Both buttons
  // write a terminal decision; "Decline" persists, so it suppresses GA and this
  // banner for good — it is not a dismiss.
  import { consent } from '../../lib/stores/consent.svelte';
</script>

<aside>
  <p>This site uses Google Analytics to measure traffic.</p>
  <button onclick={() => consent.accept()}>Accept</button>
  <button onclick={() => consent.decline()}>Decline</button>
</aside>

<style lang="postcss">
  aside {
    position: fixed;
    inset-inline: 1rem;
    bottom: 1rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem;
    padding: 1rem;
    background: #18181b;
    color: #fafafa;
  }
</style>
