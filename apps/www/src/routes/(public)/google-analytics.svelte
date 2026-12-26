<script module lang="ts">
  import { onMount } from 'svelte';

  import { gtag } from '../../lib/fns/gtag';

  interface Props {
    id: string;
  }
</script>

<script lang="ts">
  // Boots gtag.js for an already-consented visitor; the consent decision
  // belongs to the layout. Ordering:
  // - On mount, `consent default` (all denied) enters the dataLayer before
  //   gtag.js executes, so the script drains a default-denied signal first.
  // - The script tag renders client-side only (`mounted`): it must never appear
  //   in prerendered or served HTML.
  // - onload grants analytics_storage only; ad_* stay denied, and `config`
  //   follows the consent update per GA's boot contract.
  // - Once loaded the tag unmounts: the script already executed, and removal
  //   keeps a remount from injecting a second copy.
  let { id }: Props = $props();

  let loaded = $state(false);
  let mounted = $state(false);

  const onload = () => {
    loaded = true;
    window.dataLayer = window.dataLayer || [];

    gtag('js', new Date());
    gtag('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    gtag('config', id);
  };

  onMount(() => {
    mounted = true;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    return () => (mounted = false);
  });
</script>

<svelte:head>
  {#if !loaded && mounted}
    <script async src={`https://www.googletagmanager.com/gtag/js?id=${id}`} {onload}>
    </script>
  {/if}
</svelte:head>
