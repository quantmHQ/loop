<script module lang="ts">
  import FeatureList from './feature-list.svelte';
  import type { FeatureData } from './types';

  interface Props {
    dark?: boolean;
    data: FeatureData;
  }
</script>

<script lang="ts">
  let { dark = false, data }: Props = $props();
</script>

<section id={data.id} class={['feature', { dark }]}>
  <div class="feature-content">
    <FeatureList {data} />
  </div>
  <div class="feature-image">
    <data.image />
  </div>
</section>
