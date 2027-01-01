<script lang="ts">
  /**
   * Injects the Google reCAPTCHA Enterprise script into <svelte:head> once on
   * client mount so prerendered HTML stays free of third-party scripts.
   *
   * Props: `key` is the public site key used for both script render and token execution.
   * Non-goals: renders no badge or form UI and does not gate on analytics consent;
   * token execution lives in `#lib/fns/recaptcha`.
   */
  import { onMount } from 'svelte';

  interface Props {
    key: string;
  }

  let { key }: Props = $props();

  // Defer <script> injection to client mount so SSR/prerender emits no external tag;
  // once onload sets loaded = true, the {#if} unmounts the DOM tag while window.grecaptcha stays live.
  let loaded = $state(false);
  let mounted = $state(false);

  const onload = () => {
    loaded = true;
  };

  onMount(() => {
    mounted = true;

    return () => {
      mounted = false;
    };
  });
</script>

<svelte:head>
  {#if !loaded && mounted}
    <script async src={`https://www.google.com/recaptcha/enterprise.js?render=${key}`} {onload}></script>
  {/if}
</svelte:head>
