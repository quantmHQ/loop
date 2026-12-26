<script module lang="ts">
  interface Props {
    title: string;
    href?: string;
  }
</script>

<script lang="ts">
  let { title, href }: Props = $props();
</script>

{#if href}
  <a {href} class="pill">
    <span class="pill-text">
      {title}
    </span>
  </a>
{:else}
  <span class="pill">
    <span class="pill-text">
      {title}
    </span>
  </span>
{/if}

<style lang="postcss">
  .pill {
    display: inline-flex;
    align-items: center;
    gap: var(--size-2);
    height: 24px;
    padding: 0 var(--size-2);
    background-color: var(--surface-2);
    color: var(--text-1);
    border: 1px solid var(--border);
    border-radius: var(--radius-2);
    font-size: var(--font-size-00);
    font-weight: var(--font-weight-6);
    text-decoration: none;
    white-space: nowrap;
    transition:
      background-color 0.2s,
      color 0.2s,
      border-color 0.2s;
    cursor: pointer;

    &:hover {
      background-color: var(--surface-3);
      border-color: var(--border-hover);
    }

    &:focus-visible {
      outline: 2px solid var(--focus);
      outline-offset: 2px;
    }

    &:active {
      background-color: var(--surface-4);
    }
  }

  .pill-text {
    line-height: 1;
    text-transform: uppercase;
    letter-spacing: var(--font-letterspacing-4);
  }
</style>
