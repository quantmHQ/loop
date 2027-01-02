<script lang="ts">
  /**
   * Renders branded 404 and 5xx error recovery with `<meta name="robots" content="noindex" />`.
   *
   * Owns the document `<title>` on error boundaries because `+layout.svelte`
   * suppresses its `<svelte:head>` SEO block whenever `page.error` is set.
   *
   * Props: none (reads `page.status` from `$app/state`).
   * Non-goals: emits no canonical or OpenGraph tags for error URLs.
   */
  import { Button } from '@quantm.io/ui';

  import { page } from '$app/state';
</script>

<svelte:head>
  <title>{page.status === 404 ? 'Page not found' : `Server error (${page.status})`} | Quantm</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<section class="error">
  <p class="code">{page.status}</p>
  <h1>
    {page.status === 404 ? 'This page rolled back out of existence.' : 'The server could not load this page.'}
  </h1>
  <p class="prose q-muted">
    {page.status === 404
      ? 'The page you are looking for does not exist or has been moved.'
      : 'Reload the page to retry, or return to the home page or blog.'}
  </p>
  <div class="actions">
    {#if page.status !== 404}
      <Button kind="primary" size="md" onclick={() => location.reload()}>Try again</Button>
    {/if}
    <Button href="/" kind={page.status === 404 ? 'primary' : 'secondary'} size="md">Back to Home</Button>
    <Button href="/blog" kind="secondary" size="md">Read the Blog</Button>
  </div>
</section>

<style lang="postcss">
  .error {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--q-size-4);
    padding-block: var(--q-size-9);
  }

  .code {
    margin: 0;
    font-family: var(--q-font-mono);
    font-size: var(--q-fs-display-2);
    font-weight: 700;
    line-height: 1;
    color: var(--q-accent);
  }

  h1 {
    margin: 0;
    font-size: var(--q-fs-display-1);
    font-weight: 600;
    line-height: var(--q-lh-7);
    letter-spacing: var(--q-tracking-tight);
    color: var(--q-text);
    max-inline-size: 24ch;
    text-wrap: balance;
  }

  .prose {
    margin: 0;
    font-size: var(--q-fs-3);
    line-height: var(--q-lh-3);
    max-inline-size: var(--q-measure);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--q-size-3);
    margin-top: var(--q-size-4);
  }

  @media (max-width: 768px) {
    .error {
      padding-block: var(--q-size-6);
    }

    .actions {
      width: 100%;
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
