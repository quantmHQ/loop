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
  <rect x="15" y="17" width="30" height="26" rx="4" stroke="var(--q-text)" stroke-width="1.75" />
  <path
    d="M21 26L25 30L21 34"
    stroke="var(--q-accent-text)"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
  <path d="M29 34H37" stroke="var(--q-text)" stroke-width="1.75" stroke-linecap="round" />
</svg>
