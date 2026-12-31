<script module lang="ts">
  import Card from './card.svelte';
</script>

<Card title="okf-compliant graph" tag="&lt;300µs">
  <div class="card-rows q-mono">
    <div class="card-query">
      <span>okfs.search(&#123; query: 'workflow step' &#125;)</span>
    </div>
    <div class="card-row done">
      <span>domains/workflows/recipes</span>
      <span>loaded</span>
    </div>
    <div class="card-row locked">
      <span>raw repo logs and old adrs</span>
      <span>skipped</span>
    </div>
  </div>
</Card>
