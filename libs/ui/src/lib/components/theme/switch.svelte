<script module lang="ts">
  import Icon from '../icon/icon.svelte';
  import { theme } from './store.svelte';
</script>

<button
  class={{ dark: theme.dark }}
  onclick={() => theme.toggle()}
  type="button"
  aria-pressed={theme.dark ? 'true' : 'false'}
  aria-label={theme.dark ? 'Switch to light theme' : 'Switch to dark theme'}
>
  <span class="thumb" aria-hidden="true"></span>
  <span class="slot light" aria-hidden="true">
    <Icon name="sun" size={14} />
  </span>
  <span class="slot dark" aria-hidden="true">
    <Icon name="moon" size={14} />
  </span>
</button>

<style lang="postcss">
  button {
    position: relative;
    display: inline-grid;
    grid-template-columns: repeat(2, 24px);
    align-items: center;
    padding: 3px;
    height: var(--q-control-h-sm);
    flex-shrink: 0;
    border-radius: var(--q-r-sm);
    border: 1px solid var(--q-border-strong);
    background-color: var(--q-surface-sunken);
    color: var(--q-text);
    white-space: nowrap;
    cursor: pointer;
    transition:
      border-color var(--q-dur-fast) var(--q-ease),
      background-color var(--q-dur-fast) var(--q-ease);

    &::after {
      content: '';
      position: absolute;
      inset: -6px 0;
    }

    &:hover {
      border-color: var(--q-text-muted);
    }

    &:active .thumb {
      transform: scale(0.95);
    }

    &.dark:active .thumb {
      transform: translateX(24px) scale(0.95);
    }

    &:focus-visible {
      outline: 2px solid var(--q-focus);
      outline-offset: 2px;
    }

    &:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
  }

  .thumb {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 24px;
    height: 24px;
    border-radius: 4px;
    background-color: var(--q-surface-raised);
    border: 1px solid var(--q-border);
    box-shadow: var(--q-shadow-1);
    transition: transform var(--q-dur-move) var(--q-ease);
  }

  .dark .thumb {
    transform: translateX(24px);
  }

  .slot {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    color: var(--q-text-faint);
    transition: color var(--q-dur-fast) var(--q-ease);
  }

  button:not(.dark) .slot.light,
  button.dark .slot.dark {
    color: var(--q-text);
  }

  @media (prefers-reduced-motion: reduce) {
    button,
    .thumb,
    .slot {
      transition: none;
    }
  }
</style>
