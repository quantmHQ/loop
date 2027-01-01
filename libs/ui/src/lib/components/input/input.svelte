<script module lang="ts">
  // The site's one text input, on the shared control-height ladder.
  //
  // `invalid` paints the dashed error border and sets aria-invalid. It validates
  // nothing: the form owns validation and aims aria-describedby at the Field
  // message ids.
  //
  // `size` is omitted from the props: the ladder owns the height and the CSS
  // owns the width, so the native attribute would be a prop that does nothing.
  import type { HTMLInputAttributes } from 'svelte/elements';

  export interface Props extends Omit<HTMLInputAttributes, 'size'> {
    value?: string;
    type?: string;
    size?: 'md' | 'lg';
    invalid?: boolean;
  }
</script>

<script lang="ts">
  let {
    value = $bindable(''),
    type = 'text',
    size = 'md',
    placeholder,
    invalid = false,
    class: className,
    ...rest
  }: Props = $props();
</script>

<input
  class={['q-input', size === 'lg' && 'q-input--lg', invalid && 'q-input--invalid', className]}
  {type}
  {placeholder}
  bind:value
  aria-invalid={invalid || undefined}
  {...rest}
/>

<style lang="postcss">
  .q-input {
    width: 100%;
    height: var(--q-control-h-md);
    padding: 0 var(--q-space-md);
    background: var(--q-surface-sunken);
    color: var(--q-text);
    border: 1px solid var(--q-border-strong);
    border-radius: var(--q-r-sm);
    outline: 2px solid transparent;
    outline-offset: -3px;
    font: inherit;
    transition: border-color var(--q-dur-fast) var(--q-ease);
  }

  .q-input--lg {
    height: var(--q-control-h-lg);
  }

  .q-input::placeholder {
    color: var(--q-text-faint);
  }

  .q-input:hover {
    border-color: var(--q-text-muted);
  }

  .q-input:focus-visible {
    outline-color: var(--q-focus);
    border-color: var(--q-focus);
  }

  .q-input--invalid {
    border: 1px dashed var(--q-error);
  }

  .q-input:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
</style>
