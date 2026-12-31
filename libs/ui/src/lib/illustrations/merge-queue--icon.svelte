<script module lang="ts">
  export interface Props {
    width?: string;
    height?: string;
  }
</script>

<script lang="ts">
  let { width = '100%', height = '100%' }: Props = $props();
</script>

<svg {width} {height} viewBox="0 0 59 59" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect x="0.5" width="59" height="59" rx="10" fill="#32e6e2" fill-opacity="0.15" />
  <path
    d="M34.6667 38.8333C34.6667 41.4107 36.756 43.5 39.3333 43.5C41.9107 43.5 44 41.4107 44 38.8333C44 36.256 41.9107 34.1667 39.3333 34.1667C36.756 34.1667 34.6667 36.256 34.6667 38.8333ZM34.6667 38.8333C30.9536 38.8333 27.3927 37.3583 24.7672 34.7328C22.1417 32.1073 20.6667 28.5464 20.6667 24.8333M20.6667 24.8333C23.244 24.8333 25.3333 22.744 25.3333 20.1667C25.3333 17.5893 23.244 15.5 20.6667 15.5C18.0893 15.5 16 17.5893 16 20.1667C16 22.744 18.0893 24.8333 20.6667 24.8333ZM20.6667 24.8333V43.5"
    stroke="#32e6e2"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
</svg>
