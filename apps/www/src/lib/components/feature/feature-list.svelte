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
          <p class="q-body q-muted">
            <!-- eslint-disable-next-line svelte/no-at-html-tags -->
            {@html highlight.description}
            {#if highlight.link}
              <a class="featurelist-link" href={highlight.link.href}>{highlight.link.label}</a>
            {/if}
          </p>
        </div>
      </div>
    {/each}
  </div>
</div>
