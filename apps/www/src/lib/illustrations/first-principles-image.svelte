<script module lang="ts">
  import Card from './card.svelte';
</script>

<Card title="two-phase gate" tag="no filler">
  <div class="card-phases">
    <div class="card-phase open">
      <span class="card-label q-mono">phase 1: reason</span>
      <p class="q-caption">Problem and constraints solved in plain prose before any template enters context.</p>
    </div>
    <div class="card-phase gated">
      <span class="card-label q-mono">phase 2: verify and format</span>
      <p class="q-caption">Schema and checklist revealed only after reasoning settles — reusing warm context.</p>
    </div>
  </div>
</Card>
