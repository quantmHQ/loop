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
  <path
    d="M30 14L43 19V30C43 38 37.5 43.5 30 46C22.5 43.5 17 38 17 30V19L30 14Z"
    stroke="var(--q-text)"
    stroke-width="1.75"
    stroke-linejoin="round"
  />
  <path
    d="M25 30L28.5 33.5L36 26"
    stroke="var(--q-accent-text)"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
</svg>
