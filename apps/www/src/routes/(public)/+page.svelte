<script module lang="ts">
  import type { PageProps } from './$types';
  import { Feature } from './feature';
  import Hero from './hero.svelte';
  import './landing.css';
</script>

<script lang="ts">
  let { data }: PageProps = $props();
</script>

<Hero {...data.hero} />

{#each data.features as feature, i (feature.name)}
  <Feature dark={i % 2 === 0} data={feature} />
{/each}
