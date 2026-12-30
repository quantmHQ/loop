<script lang="ts">
  import { Button, Field } from '../lib/components/index.js';

  let email = $state('');
  let handle = $state('');
</script>

<div class="gallery">
  <h1 class="q-title">quantm ui</h1>

  <section>
    <h2 class="q-heading">Button</h2>
    <div class="row">
      <Button>Primary</Button>
      <Button kind="secondary">Secondary</Button>
      <Button kind="ghost">Ghost</Button>
    </div>
    <div class="row">
      <Button size="sm">sm</Button>
      <Button size="md">md</Button>
      <Button size="lg">lg</Button>
    </div>
    <div class="row">
      <Button href="#input">Anchor</Button>
    </div>
  </section>

  <section id="input">
    <h2 class="q-heading">Input</h2>
    <div class="stack">
      <Field.Input placeholder="Placeholder" />
      <Field.Input invalid value="Bad value" />
    </div>
  </section>

  <section>
    <h2 class="q-heading">Field</h2>
    <div class="stack">
      <Field label="Email" error="Enter a valid email.">
        <Field.Input type="email" bind:value={email} invalid aria-describedby="email-error" />
      </Field>
      <Field label="Handle" helper="Lowercase, no spaces.">
        <Field.Input bind:value={handle} aria-describedby="handle-helper" />
      </Field>
    </div>
  </section>
</div>

<style lang="postcss">
  .gallery {
    display: grid;
    gap: var(--q-space-xl);
    max-width: var(--q-size-content-2);
    margin-inline: auto;
    padding: var(--q-space-xl) var(--q-space-lg);
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--q-space-sm);
  }

  .stack {
    display: grid;
    gap: var(--q-space-md);
  }
</style>
