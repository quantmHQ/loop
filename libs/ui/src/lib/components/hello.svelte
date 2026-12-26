<script module lang="ts">
  export interface Props {
    name?: string;
  }
</script>

<script lang="ts">
  let { name = 'world' }: Props = $props();
</script>

<h1>Hello, {name}</h1>

<style lang="postcss">
  h1 {
    color: var(--text-1);
    font-family: var(--font-sans);
    font-size: var(--font-size-7);
    font-weight: var(--font-weight-7);
    line-height: var(--font-lineheight-0);
    letter-spacing: var(--font-letterspacing-0);
  }
</style>
