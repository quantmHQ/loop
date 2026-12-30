<script module lang="ts">
  // Route-local by design: the kit ships no Switch primitive, so the switch is styled in place.
  import Moon from 'lucide-svelte/icons/moon';
  import Sun from 'lucide-svelte/icons/sun';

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
        <Moon strokeWidth={2.5} size={18} />
      {:else}
        <Sun strokeWidth={2.5} size={18} />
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
  }

  .icon {
    position: relative;
    display: block;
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
    transition: transform var(--q-dur-fast) var(--q-ease);

    &.checked {
      transform: translateX(16px);
    }
  }
</style>
