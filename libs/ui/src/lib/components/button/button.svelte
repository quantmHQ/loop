<script module lang="ts">
  // One shape carries every button on the site; routes compose this instead of
  // styling buttons in place.
  //
  // Props are typed as button attributes, but `href` renders an anchor: the same
  // class vocabulary and rest props spread onto it, so callers write one prop
  // set for either element. `disabled` only bites the button branch — an anchor
  // cannot be disabled.
  //
  // Non-goals: no second shape; no loading, tonal kinds, or xs — each
  // waits for a consumer. `icon` takes an Icon alias, renders the kit glyph,
  // and squares the control (the post's scroll-to-top is its consumer).
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';

  import Icon from '../icon/icon.svelte';

  export interface Props extends HTMLButtonAttributes, Pick<HTMLAnchorAttributes, 'target' | 'rel'> {
    kind?: 'primary' | 'secondary' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
    href?: string;
    disabled?: boolean;
    icon?: string;
  }
</script>

<script lang="ts">
  let { kind = 'primary', size = 'md', href, icon, children, class: className, ...rest }: Props = $props();

  const cls = $derived([
    'q-btn',
    `q-btn--${kind}`,
    size !== 'md' && `q-btn--${size}`,
    icon && 'q-btn--icon',
    className,
  ]);

  const link = $derived(href ? (rest as HTMLAnchorAttributes) : undefined);
</script>

{#if href}
  <a class={cls} {href} {...link}>
    {#if icon}
      <Icon name={icon} size={16} />
    {:else}
      {@render children?.()}
    {/if}
  </a>
{:else}
  <button class={cls} {...rest}>
    {#if icon}
      <Icon name={icon} size={16} />
    {:else}
      {@render children?.()}
    {/if}
  </button>
{/if}

<style lang="postcss">
  .q-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: var(--q-control-h-md);
    padding: 0 var(--q-space-lg);
    border: 1px solid transparent;
    border-radius: var(--q-r-md);
    background: transparent;
    color: var(--q-text);
    font: inherit;
    white-space: nowrap;
    text-decoration: none;
    cursor: pointer;
    transition:
      background-color var(--q-dur-fast) var(--q-ease),
      color var(--q-dur-fast) var(--q-ease),
      box-shadow var(--q-dur-fast) var(--q-ease),
      transform var(--q-dur-fast) var(--q-ease);
  }

  .q-btn:disabled {
    opacity: 0.55;
    cursor: not-allowed;
    transform: none;
    box-shadow: none;
  }

  .q-btn--primary {
    font-weight: 600;
    background: var(--q-accent);
    color: var(--q-text-on-accent);
  }

  /* hover lift and press settle: the DESIGN.md physics contract */
  .q-btn--primary:hover {
    background: var(--q-accent-hover);
    transform: translateY(-1px);
    box-shadow: var(--q-shadow-1);
  }

  .q-btn--primary:active {
    transform: none;
    box-shadow: none;
  }

  .q-btn--secondary {
    border-color: var(--q-border-strong);
  }

  .q-btn--ghost {
    color: var(--q-text-muted);
  }

  .q-btn--ghost:hover {
    color: var(--q-text);
  }

  .q-btn--sm {
    height: var(--q-control-h-sm);
    padding-inline: var(--q-space-md);
  }

  .q-btn--lg {
    height: var(--q-control-h-lg);
  }

  /* icon-only: square on the same control-height ladder */
  .q-btn--icon {
    padding: 0;
    aspect-ratio: 1;
  }
</style>
