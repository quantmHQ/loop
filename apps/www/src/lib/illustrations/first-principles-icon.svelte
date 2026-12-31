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
  <circle cx="23" cy="24" r="7" stroke="var(--q-text)" stroke-width="1.75" />
  <path d="M23 31V36" stroke="var(--q-text)" stroke-width="1.75" stroke-linecap="round" />
  <path d="M18 42H28" stroke="var(--q-accent-text)" stroke-width="2" stroke-linecap="round" />
  <path d="M35 20H44M35 27H42M35 34H44" stroke="var(--q-border-strong)" stroke-width="1.75" stroke-linecap="round" />
</svg>
