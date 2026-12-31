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
  <rect x="0.5" width="59" height="59" rx="10" fill="#32e6e2" fill-opacity="0.15" />
  <path
    d="M33.8889 34.1667L38.5556 29.5L33.8889 24.8333M26.1111 24.8333L21.4444 29.5L26.1111 34.1667M23.4667 43.5H36.5333C39.1469 43.5 40.4537 43.5 41.452 42.9914C42.33 42.544 43.044 41.83 43.4914 40.952C44 39.9537 44 38.6469 44 36.0333V22.9667C44 20.3531 44 19.0463 43.4914 18.048C43.044 17.17 42.33 16.456 41.452 16.0086C40.4537 15.5 39.1469 15.5 36.5333 15.5H23.4667C20.8531 15.5 19.5463 15.5 18.548 16.0086C17.67 16.456 16.956 17.17 16.5086 18.048C16 19.0463 16 20.3531 16 22.9667V36.0333C16 38.6469 16 39.9537 16.5086 40.952C16.956 41.83 17.67 42.544 18.548 42.9914C19.5463 43.5 20.8531 43.5 23.4667 43.5Z"
    stroke="#32e6e2"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
</svg>
