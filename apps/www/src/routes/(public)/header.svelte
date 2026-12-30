<script module lang="ts">
  // Lifted from the old site's shared components. Per the lift's ruling, the
  // section carries no analytics of its own: the social_click calls moved from
  // the library into this app, which owns every gtag path.
  import SiDiscord from '@icons-pack/svelte-simple-icons/icons/SiDiscord';
  import SiGithub from '@icons-pack/svelte-simple-icons/icons/SiGithub';
  import SiX from '@icons-pack/svelte-simple-icons/icons/SiX';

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
    <a href="/">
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
      <SiGithub aria-hidden="true" />
    </a>
    <a
      href="https://discord.gg/wKrQbsw7Tv"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Quantm on Discord"
      onclick={() => social('discord')}
    >
      <SiDiscord aria-hidden="true" />
    </a>
    <a
      href="https://twitter.com/quantmHQ"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Quantm on X (Twitter)"
      onclick={() => social('twitter')}
    >
      <SiX aria-hidden="true" />
    </a>
  </span>
</header>

<style lang="postcss">
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--q-size-8);

    @media (max-width: 768px) {
      flex-wrap: wrap;
      row-gap: 0;
      padding: var(--q-size-3) 0 0;

      .logo a {
        display: inline-block;
        padding-block: var(--q-size-3);
      }
    }

    nav {
      padding-block: var(--q-size-4);
      display: flex;
      justify-content: center;
      flex: 1;

      @media (max-width: 768px) {
        flex: 1 0 100%;
        order: 3;
        justify-content: flex-start;
        padding-block: 0;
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

      @media (max-width: 768px) {
        justify-content: end;

        a {
          display: inline-flex;
          align-items: center;
          padding: var(--q-size-2);
        }
      }
    }
  }
</style>
