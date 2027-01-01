<script module lang="ts">
  import { Button, gtag } from '@quantm.io/ui';

  export const INSTALL_CMD = 'npx -y @quantm.io/loop@latest --install';

  export interface Props {
    cmd?: string;
    event?: string;
  }
</script>

<script lang="ts">
  let { cmd = INSTALL_CMD, event = 'install_copy' }: Props = $props();
  let done = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const oncopy = async () => {
    await navigator.clipboard.writeText(cmd);
    done = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      done = false;
    }, 2000);
    gtag('event', 'banner_click', {
      event_label: event,
      value: 1,
    });
  };
</script>

<div class="install">
  <code class="q-mono">
    <span aria-hidden="true">$</span>
    {cmd}
  </code>
  <Button kind="secondary" size="md" icon={done ? 'check' : 'copy'} aria-label="Copy" onclick={oncopy} />
</div>

<style lang="postcss">
  .install {
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--q-space-xs);
    min-height: var(--q-control-h-md);
    max-width: 100%;
    padding: 0 0 0 var(--q-space-md);
    background-color: var(--q-surface);
    border: 1px solid var(--q-border-strong);
    border-radius: var(--q-r-md);
  }

  .install code {
    display: flex;
    align-items: baseline;
    gap: var(--q-space-xs);
    min-width: 0;
    padding-block: var(--q-space-xs);
    font-size: var(--q-fs-2);
    line-height: var(--q-lh-2);
    color: var(--q-text);
    white-space: nowrap;
  }

  .install span {
    color: var(--q-accent-text);
    font-weight: 700;
    flex-shrink: 0;
  }

  @media (max-width: 520px) {
    .install {
      width: 100%;
    }

    .install code {
      font-size: var(--q-fs-1);
      line-height: var(--q-lh-1);
      white-space: normal;
      overflow-wrap: anywhere;
    }
  }
</style>
