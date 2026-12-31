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
  <circle cx="20" cy="20" r="4" fill="var(--q-accent-text)" />
  <circle cx="40" cy="20" r="4" stroke="var(--q-text)" stroke-width="1.75" />
  <circle cx="30" cy="40" r="4" stroke="var(--q-text)" stroke-width="1.75" />
  <path
    d="M24 20H36M22 23.5L28 36.5M38 23.5L32 36.5"
    stroke="var(--q-border-strong)"
    stroke-width="1.75"
    stroke-linecap="round"
  />
</svg>
