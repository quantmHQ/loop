<script lang="ts">
  import '@quantm.io/ui/styles';
  import '../app.css';
  // Consent gate for Google Analytics. The contract: GA loads only after the
  // visitor accepts, and an unset PUBLIC_GA_ID makes every analytics path a
  // no-op — the outer {#if} drops the banner with the script, not just the
  // script.
  // consent.init() reads localStorage, which is client-only; during SSR the
  // decision is undefined, so the served HTML carries the banner but never the
  // GA script.
  import { ConsentBanner, GoogleAnalytics, consent, theme } from '@quantm.io/ui';
  import { onMount } from 'svelte';

  import Footer from '#lib/components/footer.svelte';
  import Header from '#lib/components/header.svelte';
  import { PUBLIC_GA_ID } from '$app/env/public';
  import { page } from '$app/state';

  import type { LayoutProps } from './$types';

  const ORIGIN = 'https://quantm.io';

  let { children }: LayoutProps = $props();
  // Strip trailing slashes (except /) against the production origin to match hooks.server.ts canonicalization.
  let canonical = $derived(`${ORIGIN}${page.url.pathname === '/' ? '/' : page.url.pathname.replace(/\/+$/, '')}`);
  let image = $derived(
    typeof page.data.image === 'string' && page.data.image
      ? page.data.image.startsWith('http')
        ? page.data.image
        : `${ORIGIN}${page.data.image}`
      : `${ORIGIN}/og.png`,
  );
  let article = $derived(
    typeof page.data.slug === 'string' &&
      (page.data.slug.startsWith('blog/') || page.data.slug === 'all-you-need-is-a-design-document'),
  );
  let schema = $derived.by(() => {
    const clean = page.url.pathname === '/' ? '' : page.url.pathname.replace(/\/+$/, '');
    const parts = clean.split('/').filter(Boolean);
    const title = String(page.data.title ?? '').replace(/ \| Quantm$/, '');
    const crumbs: Record<string, unknown>[] = [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${ORIGIN}/` },
    ];

    if (parts[0] === 'blog' && parts.length > 1) {
      crumbs.push({ '@type': 'ListItem', position: 2, name: 'Blog', item: `${ORIGIN}/blog` });
    }

    if (parts.length > 0) {
      crumbs.push({
        '@type': 'ListItem',
        position: crumbs.length + 1,
        name: title || parts[parts.length - 1],
        item: canonical,
      });
    }

    const graph: Record<string, unknown>[] = [
      {
        '@type': 'Organization',
        '@id': `${ORIGIN}/#organization`,
        name: 'Quantm',
        url: ORIGIN,
        logo: `${ORIGIN}/favicon.png`,
        sameAs: ['https://github.com/quantmHQ', 'https://discord.gg/wKrQbsw7Tv', 'https://twitter.com/quantmHQ'],
      },
      {
        '@type': 'WebSite',
        '@id': `${ORIGIN}/#website`,
        name: 'Quantm',
        url: ORIGIN,
        publisher: { '@id': `${ORIGIN}/#organization` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs,
      },
    ];

    if (clean === '' || clean === '/get-started') {
      graph.push({
        '@type': 'SoftwareApplication',
        '@id': `${ORIGIN}/#software`,
        name: 'Quantm',
        url: ORIGIN,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'macOS, Linux, Windows',
        description: 'Context engineering workflow engine delivered as an MCP server for long horizon coding agents.',
        publisher: { '@id': `${ORIGIN}/#organization` },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      });
    }

    if (article) {
      const author =
        typeof page.data.author === 'string' && page.data.author
          ? { '@type': 'Person', name: page.data.author }
          : { '@id': `${ORIGIN}/#organization` };

      graph.push({
        '@type': 'Article',
        headline: title,
        description: page.data.description,
        url: canonical,
        image,
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
        author,
        publisher: { '@id': `${ORIGIN}/#organization` },
        ...(typeof page.data.date === 'string' && page.data.date ? { datePublished: page.data.date } : {}),
      });
    }

    return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  });

  onMount(() => {
    consent.init();
    theme.init();
  });
</script>

<svelte:head>
  {#if !page.error}
    <!-- Single writer: every route returns title and description from its load; this is the only place they reach the document. -->
    <!-- Guarded by !page.error so +error.svelte owns the error title and noindex tag without conflicting canonicals. -->
    <title>{page.data.title}</title>
    <meta name="description" content={page.data.description} />
    <meta
      name="author"
      content={typeof page.data.author === 'string' && page.data.author ? page.data.author : 'Quantm'}
    />
    <link rel="canonical" href={canonical} />
    <meta property="og:type" content={article ? 'article' : 'website'} />
    <meta property="og:site_name" content="Quantm" />
    <meta property="og:title" content={page.data.title} />
    <meta property="og:description" content={page.data.description} />
    <meta property="og:url" content={canonical} />
    <meta property="og:image" content={image} />
    {#if !page.data.image}
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
    {/if}
    <meta property="og:image:alt" content={page.data.title} />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content={page.data.title} />
    <meta name="twitter:description" content={page.data.description} />
    <meta name="twitter:image" content={image} />
    <svelte:element this={'script'} type="application/ld+json">{schema}</svelte:element>
  {/if}
</svelte:head>

<div class="layout">
  <a class="skip" href="#main">Skip to content</a>

  <Header />

  <main id="main">
    {@render children()}
  </main>

  <Footer />
</div>

{#if PUBLIC_GA_ID}
  {#if consent.decision === 'accepted'}
    <GoogleAnalytics id={PUBLIC_GA_ID} />
  {:else if consent.decision === undefined}
    <ConsentBanner />
  {/if}
{/if}

<style lang="postcss">
  /* Layout shell styles live in app.css so container, gutter, and grid stay on the token scale. */
</style>
