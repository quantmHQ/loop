<script module lang="ts">
  import type { CapabilityItem } from '../../routes/+page';

  interface Props {
    items: CapabilityItem[];
  }
</script>

<script lang="ts">
  let { items }: Props = $props();
</script>

<section class="knowledge" aria-labelledby="capabilities-heading">
  <div class="head">
    <h2 id="capabilities-heading">OKF lookup and charter gates</h2>
    <p>Byte-sized project memory and deterministic workflow boundaries loaded per step.</p>
  </div>

  <div class="rows">
    {#each items as item (item.title)}
      <article class="row">
        <h3>{item.title}</h3>
        <div class="body">
          <p>
            {item.summary}
            {#if item.link}
              <a href={item.link.href} target="_blank" rel="noopener noreferrer">{item.link.label}</a>.
            {/if}
          </p>
        </div>
        <pre class="q-mono" data-theme="dark"><code>{item.proof}</code></pre>
      </article>
    {/each}
  </div>
</section>

<style lang="postcss">
  .knowledge {
    margin-top: var(--q-section);
  }

  .head {
    margin-bottom: var(--q-space-2xl);

    h2 {
      margin: 0;
      font-size: clamp(2rem, 2.2vw + 1rem, 3.25rem);
      font-weight: 600;
      line-height: 1.08;
      letter-spacing: var(--q-tracking-tight);
      text-wrap: balance;
      color: var(--q-text);
      max-width: 24ch;
    }

    p {
      margin-top: var(--q-space-md);
      font-size: clamp(1.125rem, 0.35vw + 1rem, 1.3125rem);
      line-height: 1.45;
      color: var(--q-text-muted);
      max-width: 52ch;
    }
  }

  .rows {
    border-top: 1px solid var(--q-border);
  }

  .row {
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 4fr) minmax(0, 5fr);
    gap: var(--q-space-xl);
    align-items: start;
    padding-block: var(--q-space-xl);
    border-bottom: 1px solid var(--q-border);

    @media (max-width: 1023px) {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--q-space-md);
    }

    h3 {
      margin: 0;
      font-size: clamp(1.25rem, 0.75vw + 0.875rem, 1.625rem);
      font-weight: 600;
      line-height: 1.25;
      color: var(--q-text);
    }
  }

  .body {
    min-width: 0;

    p {
      color: var(--q-text-muted);
      line-height: var(--q-lh-3);
    }

    a {
      color: var(--q-accent-text);
      font-weight: 600;
    }
  }

  pre {
    margin: 0;
    padding: var(--q-space-md);
    background-color: var(--q-ground);
    color: var(--q-cyan-lift);
    border: 1px solid var(--q-border-strong);
    border-radius: var(--q-r-md);
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-2);
    overflow-x: auto;
    white-space: pre-wrap;
    word-break: break-word;
  }
</style>
