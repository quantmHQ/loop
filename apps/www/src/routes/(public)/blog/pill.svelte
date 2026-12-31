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
    gap: var(--q-size-2);
    height: 24px;
    padding: 0 var(--q-size-2);
    background-color: var(--q-surface-sunken);
    color: var(--q-text);
    border: 1px solid var(--q-border);
    border-radius: var(--q-r-sm);
    font-size: var(--q-fs-0);
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
    transition:
      background-color var(--q-dur-fast) var(--q-ease),
      color var(--q-dur-fast) var(--q-ease),
      border-color var(--q-dur-fast) var(--q-ease);
  }

  a.pill {
    cursor: pointer;

    &:hover {
      background-color: var(--q-surface);
      border-color: var(--q-border-strong);
    }

    &:focus-visible {
      outline: 2px solid var(--q-focus);
      outline-offset: 2px;
    }

    &:active {
      background-color: var(--q-surface-raised);
    }
  }

  .pill-text {
    line-height: 1;
  }
</style>
