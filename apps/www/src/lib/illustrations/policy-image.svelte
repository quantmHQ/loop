<script module lang="ts">
  import Card from './card.svelte';
</script>

<Card title="charter gate" tag="lint: pass">
  <div class="card-rows q-mono">
    <div class="card-row">
      <span class="card-key">identity</span>
      <span>loaded on entry</span>
    </div>
    <div class="card-row">
      <span class="card-key">forbidden</span>
      <span>hard constraint active</span>
    </div>
    <div class="card-row">
      <span class="card-key">expectations</span>
      <span>checked before exit</span>
    </div>
  </div>
</Card>
