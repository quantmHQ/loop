<script module lang="ts">
  // Lifted from the old site's shared components. Per the lift's ruling, the
  // section carries no analytics of its own: the social_click calls moved from
  // the library into this app, which owns every gtag path.
  import { Icon } from '@quantm.io/ui';

  import { gtag } from '../../lib/fns/gtag';
  import Logo from './logo.svelte';
  import SwitchTheme from './switch.svelte';
</script>

<script lang="ts">
  const social = (label: string) => {
    gtag('event', 'social_click', {
      event_label: label,
    });
  };
</script>

<header>
  <strong class="logo">
    <a href="/" aria-label="quantm home">
      <Logo height="32" />
    </a>
  </strong>

  <nav>
    <ul class="navigation">
      <li>
        <a href="/#">About</a>
      </li>
      <li>
        <a href="#join-waitlist">Contact</a>
      </li>
      <li>
        <a href="/blog">Blog</a>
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
      onclick={() => social('github')}
    >
      <Icon name="github" size={24} />
    </a>
    <a
      href="https://discord.gg/wKrQbsw7Tv"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Quantm on Discord"
      onclick={() => social('discord')}
    >
      <Icon name="discord" size={24} />
    </a>
    <a
      href="https://twitter.com/quantmHQ"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Quantm on X (Twitter)"
      onclick={() => social('twitter')}
    >
      <Icon name="x" size={24} />
    </a>
  </span>
</header>

<style lang="postcss">
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--q-size-8);
    min-height: var(--q-size-9);

    .logo {
      display: flex;
      align-items: center;

      a {
        display: inline-flex;
        align-items: center;
      }
    }

    @media (max-width: 768px) {
      flex-wrap: wrap;
      row-gap: 0;
      padding: var(--q-size-3) 0 0;

      .logo a {
        padding-block: var(--q-size-3);
      }
    }

    nav {
      display: flex;
      justify-content: center;
      flex: 1;

      @media (max-width: 768px) {
        flex: 1 0 100%;
        order: 3;
        justify-content: flex-start;
      }
    }

    .navigation {
      display: flex;
      gap: var(--q-size-7);
      margin-block: 0;
      list-style: none;
      padding: 0;

      @media (max-width: 768px) {
        margin: 0;
        gap: var(--q-size-6);
      }

      a {
        display: inline-block;
        padding: var(--q-size-2) 0;

        @media (max-width: 768px) {
          padding: var(--q-size-3) 0;
        }
      }
    }

    a {
      color: inherit;
      text-decoration: none;
    }

    .icons {
      display: flex;
      align-items: center;
      gap: var(--q-size-4);

      a {
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      @media (max-width: 768px) {
        justify-content: end;

        a {
          min-width: 44px;
          min-height: 44px;
          padding: var(--q-size-2);
        }
      }
    }
  }
</style>
