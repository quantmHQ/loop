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
  <rect x="0.5" y="0.5" width="59" height="59" rx="10" fill="#32e6e2" fill-opacity="0.15" />
  <path
    d="M16 23H33.5C39.299 23 44 27.701 44 33.5C44 39.299 39.299 44 33.5 44H16M16 23L23 16M16 23L23 30"
    stroke="#32e6e2"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
</svg>
