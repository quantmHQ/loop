<script module lang="ts">
  import { Icon, gtag } from '@quantm.io/ui';

  export const INSTALL_CMD = 'npx -y @quantm.io/loop@latest --install';

  export interface Props {
    cmd?: string;
    event?: string;
    dark?: boolean;
  }
</script>

<script lang="ts">
  let { cmd = INSTALL_CMD, event = 'install_copy', dark = false }: Props = $props();
  let done = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const oncopy = async () => {
    await navigator.clipboard.writeText(cmd);
    done = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      done = false;
    }, 2000);
    gtag('event', 'npm_copy', {
      event_label: event,
      command: cmd,
      value: 1,
    });
  };
</script>

<div class={['install', { dark }]}>
  <code class="q-mono">
    <span aria-hidden="true">$</span>
    {cmd}
  </code>
  <button type="button" aria-label={done ? 'Copied install command' : 'Copy install command'} onclick={oncopy}>
    <Icon name={done ? 'check' : 'copy'} size={16} />
  </button>
</div>

<style lang="postcss">
  .install {
    display: inline-flex;
    align-items: stretch;
    justify-content: space-between;
    min-height: var(--q-control-h-lg);
    max-width: 100%;
    background-color: var(--q-ground);
    color: var(--q-neutral-94);
    border: 1px solid var(--q-nv-30);
    border-radius: var(--q-r-md);
    overflow: hidden;

    &.dark {
      border-color: var(--q-nv-60);

      button {
        border-left-color: var(--q-nv-60);
      }
    }

    code {
      display: flex;
      align-items: center;
      gap: var(--q-space-xs);
      min-width: 0;
      padding: var(--q-space-xs) var(--q-space-md);
      font-size: var(--q-fs-1);
      line-height: var(--q-lh-1);
      color: var(--q-neutral-94);
      white-space: nowrap;
    }

    span {
      color: var(--q-cyan-lift);
      font-weight: 700;
      flex-shrink: 0;
    }

    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: var(--q-control-h-lg);
      min-height: var(--q-control-h-lg);
      flex-shrink: 0;
      padding: 0;
      border: 0;
      border-left: 1px solid var(--q-nv-30);
      background: transparent;
      color: var(--q-text-on-dark-muted);
      cursor: pointer;
      transition:
        background-color var(--q-dur-fast) var(--q-ease),
        color var(--q-dur-fast) var(--q-ease);

      &:hover {
        background-color: var(--q-neutral-17);
        color: var(--q-neutral-94);
      }

      &:active {
        background-color: var(--q-neutral-22);
        transform: none;
      }

      &:focus-visible {
        outline: 2px solid var(--q-cyan-lift);
        outline-offset: -3px;
      }

      &:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
    }

    @media (max-width: 560px) {
      width: 100%;

      code {
        overflow-x: auto;
        scrollbar-width: none;
        padding-inline: var(--q-space-sm);
        font-size: var(--q-fs-0);
      }
    }

    @media (max-width: 420px) {
      code {
        padding-right: var(--q-space-lg);
        mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent);
      }
    }
  }
</style>
