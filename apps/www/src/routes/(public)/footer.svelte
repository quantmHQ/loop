<script module lang="ts">
  import { Button, Field } from '@quantm.io/ui';

  import Logo from './logo.svelte';
</script>

<script lang="ts">
  // Field grammar on the email: validate on blur, clear on edit. The form
  // stays inert (ADR-261226-01) — this is state feedback, not submission.
  let email = $state('');
  let err = $state('');

  const check = () => {
    err = email && !/^\S+@\S+\.\S+$/.test(email) ? "That address doesn't parse. Use a name@domain.tld address." : '';
  };
</script>

<footer>
  <div class="content">
    <div class="content-intro">
      <Logo width="232px" />

      <p class="q-body q-muted">
        With durable delivery, you focus on what matters most. <strong>Your customers!</strong>
      </p>
      <p class="q-body q-muted">
        Leave the complexity of distributed systems and cloud to us as we help you achieve
        <strong>high availability</strong> and <strong>high performance</strong>.
      </p>

      <h2 class="q-heading">Join the Waitlist</h2>
      <!-- Inert by design: the HubSpot call and reCAPTCHA were not lifted, so
           the form anchors the layout and never submits. -->
      <!-- the waitlist band: always-dark --q-ink container (--q-r-lg); the
           pinned theme scope re-points tokens for the primitives inside -->
      <form id="join-waitlist" data-theme="dark" onsubmit={event => event.preventDefault()}>
        <fieldset>
          <!-- the form owns aria-describedby: each id must match the helper or
               error its Field renders -->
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
          <!-- the primitive carries no margins; composition owns spacing -->
          <Button type="submit" kind="primary" style="margin-top: var(--q-size-4)">Join the Waitlist!</Button>
        </fieldset>
      </form>
    </div>
  </div>

  <div class="legal">
    <span class="legal-copyright"><strong>&copy; {new Date().getFullYear()} quantm</strong></span>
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

    .content {
      display: flex;
      flex-direction: row;
      gap: var(--q-size-8);
      margin-bottom: var(--q-size-8);
    }

    .content-intro {
      display: flex;
      flex-direction: column;
      gap: var(--q-size-4);
      max-inline-size: var(--q-size-content-3);
    }

    h2 {
      color: var(--q-text);
    }

    form {
      display: flex;
      flex-direction: column;
      gap: var(--q-size-4);

      /* the .q-band grammar */
      padding: var(--q-size-5);
      background-color: var(--q-ink);
      border-radius: var(--q-r-lg);
    }

    fieldset {
      border: none;
      display: flex;
      flex-direction: column;
      gap: var(--q-size-4);
      padding: 0;
    }

    .legal {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: var(--q-size-2) var(--q-size-4);
      justify-content: space-between;
      color: var(--q-text-muted);
      border-top: 1px solid var(--q-border);
    }

    .legal-copyright {
      margin-top: var(--q-size-6);
      font-size: var(--q-fs-1);
      font-weight: 400;
    }
  }

  .gap {
    min-height: var(--q-size-4);
  }
</style>
