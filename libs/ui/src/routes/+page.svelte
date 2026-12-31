<script lang="ts">
  import { Button, Field, Icon } from '../lib/components/index.js';

  let email = $state('');
  let handle = $state('');

  const glyphs = ['sun', 'moon', 'chevronup', 'github', 'discord', 'x', 'calendar', 'userpen'];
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
      <Button icon="chevronup" kind="secondary" size="lg" aria-label="Icon button">Icon</Button>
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

  <section id="icon">
    <h2 class="q-heading">Icon</h2>
    <div class="glyphs">
      {#each glyphs as glyph (glyph)}
        <span class="glyph">
          <Icon name={glyph} />
          <span class="q-label">{glyph}</span>
        </span>
      {/each}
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

  .glyphs {
    display: flex;
    flex-wrap: wrap;
    gap: var(--q-space-lg);
  }

  .glyph {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--q-space-xs);
    color: var(--q-text);
  }
</style>
