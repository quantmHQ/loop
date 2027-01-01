<script module lang="ts">
  interface Props {
    title: string;
  }
</script>

<script lang="ts">
  let { title }: Props = $props();
</script>

<span class="pill">
  <span class="pill-text">
    {title}
  </span>
</span>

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
    white-space: nowrap;
  }

  .pill-text {
    line-height: 1;
  }
</style>
