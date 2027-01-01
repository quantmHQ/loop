<script lang="ts">
  import '@quantm.io/ui/styles';
  import '../app.css';
  // Consent gate for Google Analytics. The contract: GA loads only after the
  // visitor accepts, and an unset PUBLIC_GA_ID makes every analytics path a
  // no-op — the outer {#if} drops the banner with the script, not just the
  // script.
  // consent.init() reads localStorage, which is client-only; during SSR the
  // decision is undefined, so the served HTML carries the banner but never the
  // GA script.
  import { ConsentBanner, GoogleAnalytics, consent, theme } from '@quantm.io/ui';
  import { onMount } from 'svelte';

  import Footer from '#lib/components/footer.svelte';
  import Header from '#lib/components/header.svelte';
  import { PUBLIC_GA_ID } from '$app/env/public';
  import { page } from '$app/state';

  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();

  onMount(() => {
    consent.init();
    theme.init();
  });
</script>

<svelte:head>
  <!-- Single writer: every route returns title and description from its load; this is the only place they reach the document. -->
  <title>{page.data.title}</title>
  <meta name="description" content={page.data.description} />
</svelte:head>

<div class="layout">
  <a class="skip-link" href="#main">Skip to content</a>

  <Header />

  <main id="main">
    {@render children()}
  </main>

  <Footer />
</div>

{#if PUBLIC_GA_ID}
  {#if consent.decision === 'accepted'}
    <GoogleAnalytics id={PUBLIC_GA_ID} />
  {:else if consent.decision === undefined}
    <ConsentBanner />
  {/if}
{/if}

<style lang="postcss">
  .layout {
    height: 100%;
    max-inline-size: 1440px;
    display: grid;
    grid-template-rows: auto 1fr auto;
    margin-inline: auto;
    padding-inline: var(--q-size-8);
  }

  main {
    min-width: 0;
    padding-block: var(--q-size-8);
  }

  .skip-link {
    position: absolute;
    top: var(--q-size-2);
    left: var(--q-size-2);
    /* local literal — the sheet ships no z-scale; value carries over from the
       old --z-toast token */
    z-index: 500;
    padding: var(--q-size-2) var(--q-size-4);
    background-color: var(--q-surface-raised);
    color: var(--q-text);
    border-radius: var(--q-r-md);
    font-weight: 600;
    text-decoration: none;
    transform: translateY(-200%);

    &:focus-visible {
      transform: translateY(0);
    }
  }

  @media (max-width: 768px) {
    .layout {
      display: block;
      padding: var(--q-size-4);
      padding-top: 0;
      padding-bottom: calc(var(--q-size-4) + env(safe-area-inset-bottom));
    }
  }
</style>
