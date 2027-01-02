<script module lang="ts">
  import { Icon, Logo, SwitchTheme, gtag } from '@quantm.io/ui';
</script>

<script lang="ts">
  const redirect = (label: string, href: string) => {
    gtag('event', 'header_click', {
      event_label: label,
      link_url: href,
    });
  };

  const social = (label: string, href: string) => {
    gtag('event', 'social_click', {
      event_label: label,
    });
    redirect(label, href);
  };
</script>

<header>
  <strong>
    <a href="/" aria-label="quantm home" onclick={() => redirect('home', '/')}>
      <Logo height="28" />
    </a>
  </strong>

  <nav aria-label="Primary">
    <ul>
      <li>
        <a href="/#how-it-works" onclick={() => redirect('how_it_works', '/#how-it-works')}>How it works</a>
      </li>
      <li>
        <a href="/#workflows" onclick={() => redirect('workflows', '/#workflows')}>Workflows</a>
      </li>
      <li>
        <a href="/all-you-need-is-a-design-document" onclick={() => redirect('flight_record', '/all-you-need-is-a-design-document')}>Flight record</a>
      </li>
      <li>
        <a href="/get-started" onclick={() => redirect('docs', '/get-started')}>Docs</a>
      </li>
    </ul>
  </nav>

  <span class="icons">
    <SwitchTheme />
    <a
      href="https://github.com/quantmHQ"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Quantm on GitHub"
      onclick={() => social('github', 'https://github.com/quantmHQ')}
    >
      <Icon name="github" size={20} />
    </a>
    <a
      href="https://discord.gg/wKrQbsw7Tv"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Quantm on Discord"
      onclick={() => social('discord', 'https://discord.gg/wKrQbsw7Tv')}
    >
      <Icon name="discord" size={20} />
    </a>
    <a
      href="https://twitter.com/quantmHQ"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Quantm on X (Twitter)"
      onclick={() => social('twitter', 'https://twitter.com/quantmHQ')}
    >
      <Icon name="x" size={20} />
    </a>
  </span>
</header>

<style lang="postcss">
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--q-space-lg);
    min-height: 72px;
    border-bottom: 1px solid var(--q-border);

    strong {
      display: flex;
      align-items: center;

      a {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
      }
    }

    nav {
      display: flex;
      justify-content: flex-start;
      flex: 1;
      padding-left: var(--q-space-xl);
    }

    ul {
      display: flex;
      flex-wrap: wrap;
      gap: var(--q-space-xl);
      margin: 0;
      padding: 0;
      list-style: none;

      a {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        color: var(--q-text-muted);
        font-size: var(--q-fs-1);
        font-weight: 400;
        white-space: nowrap;
        text-decoration: none;

        &:hover {
          color: var(--q-text);
          text-decoration: underline;
          text-decoration-color: var(--q-accent);
          text-decoration-thickness: 2px;
          text-underline-offset: 6px;
        }
      }
    }

    .icons {
      display: flex;
      align-items: center;
      gap: var(--q-space-md);

      a {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 32px;
        min-height: 32px;
        color: var(--q-text-muted);

        &::after {
          content: '';
          position: absolute;
          inset: -6px;
        }

        &:hover {
          color: var(--q-text);
        }
      }
    }

    @media (max-width: 768px) {
      flex-wrap: wrap;
      row-gap: var(--q-space-2xs);
      padding-block: var(--q-space-sm);

      nav {
        flex: 1 0 100%;
        order: 3;
        padding-left: 0;
      }

      ul {
        gap: var(--q-space-md);
      }
    }
  }
</style>
