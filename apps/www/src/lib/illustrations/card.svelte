<script module lang="ts">
  import type { Snippet } from 'svelte';

  export interface Props {
    title: string;
    tag: string;
    tone?: 'info' | 'success';
    children: Snippet;
  }
</script>

<script lang="ts">
  let { title, tag, tone = 'success', children }: Props = $props();
</script>

<div class="card" aria-hidden="true">
  <div class="card-head q-mono">
    <span>{title}</span>
    <span class={['card-tag', tone]}>{tag}</span>
  </div>
  <div class="card-body">
    {@render children()}
  </div>
</div>
