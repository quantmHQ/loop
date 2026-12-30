<script module lang="ts">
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
    border-radius: 12px;
    display: block;
    width: 40px;
    max-width: 40px;
    height: 24px;
    max-height: 24px;
    flex-shrink: 0;
    border: 2px solid var(--q-text);
    transition: border-color 0.25s;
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
    transition: transform 0.25s ease;

    &.checked {
      transform: translateX(16px);
    }
  }
</style>
