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
  <dl>
    {#each items as item (item.label)}
      <div class="cell">
        <dt>{item.label}</dt>
        <dd class="q-mono">{item.value}</dd>
      </div>
    {/each}
  </dl>
  <p>Reported by Quantm across internal multi-phase evaluations.</p>
</section>

<style lang="postcss">
  .stats {
    padding-top: var(--q-space-xl);
    border-top: 1px solid var(--q-border);
  }

  dl {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0;
    margin: 0;

    @media (max-width: 900px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      row-gap: var(--q-space-lg);
    }

    @media (max-width: 520px) {
      grid-template-columns: minmax(0, 1fr);
      row-gap: 0;
    }
  }

  .cell {
    display: flex;
    flex-direction: column-reverse;
    gap: var(--q-space-xs);
    padding-inline: var(--q-space-lg);
    border-left: 1px solid var(--q-border);

    &:first-child {
      padding-left: 0;
      border-left: 0;
    }

    @media (max-width: 900px) {
      &:nth-child(odd) {
        padding-left: 0;
        border-left: 0;
      }
    }

    @media (max-width: 520px) {
      padding-inline: 0;
      padding-block: var(--q-space-md);
      border-left: 0;
      border-top: 1px solid var(--q-border);

      &:first-child {
        padding-top: 0;
        border-top: 0;
      }
    }
  }

  dd {
    margin: 0;
    font-size: clamp(2.125rem, 3vw + 0.5rem, 3.25rem);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.05;
    color: var(--q-text);
  }

  dt {
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-1);
    color: var(--q-text-muted);
  }

  p {
    margin-top: var(--q-space-lg);
    font-size: var(--q-fs-1);
    color: var(--q-text-faint);
  }
</style>
