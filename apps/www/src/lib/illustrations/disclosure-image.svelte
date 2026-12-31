<script module lang="ts">
  import Card from './card.svelte';
</script>

<Card title="step queue" tag="1 in focus" tone="info">
  <div class="card-rows q-mono">
    <div class="card-row done">
      <span>01 draft</span>
      <span>completed</span>
    </div>
    <div class="card-row active">
      <span>02 lens</span>
      <span>in focus</span>
    </div>
    <div class="card-row locked">
      <span>03 presets</span>
      <span>hidden</span>
    </div>
    <div class="card-row locked">
      <span>04 checklist</span>
      <span>hidden</span>
    </div>
  </div>
</Card>
