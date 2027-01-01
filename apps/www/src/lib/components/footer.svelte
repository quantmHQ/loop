<script module lang="ts">
  import { Button, Field, Logo, gtag } from '@quantm.io/ui';

  import { recaptcha } from '#lib/fns/recaptcha';
  import { type WaitlistErrors, waitlist } from '#lib/fns/waitlist';
  import { PUBLIC_RECAPTCHA_SITE_KEY } from '$app/env/public';
</script>

<script lang="ts">
  /**
   * Renders the site footer and `#join-waitlist` capture form.
   *
   * Submits over `fetch` to `POST /api/waitlist` rather than a SvelteKit form
   * action because `/` is prerendered (`+layout.ts`). Executes reCAPTCHA
   * Enterprise on submit (failing closed when `PUBLIC_RECAPTCHA_SITE_KEY` is
   * unset) and displays Google's required privacy/terms notice in place of a
   * visible badge.
   *
   * Props: none.
   * Non-goals: manages no reCAPTCHA script loading (owned by `+layout.svelte`).
   */
  interface Errors {
    email?: string;
    name?: string;
    form?: string;
  }

  interface ResponseBody {
    error?: string;
    errors?: WaitlistErrors;
  }

  // Reactivity: field errors validate on blur and clear on input; err.form clears
  // on the next submit. `done` is terminal for this component mount.
  let email = $state('');
  let name = $state('');
  let err = $state<Errors>({});
  let busy = $state(false);
  let done = $state(false);

  const validate = (target: 'email' | 'name') => {
    if (target === 'email') err.email = waitlist.check('email', email);
    else err.name = waitlist.check('full_name', name);
  };

  const onsubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    const errs = waitlist.validate({ email, full_name: name });
    err.email = errs.email;
    err.name = errs.full_name;
    err.form = undefined;
    if (err.email || err.name) return;

    if (!PUBLIC_RECAPTCHA_SITE_KEY) {
      err.form = 'Security verification unavailable. Please try again.';
      return;
    }

    busy = true;
    try {
      const token = await recaptcha(PUBLIC_RECAPTCHA_SITE_KEY, 'waitlist');
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), full_name: name.trim(), token }),
      });
      const body = (await res.json().catch(() => ({}))) as ResponseBody;

      if (!res.ok) {
        if (body.errors?.email) err.email = body.errors.email;
        if (body.errors?.full_name) err.name = body.errors.full_name;
        err.form = body.error ?? (!body.errors ? 'Something went wrong. Please try again.' : undefined);
        return;
      }

      done = true;
      // Fire conversion only after server enrollment succeeds so bot/validation failures never count.
      gtag('event', 'lead_capture', {
        event_label: 'form__waitlist',
        value: 1,
      });
    } catch {
      // Defect: wraps both recaptcha() and fetch('/api/waitlist'), so network errors report as captcha unavailability.
      err.form = 'Security verification unavailable. Please try again.';
    } finally {
      busy = false;
    }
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

      {#if done}
        <p class="success" role="status">Thank you for your interest. We will be in touch!</p>
      {:else}
        <form id="join-waitlist" {onsubmit} novalidate>
          <fieldset disabled={busy}>
            <Field label="Your Work Email" helper="Enter your company email." error={err.email}>
              <Field.Input
                id="email"
                name="email"
                type="email"
                autocomplete="email"
                bind:value={email}
                invalid={Boolean(err.email)}
                aria-describedby={err.email ? 'your-work-email-error' : 'your-work-email-helper'}
                onblur={() => validate('email')}
                oninput={() => (err.email = undefined)}
              />
            </Field>
            <Field label="Your Name" helper="Your full name." error={err.name}>
              <Field.Input
                id="full_name"
                name="full_name"
                type="text"
                autocomplete="name"
                bind:value={name}
                invalid={Boolean(err.name)}
                aria-describedby={err.name ? 'your-name-error' : 'your-name-helper'}
                onblur={() => validate('name')}
                oninput={() => (err.name = undefined)}
              />
            </Field>
            {#if err.form}
              <p class="error" role="alert">{err.form}</p>
            {/if}
            <Button type="submit" kind="primary" size="md" disabled={busy}>
              {busy ? 'Joining...' : 'Join the Waitlist!'}
            </Button>
          </fieldset>
          <p class="notice q-muted">
            This site is protected by reCAPTCHA and the Google
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>
            and
            <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">Terms of Service</a>
            apply.
          </p>
        </form>
      {/if}
    </div>

    <nav aria-label="Footer">
      <div class="group">
        <span class="q-label">Product</span>
        <ul>
          <li><a href="/#how-it-works">How it works</a></li>
          <li><a href="/#workflows">Workflows</a></li>
          <li><a href="/flight-record">Flight record</a></li>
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
    <span class="copyright"><strong>&copy; {new Date().getFullYear()} quantm</strong></span>
    <div class="links">
      <a href="/legal/privacy-policy">Privacy Policy</a>
      <a href="/legal/terms-of-service">Terms of Service</a>
    </div>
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
    gap: var(--q-size-3);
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

  .success {
    margin: var(--q-size-2) 0 0;
    padding: var(--q-size-3) var(--q-size-4);
    border-radius: var(--q-r-md);
    background-color: var(--q-status-success-bg);
    border: 1px solid var(--q-status-success-hover);
    color: var(--q-status-success-text);
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-2);
  }

  .error {
    margin: 0;
    color: var(--q-error);
    font-size: var(--q-fs-1);
    line-height: var(--q-lh-1);
  }

  .notice {
    margin: 0;
    font-size: var(--q-fs-0);
    line-height: var(--q-lh-1);
  }

  .notice a {
    color: var(--q-text-muted);
    text-decoration: underline;
  }

  .notice a:hover {
    color: var(--q-text);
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

  .links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--q-size-4);
    font-size: var(--q-fs-1);
  }

  .links a {
    display: inline-flex;
    align-items: center;
    min-height: var(--q-control-h-sm);
    color: var(--q-text-muted);
  }

  .links a:hover {
    color: var(--q-text);
  }

  .gap {
    min-height: var(--q-size-4);
  }
</style>
