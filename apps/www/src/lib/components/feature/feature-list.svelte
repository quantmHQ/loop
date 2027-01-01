<script module lang="ts">
  // .featurelist-* layout styles live in routes/landing.css; this component ships no <style>.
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
      <h2 class="q-title">{data.name}</h2>
      <p class="q-lead q-muted">{data.description}</p>
    </div>
  </div>
  <div class="featurelist-highlights">
    {#each data.highlights as highlight (highlight.title)}
      <div class="featurelist-highlight">
        <div class="featurelist-highlight-icon">
          <FeatureListIcon width="24px" />
        </div>
        <div class="featurelist-highlight-data">
          <h3 class="q-heading">{highlight.title}</h3>
          <p class="q-body q-muted">{highlight.description}</p>
        </div>
      </div>
    {/each}
  </div>
</div>
