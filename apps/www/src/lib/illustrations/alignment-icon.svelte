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
  <path d="M16 20H32M16 30H44M16 40H36" stroke="var(--q-border-strong)" stroke-width="1.75" stroke-linecap="round" />
  <path
    d="M38 15L44 20L38 25"
    stroke="var(--q-text)"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
  <circle cx="42" cy="40" r="4" fill="var(--q-accent-text)" />
</svg>
