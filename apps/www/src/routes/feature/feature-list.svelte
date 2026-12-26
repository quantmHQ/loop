<script module lang="ts">
  import FeatureListIcon from './feature-list-icon.svelte';
  import type { FeatureData } from './types';

  interface Props {
    data: FeatureData;
  }
</script>

<script lang="ts">
  let { data }: Props = $props();
</script>

<div class="featurelist">
  <div class="featurelist-info">
    <div class="featurelist-info-icon">
      <data.icon width="64px" />
    </div>
    <div class="featurelist-info-data">
      <h2>{data.name}</h2>
      <p>{data.description}</p>
    </div>
  </div>
  <div class="featurelist-highlights">
    {#each data.highlights as highlight (highlight.title)}
      <div class="featurelist-highlight">
        <div class="featurelist-highlight-icon">
          <FeatureListIcon width="24px" />
        </div>
        <div class="featurelist-highlight-data">
          <h3>{highlight.title}</h3>
          <p>{highlight.description}</p>
        </div>
      </div>
    {/each}
  </div>
</div>
