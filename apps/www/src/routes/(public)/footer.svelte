<script module lang="ts">
  import Logo from './logo.svelte';
</script>

<footer>
  <div class="content">
    <div class="content-intro">
      <Logo width="232px" />

      <p>
        With durable delivery, you focus on what matters most. <strong>Your customers!</strong>
      </p>
      <p>
        Leave the complexity of distributed systems and cloud to us as we help you achieve
        <strong>high availability</strong> and <strong>high performance</strong>.
      </p>

      <h4>Join the Waitlist!</h4>
      <!-- Inert by design: the HubSpot call and reCAPTCHA were not lifted, so
           the form anchors the layout and never submits. The reCAPTCHA small
           print below is stale copy from the old site. -->
      <form id="join-waitlist" onsubmit={event => event.preventDefault()}>
        <fieldset>
          <div class="field">
            <label for="email">Your Work Email</label>
            <input id="email" name="email" type="email" autocomplete="email" aria-describedby="email-hint" />
            <small id="email-hint" class="hint">Enter your company email.</small>
          </div>
          <div class="field">
            <label for="full_name">Your Name</label>
            <input id="full_name" name="full_name" type="text" autocomplete="name" aria-describedby="name-hint" />
            <small id="name-hint" class="hint">Your full name.</small>
          </div>
          <button type="submit">Join the Waitlist!</button>
        </fieldset>
        <small>
          This site is protected by reCAPTCHA and the Google
          <a href="https://policies.google.com/privacy">Privacy Policy</a>
          and
          <a href="https://policies.google.com/terms">Terms of Service</a> apply.
        </small>
      </form>
    </div>
  </div>

  <div class="legal">
    <span class="legal-copyright"><strong>&copy {new Date().getFullYear()} Quantm</strong>. All rights reserved.</span>
    <div class="legal-links">
      <a href="#">Privacy Policy</a>
      <a href="#">Terms of Service</a>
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

    .content {
      display: flex;
      flex-direction: row;
      gap: var(--q-size-8);
      margin-bottom: var(--q-size-8);

      p {
        font-size: var(--q-fs-3);
        font-weight: 400;
        color: var(--q-text-muted);
      }
    }

    .content-intro {
      display: flex;
      flex-direction: column;
      gap: var(--q-size-4);
      max-inline-size: var(--q-size-content-3);
    }

    h4 {
      font-size: var(--q-fs-5);
      line-height: var(--q-lh-5);
      font-weight: 500;
      color: var(--q-text);
    }

    form {
      display: flex;
      flex-direction: column;
      gap: var(--q-size-4);

      small {
        max-inline-size: var(--q-measure);
        font-size: var(--q-fs-0);
        font-weight: 400;
        color: var(--q-text-muted);
      }
    }

    fieldset {
      border: none;
      display: flex;
      flex-direction: column;
      gap: var(--q-size-4);
      padding: 0;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: var(--q-size-1);

      label {
        font-size: var(--q-fs-1);
        font-weight: 400;
        color: var(--q-text-muted);
      }

      input {
        color: var(--q-text);
        background-color: var(--q-surface-sunken);
        border: 1px solid var(--q-border-strong);
        font-weight: 400;
        font-size: var(--q-fs-3);
        letter-spacing: var(--q-tracking-normal);
        padding-block: var(--q-size-2);
        padding-inline: var(--q-size-2);
        border-radius: var(--q-r-sm);
      }
    }

    button {
      margin-top: var(--q-size-4);
      background-color: var(--q-accent);
      color: var(--q-text-on-accent);
      border: none;
      text-decoration: none;
      white-space: nowrap;
      transition: border-color 0.25s;
      box-shadow: none;
      text-shadow: none;
      padding: var(--q-size-2) var(--q-size-4);
      border-radius: var(--q-r-md);
      font-weight: 600;
      font-size: var(--q-fs-3);
      line-height: var(--q-lh-2);
      cursor: pointer;

      &:hover {
        background-color: var(--q-accent-hover);
      }
    }

    .legal {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: var(--q-size-2) var(--q-size-4);
      justify-content: space-between;
      color: var(--q-text-muted);
      border-top: 1px solid var(--q-border);

      a {
        display: inline-block;
        margin-left: var(--q-size-2);
        padding: var(--q-size-2) 0;
        text-decoration: underline;
        transition: color 0.3s;
      }
    }

    .legal-copyright {
      margin-top: var(--q-size-6);
      font-size: var(--q-fs-1);
      font-weight: 400;
    }

    .legal-links {
      margin-top: var(--q-size-6);
      font-size: var(--q-fs-1);
      font-weight: 400;
    }
  }

  .gap {
    min-height: var(--q-size-4);
  }
</style>
