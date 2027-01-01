<script module lang="ts">
  import { Button, gtag } from '@quantm.io/ui';

  import Install from './install.svelte';
  import WorkflowVisual from './workflow-visual.svelte';

  interface Props {
    title?: string;
    content?: string;
    cmd?: string;
    caption?: string;
  }
</script>

<script lang="ts">
  let { title = '', content = '', cmd, caption = '' }: Props = $props();

  const banner = (label: string) => {
    gtag('event', 'banner_click', {
      event_label: label,
      value: 1,
    });
  };
</script>

<section class="hero">
  <div class="hero-content">
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    <h1>{@html title}</h1>
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    <div class="hero-prose">{@html content}</div>
    <div class="hero-actions">
      <Install {cmd} event="install_copy" />
      <Button kind="primary" size="md" href="/#workflows" onclick={() => banner('explore_workflows')}>
        Explore Workflows
      </Button>
    </div>
    {#if caption}
      <p class="hero-caption q-caption">{caption}</p>
    {/if}
  </div>
  <div class="hero-visual">
    <WorkflowVisual />
  </div>
</section>
