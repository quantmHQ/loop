<script module lang="ts">
  // Route-local by design: the kit ships no Switch primitive, so the toggle
  // styles itself — rexun's chrome pattern: it composes the kit Icon and
  // never routes through Button.
  import { Icon } from '@quantm.io/ui';

  import { theme } from '../../lib/stores/theme.svelte';
</script>

<button
  onclick={() => theme.toggle()}
  type="button"
  aria-pressed={theme.mode === 'dark' ? 'true' : 'false'}
  aria-label="Toggle theme"
>
  <span class="check" class:checked={theme.mode === 'dark'}>
    <span class="icon">
      {#if theme.mode === 'dark'}
        <Icon name="moon" size={18} />
      {:else}
        <Icon name="sun" size={18} />
      {/if}
    </span>
  </span>
</button>

<style lang="postcss">
  button {
    position: relative;
    border-radius: var(--q-r-sm);
    display: block;
    /* local literal: the sheet carries no width token */
    width: 40px;
    max-width: 40px;
    height: var(--q-control-h-xs);
    max-height: var(--q-control-h-xs);
    flex-shrink: 0;
    border: 2px solid var(--q-text);
    transition: border-color var(--q-dur-fast) var(--q-ease);
    /* !important: the sheet's base element rules also style bare <button>s */
    background: none !important;
    box-shadow: none;
    padding: 0;
    cursor: pointer;

    /* expands pointer/touch hit area to 44x44 without altering the 40x24 visual pill */
    &::after {
      content: '';
      position: absolute;
      inset: -10px -2px;
    }
  }

  .icon {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    overflow: hidden;
    color: var(--q-text);
  }

  .check {
    position: absolute;
    top: 1px;
    left: 1px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    transition: transform var(--q-dur-move) var(--q-ease);

    &.checked {
      transform: translateX(16px);
    }
  }
</style>
