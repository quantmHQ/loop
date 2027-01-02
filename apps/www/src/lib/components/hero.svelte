<script module lang="ts">
  import { Button, gtag } from '@quantm.io/ui';

  import Install from './install.svelte';
  import WorkflowVisual from './workflow-visual.svelte';

  interface Props {
    content?: string;
    cmd?: string;
    caption?: string;
    consult?: string;
  }
</script>

<script lang="ts">
  let { content = '', cmd, caption = '', consult = '' }: Props = $props();

  const banner = (label: string) => {
    gtag('event', 'banner_click', {
      event_label: label,
      value: 1,
    });
  };
</script>

<section class="hero">
  <div class="content">
    <h1>
      <span class="context">Context</span> Engineering<br />
      for <span class="run">Long Horizon</span> Agents.
    </h1>
    <p class="prose">{content}</p>
    <div class="actions">
      <div class="install">
        <Install {cmd} event="install_copy" />
        {#if caption}
          <p class="caption">{caption}</p>
        {/if}
      </div>
      <div class="consult">
        <Button kind="primary" size="lg" href="/consult" rel="external" onclick={() => banner('book_consult')}>
          Scale Across Repos &amp; Harnesses
        </Button>
        {#if consult}
          <p class="caption">{consult}</p>
        {/if}
      </div>
    </div>
  </div>
  <div class="visual">
    <WorkflowVisual />
  </div>
</section>

<style lang="postcss">
  .hero {
    container: hero / inline-size;
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    gap: var(--q-space-2xl);
    align-items: center;
    min-height: min(calc(100dvh - 72px), 840px);
    padding-block: var(--q-space-xl);

    @media (max-width: 1023px) {
      grid-template-columns: minmax(0, 1fr);
      min-height: auto;
      gap: var(--q-space-xl);
      padding-block: var(--q-space-lg);
    }
  }

  .content {
    min-width: 0;
  }

  h1 {
    margin: 0;
    font-size: clamp(2.25rem, 2.8vw + 0.75rem, 3.625rem);
    font-weight: 500;
    line-height: 1.08;
    letter-spacing: var(--q-tracking-tight);
    text-wrap: balance;
    max-width: 18ch;
    color: var(--q-text);

    .context {
      color: var(--q-accent-lift);
      font-weight: 700;
    }

    .run {
      color: var(--q-tertiary-text);
      font-weight: 700;
    }
  }

  .prose {
    margin-top: var(--q-space-lg);
    font-size: clamp(1.125rem, 0.35vw + 1rem, 1.3125rem);
    line-height: 1.45;
    max-width: 36ch;
    color: var(--q-text-muted);
  }

  .actions {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--q-space-lg);
    margin-top: var(--q-space-xl);
  }

  .install,
  .consult {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--q-space-xs);
    max-width: 100%;
  }

  .caption {
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-1);
    color: var(--q-text-faint);
  }

  .visual {
    min-width: 0;
  }
</style>
