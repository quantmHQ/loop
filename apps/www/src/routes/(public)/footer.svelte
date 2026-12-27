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
    background-color: var(--surface-2);
    padding: var(--size-6);
    border-radius: var(--size-2);

    .content {
      display: flex;
      flex-direction: row;
      gap: var(--size-8);
      margin-bottom: var(--size-8);

      p {
        font-size: var(--font-size-1);
        font-weight: var(--font-weight-4);
        color: var(--text-2);
      }
    }

    .content-intro {
      display: flex;
      flex-direction: column;
      gap: var(--size-4);
      max-inline-size: var(--size-content-3);
    }

    h4 {
      font-weight: var(--font-weight-5);
      color: var(--text-1);
    }

    form {
      display: flex;
      flex-direction: column;
      gap: var(--size-4);

      small {
        max-inline-size: var(--size-content-4);
        min-inline-size: var(--size-content-4);
        font-size: var(--font-size-00);
        font-weight: var(--font-weight-4);
        color: var(--text-2);
      }
    }

    fieldset {
      border: none;
      display: flex;
      flex-direction: column;
      gap: var(--size-4);
      padding: 0;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: var(--size-1);

      label {
        font-size: var(--font-size-0);
        font-weight: var(--font-weight-4);
        color: var(--text-2);
      }

      input {
        color: var(--text-1);
        background-color: var(--surface-2);
        border: 1px solid var(--border-hover);
        font-weight: var(--font-weight-4);
        font-size: var(--font-size-1);
        letter-spacing: var(--font-letterspacing-1);
        padding-block: var(--size-2);
      }
    }

    button {
      margin-top: var(--size-4);
      background-color: var(--quantm-green);
      color: var(--quantm-blue);
      border: none;
      text-decoration: none;
      white-space: nowrap;
      transition: border-color 0.25s;
      box-shadow: none;
      text-shadow: none;
    }

    .legal {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      gap: var(--size-2) var(--size-4);
      justify-content: space-between;
      color: var(--text-2);
      border-top: 1px solid var(--border);

      a {
        display: inline-block;
        margin-left: var(--size-2);
        padding: var(--size-2) 0;
        text-decoration: underline;
        transition: color 0.3s;
      }
    }

    .legal-copyright {
      margin-top: var(--size-6);
      font-size: var(--font-size-0);
      font-weight: var(--font-weight-4);
    }

    .legal-links {
      margin-top: var(--size-6);
      font-size: var(--font-size-0);
      font-weight: var(--font-weight-4);
    }
  }

  .gap {
    min-height: var(--size-4);
  }
</style>
