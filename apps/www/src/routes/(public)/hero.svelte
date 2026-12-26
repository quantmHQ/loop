<script module lang="ts">
  import type { Illustration } from '@quantm.io/ui';

  interface Props {
    title?: string;
    content?: string;
    image: Illustration;
  }
</script>

<script lang="ts">
  // title and content come from data.json at build time and may carry inline
  // markup, hence {@html}; never feed user input through it.
  let { title = '', content = '', image: Image }: Props = $props();
</script>

<section class="hero">
  <div class="hero-content">
    <span><h1>{@html title}</h1></span>
    <span class="hero-prose">{@html content}</span>
    <div class="hero-actions">
      <a class="bordered" href="https://github.com/quantmHQ/durable-delivery" target="_blank" rel="noopener noreferrer">
        What is Durable Delivery?
      </a>
    </div>
  </div>
  <div class="hero-image">
    <Image />
  </div>
</section>
