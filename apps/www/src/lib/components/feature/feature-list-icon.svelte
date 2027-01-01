<script module lang="ts">
  interface Props {
    width?: string;
    height?: string;
  }
</script>

<script lang="ts">
  let { width = '100%', height = '100%' }: Props = $props();
</script>

<svg {width} {height} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path
    d="M1.5 1V2.925C1.5 7.54543 1.5 9.85565 2.3992 11.6204C3.19015 13.1728 4.45224 14.4348 6.00458 15.2258C7.76935 16.125 10.0796 16.125 14.7 16.125H23.5M23.5 16.125L16.625 9.25M23.5 16.125L16.625 23"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
</svg>
