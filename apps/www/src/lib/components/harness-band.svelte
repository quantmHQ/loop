<script module lang="ts">
  import { Button } from '@quantm.io/ui';

  import type { HarnessItem } from '../../routes/+page';
  import Install from './install.svelte';

  interface Props {
    cmd: string;
    harnesses: HarnessItem[];
  }
</script>

<script lang="ts">
  let { cmd, harnesses }: Props = $props();
</script>

<section class="harness" data-theme="dark" aria-labelledby="harness-heading">
  <div>
    <h2 id="harness-heading">Install quantm MCP across harnesses</h2>
    <p>One command wires the MCP server and markdown loops into your existing agent setup.</p>

    <div class="actions">
      <Install {cmd} event="band_install_copy" dark />
      <Button kind="secondary" size="lg" href="/get-started">Read the Docs</Button>
    </div>
  </div>

  <dl>
    {#each harnesses as harness (harness.name)}
      <div class="row">
        <dt>{harness.name}</dt>
        <dd class="q-mono">{harness.integration}</dd>
      </div>
    {/each}
  </dl>
</section>

<style lang="postcss">
  .harness {
    margin-top: var(--q-section);
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    gap: var(--q-space-2xl);
    align-items: center;
    padding: var(--q-space-2xl);
    background-color: var(--q-surface);
    color: var(--q-text);
    border: 1px solid var(--q-border);
    border-radius: var(--q-r-lg);

    @media (max-width: 960px) {
      grid-template-columns: minmax(0, 1fr);
      padding: var(--q-space-xl) var(--q-space-lg);
    }
  }

  h2 {
    margin: 0;
    font-size: clamp(2rem, 2.2vw + 1rem, 3.25rem);
    font-weight: 600;
    line-height: 1.08;
    letter-spacing: var(--q-tracking-tight);
    text-wrap: balance;
    color: var(--q-text);
    max-width: 18ch;
  }

  p {
    margin-top: var(--q-space-md);
    font-size: clamp(1.125rem, 0.35vw + 1rem, 1.3125rem);
    line-height: 1.45;
    color: var(--q-text-muted);
    max-width: 44ch;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--q-space-sm);
    margin-top: var(--q-space-xl);
  }

  dl {
    margin: 0;
    border-top: 1px solid var(--q-border);
  }

  .row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--q-space-md);
    padding-block: var(--q-space-md);
    border-bottom: 1px solid var(--q-border);

    dt {
      font-weight: 600;
      color: var(--q-text);
    }

    dd {
      margin: 0;
      font-size: var(--q-fs-1);
      color: var(--q-cyan-lift);
    }
  }
</style>
