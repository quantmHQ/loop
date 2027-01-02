<script module lang="ts">
  import type { Proof } from '../../routes/+page';

  interface Props {
    lead: string;
    items: Proof['items'];
    link: Proof['link'];
  }
</script>

<script lang="ts">
  let { lead, items, link }: Props = $props();
</script>

<section class="proof" aria-label="Run proof">
  <p class="lead">{lead}</p>
  <dl>
    {#each items as item (item.value)}
      <div class="cell">
        <dt>{item.label}</dt>
        <dd class="q-mono">{item.value}</dd>
      </div>
    {/each}
  </dl>
  <a href={link.href}>{link.label}</a>
</section>

<style lang="postcss">
  .proof {
    padding-top: var(--q-space-xl);
    border-top: 1px solid var(--q-border);
  }

  .lead {
    margin: 0 0 var(--q-space-lg);
    max-width: var(--q-measure);
    font-size: var(--q-fs-4);
    font-weight: 600;
    line-height: var(--q-lh-4);
    color: var(--q-text);
  }

  dl {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) repeat(2, minmax(0, 1fr));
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
    justify-content: flex-end;
    min-width: 0;
    gap: var(--q-space-xs);
    padding-inline: var(--q-space-md);
    border-left: 1px solid var(--q-border);

    @media (min-width: 901px) {
      &:first-child {
        grid-row: span 2;
        justify-content: center;
        padding-left: 0;
        border-left: 0;

        dd {
          font-size: var(--q-fs-8);
        }
      }

      &:nth-child(4),
      &:nth-child(5) {
        border-top: 1px solid var(--q-border);
        padding-top: var(--q-space-md);
      }
    }

    @media (max-width: 900px) {
      padding-inline: var(--q-space-lg);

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

  dt {
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-1);
    color: var(--q-text-muted);
    text-wrap: pretty;
  }

  dd {
    margin: 0;
    min-width: 0;
    overflow-wrap: break-word;
    font-size: var(--q-fs-7);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.05;
    letter-spacing: var(--q-tracking-tight);
    color: var(--q-text);
  }

  a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    margin-top: var(--q-space-lg);
    font-size: var(--q-fs-3);
    font-weight: 600;
    color: var(--q-accent-text);
    text-decoration: underline;
    text-decoration-color: var(--q-accent);
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;

    &:hover,
    &:active {
      color: var(--q-text);
    }

    &:focus-visible {
      outline: 2px solid var(--q-focus);
      outline-offset: 2px;
    }
  }
</style>
