<script module lang="ts">
  import { Button, Logo, gtag } from '@quantm.io/ui';
</script>

<script lang="ts">
  const consult = () => {
    gtag('event', 'banner_click', {
      event_label: 'footer_consult',
      value: 1,
    });
  };
</script>

<footer>
  <div class="content">
    <div class="intro">
      <Logo width="200px" />

      <p class="q-lead">
        <strong>Need Cross-Harness Workflows &amp; Multi-Repo Memory?</strong>
      </p>
      <p class="desc">
        Join the Quantm Cloud waitlist for a GUI to build and debug workflows, shared team knowledge graphs across
        repositories, and loops where Claude and Gemini work together across harnesses.
      </p>

      <div class="actions">
        <Button kind="primary" size="lg" href="/consult" rel="external" onclick={consult}>
          Scale Across Repos &amp; Harnesses
        </Button>
      </div>
    </div>

    <nav aria-label="Footer">
      <div class="group">
        <span class="q-label">Product</span>
        <ul>
          <li><a href="/#how-it-works">How it works</a></li>
          <li><a href="/#workflows">Workflows</a></li>
          <li><a href="/all-you-need-is-a-design-document">Flight record</a></li>
          <li><a href="/get-started">Docs</a></li>
          <li><a href="/blog">Blog</a></li>
          <li><a href="/about">About</a></li>
        </ul>
      </div>
      <div class="group">
        <span class="q-label">Community</span>
        <ul>
          <li><a href="https://github.com/quantmHQ" target="_blank" rel="noopener noreferrer">GitHub</a></li>
          <li><a href="https://discord.gg/wKrQbsw7Tv" target="_blank" rel="noopener noreferrer">Discord</a></li>
          <li><a href="https://twitter.com/quantmHQ" target="_blank" rel="noopener noreferrer">X</a></li>
        </ul>
      </div>
    </nav>
  </div>

  <div class="legal">
    <span class="copy">&copy; {new Date().getFullYear()} quantm</span>
    <div class="links">
      <a href="/legal/privacy-policy">Privacy Policy</a>
      <a href="/legal/terms-of-service">Terms of Service</a>
    </div>
  </div>
</footer>

<style lang="postcss">
  footer {
    display: flex;
    flex-direction: column;
    margin-top: var(--q-section-s);
    padding-block: var(--q-space-2xl) var(--q-space-xl);
    border-top: 1px solid var(--q-border);
  }

  .content {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--q-space-2xl);
    margin-bottom: var(--q-space-2xl);

    @media (max-width: 768px) {
      flex-direction: column;
    }
  }

  .intro {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--q-space-md);
    max-inline-size: 32rem;
    width: 100%;

    strong {
      color: var(--q-text);
    }
  }

  .desc {
    color: var(--q-text-muted);
  }

  .actions {
    margin-top: var(--q-space-xs);
  }

  nav {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: var(--q-space-2xl);
  }

  .group {
    display: flex;
    flex-direction: column;
    gap: var(--q-space-sm);
    min-width: 10rem;
  }

  ul {
    display: flex;
    flex-direction: column;
    gap: var(--q-space-xs);
    list-style: none;
    padding: 0;
    margin: 0;
  }

  li a {
    display: inline-flex;
    align-items: center;
    min-width: var(--q-control-h-xs);
    min-height: var(--q-control-h-sm);
    font-size: var(--q-fs-1);
    color: var(--q-text-muted);

    &:hover {
      color: var(--q-text);
    }
  }

  .legal {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--q-space-xs) var(--q-space-md);
    justify-content: space-between;
    padding-top: var(--q-space-md);
    color: var(--q-text-muted);
    border-top: 1px solid var(--q-border);
  }

  .copy {
    font-size: var(--q-fs-1);
    font-weight: 400;
  }

  .links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--q-space-md);
    font-size: var(--q-fs-1);

    a {
      display: inline-flex;
      align-items: center;
      min-height: var(--q-control-h-sm);
      color: var(--q-text-muted);

      &:hover {
        color: var(--q-text);
      }
    }
  }
</style>
