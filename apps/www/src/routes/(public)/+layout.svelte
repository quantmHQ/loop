<script lang="ts">
  import '@quantm.io/ui/styles';
  import '../../app.css';
  import { onMount } from 'svelte';

  import { PUBLIC_GA_ID } from '$app/env/public';

  // Consent gate for Google Analytics. The contract: GA loads only after the
  // visitor accepts, and an unset PUBLIC_GA_ID makes every analytics path a
  // no-op — the outer {#if} drops the banner with the script, not just the
  // script.
  // consent.init() reads localStorage, which is client-only; during SSR the
  // decision is undefined, so the served HTML carries the banner but never the
  // GA script.
  import { consent } from '../../lib/stores/consent.svelte';
  import type { LayoutProps } from './$types';
  import ConsentBanner from './consent-banner.svelte';
  import GoogleAnalytics from './google-analytics.svelte';

  let { children }: LayoutProps = $props();

  onMount(() => consent.init());
</script>

{@render children()}

{#if PUBLIC_GA_ID}
  {#if consent.decision === 'accepted'}
    <GoogleAnalytics id={PUBLIC_GA_ID} />
  {:else if consent.decision === undefined}
    <ConsentBanner />
  {/if}
{/if}
