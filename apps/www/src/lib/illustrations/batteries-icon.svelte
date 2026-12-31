<script module lang="ts">
  export interface Props {
    width?: string;
    height?: string;
  }
</script>

<script lang="ts">
  let { width = '100%', height = '100%' }: Props = $props();
</script>

<svg {width} {height} viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect x="0.5" y="0.5" width="59" height="59" rx="10" fill="var(--q-surface)" stroke="var(--q-border)" />
  <rect x="16" y="16" width="12" height="12" rx="2" fill="var(--q-accent-text)" />
  <rect x="32" y="16" width="12" height="12" rx="2" stroke="var(--q-text)" stroke-width="1.75" />
  <rect x="16" y="32" width="12" height="12" rx="2" stroke="var(--q-text)" stroke-width="1.75" />
  <rect x="32" y="32" width="12" height="12" rx="2" stroke="var(--q-border-strong)" stroke-width="1.75" />
</svg>
