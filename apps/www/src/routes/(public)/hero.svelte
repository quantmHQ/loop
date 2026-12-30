<script module lang="ts">
  import { Button, type Illustration } from '@quantm.io/ui';

  import { gtag } from '../../lib/fns/gtag';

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

  // banner_click lives here, not in @quantm.io/ui: the library sections stay
  // analytics-free and the app owns every gtag path.
  //
  // Hero layout styles live in ./landing.css; this component ships no <style>.
  const banner = (label: string) => {
    gtag('event', 'banner_click', {
      event_label: label,
      value: 1,
    });
  };
</script>

<section class="hero">
  <div class="hero-content">
    <span><h1>{@html title}</h1></span>
    <span class="hero-prose">{@html content}</span>
    <div class="hero-actions">
      <Button
        kind="secondary"
        size="md"
        href="https://github.com/quantmHQ/durable-delivery"
        target="_blank"
        rel="noopener noreferrer"
        onclick={() => banner('durable_delivery')}
      >
        What is Durable Delivery?
      </Button>
      <!-- #join-waitlist is the footer form's id; the form is inert — see footer.svelte -->
      <Button kind="primary" size="md" href="#join-waitlist" onclick={() => banner('join_waitlist')}>
        Join the Waitlist!
      </Button>
    </div>
  </div>
  <div class="hero-image">
    <Image />
  </div>
</section>
