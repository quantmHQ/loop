<script module lang="ts">
  import { Button, Field, Logo } from '@quantm.io/ui';
</script>

<script lang="ts">
  let email = $state('');
  let err = $state('');

  const check = () => {
    err = email && !/^\S+@\S+\.\S+$/.test(email) ? "That address doesn't parse. Use a name@domain.tld address." : '';
  };

  const onsubmit = (event: SubmitEvent) => {
    event.preventDefault();
    check();
  };
</script>

<footer>
  <div class="content">
    <div class="intro">
      <Logo width="232px" />

      <p class="q-lead">
        <strong>Build workflows visually.<br />Run across every harness.</strong>
      </p>
      <p class="q-body q-muted">
        Start in your terminal today, or sign up for early access to the visual builder and multi-harness runs.
      </p>

      <form id="join-waitlist" {onsubmit}>
        <fieldset>
          <Field label="Your Work Email" helper="Enter your company email." error={err || undefined}>
            <Field.Input
              id="email"
              name="email"
              type="email"
              autocomplete="email"
              bind:value={email}
              invalid={Boolean(err)}
              aria-describedby={err ? 'your-work-email-error' : 'your-work-email-helper'}
              onblur={check}
              oninput={() => (err = '')}
            />
          </Field>
          <Field label="Your Name" helper="Your full name.">
            <Field.Input
              id="full_name"
              name="full_name"
              type="text"
              autocomplete="name"
              aria-describedby="your-name-helper"
            />
          </Field>
          <Button type="submit" kind="primary" size="md">Join the Waitlist!</Button>
        </fieldset>
      </form>
    </div>

    <nav aria-label="Footer">
      <div class="group">
        <span class="q-label">Product</span>
        <ul>
          <li><a href="/#how-it-works">How it works</a></li>
          <li><a href="/#workflows">Workflows</a></li>
          <li><a href="/flight-record">Flight record</a></li>
          <li><a href="/get-started">Docs</a></li>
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
    <span class="copyright"><strong>&copy; {new Date().getFullYear()} quantm</strong></span>
  </div>
</footer>

<div class="gap"></div>

<style lang="postcss">
  footer {
    display: flex;
    flex-direction: column;
    background-color: var(--q-surface);
    padding: var(--q-size-6);
    border-radius: var(--q-r-md);
    margin-top: var(--q-space-xl);
  }

  .content {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--q-size-8);
    margin-bottom: var(--q-size-8);
  }

  @media (max-width: 768px) {
    .content {
      flex-direction: column;
    }
  }

  .intro {
    display: flex;
    flex-direction: column;
    gap: var(--q-size-4);
    max-inline-size: var(--q-size-content-3);
    width: 100%;
  }

  .intro strong {
    color: var(--q-text);
  }

  form {
    display: flex;
    flex-direction: column;
    gap: var(--q-size-4);
    margin-top: var(--q-size-2);
  }

  fieldset {
    border: none;
    display: flex;
    flex-direction: column;
    gap: var(--q-size-4);
    padding: 0;
    margin: 0;
  }

  fieldset :global(.q-btn) {
    width: 100%;
  }

  nav {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: var(--q-size-8);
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
  }

  li a:hover {
    color: var(--q-text);
  }

  .legal {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--q-size-2) var(--q-size-4);
    justify-content: space-between;
    padding-top: var(--q-size-4);
    color: var(--q-text-muted);
    border-top: 1px solid var(--q-border);
  }

  .copyright {
    font-size: var(--q-fs-1);
    font-weight: 400;
  }

  .gap {
    min-height: var(--q-size-4);
  }
</style>
