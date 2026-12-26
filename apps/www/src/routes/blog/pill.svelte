<script module lang="ts">
  import './pill.css';

  interface Props {
    title: string;
    href?: string;
  }
</script>

<script lang="ts">
  let { title, href }: Props = $props();
</script>

{#if href}
  <a {href} class="pill">
    <span class="pill-text">
      {title}
    </span>
  </a>
{:else}
  <span class="pill">
    <span class="pill-text">
      {title}
    </span>
  </span>
{/if}
