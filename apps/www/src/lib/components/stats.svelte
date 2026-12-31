<script module lang="ts">
  export interface Stat {
    value: string;
    label: string;
  }

  interface Props {
    items: Stat[];
  }
</script>

<script lang="ts">
  let { items }: Props = $props();
</script>

<section class="stats" aria-label="Benchmarks">
  {#each items as item (item.label)}
    <div class="stats-item">
      <span class="stats-value q-mono">{item.value}</span>
      <span class="stats-label q-caption">{item.label}</span>
    </div>
  {/each}
</section>
