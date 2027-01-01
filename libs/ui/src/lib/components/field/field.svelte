<script module lang="ts">
  // Label, control, and one message in a stack.
  //
  // With a `label`, the control renders inside the <label> — the nesting is the
  // association, so the label needs no id wiring.
  //
  // The helper and error paragraphs take ids derived from the label ("Email"
  // becomes `email-error`); the form owns aria-describedby and aims it at that
  // id, so duplicate labels in one form collide ids.
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export interface Props extends HTMLAttributes<HTMLDivElement> {
    label?: string;
    helper?: string;
    error?: string;
    children: Snippet;
  }
</script>

<script lang="ts">
  let { label, helper, error, children, class: className, ...rest }: Props = $props();

  const key = $derived(label?.toLowerCase().replaceAll(' ', '-'));
</script>

<div class={['q-field', className]} {...rest}>
  {#if label}
    <label>
      <span class="q-field__label">{label}</span>
      {@render children()}
    </label>
  {:else}
    {@render children()}
  {/if}
  {#if error}
    <p class="q-field__error" id={key && `${key}-error`}>{error}</p>
  {:else if helper}
    <p class="q-field__helper" id={key && `${key}-helper`}>{helper}</p>
  {/if}
</div>

<style lang="postcss">
  .q-field label {
    display: block;
    margin-bottom: var(--q-space-xs);
  }

  .q-field__label {
    color: var(--q-text);
  }

  .q-field__helper {
    min-height: 1lh;
    margin: var(--q-space-2xs) 0 0;
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-1);
    color: var(--q-text-muted);
  }

  .q-field__error {
    min-height: 1lh;
    margin: var(--q-space-2xs) 0 0;
    font-family: var(--q-font-mono);
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-1);
    color: var(--q-error);
  }
</style>
