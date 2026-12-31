<script module lang="ts">
  import { Feature } from '#lib/components/feature';
  import Hero from '#lib/components/hero.svelte';
  import Stats from '#lib/components/stats.svelte';

  import type { PageProps } from './$types';
  import './landing.css';
</script>

<script lang="ts">
  let { data }: PageProps = $props();
</script>

<Hero {...data.hero} />

<Stats items={data.stats} />

{#each data.features as feature, i (feature.name)}
  <Feature dark={i % 2 === 0} data={feature} />
{/each}
