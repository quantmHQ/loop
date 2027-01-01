import { waitlist } from '#lib/fns/waitlist';
import { RECAPTCHA_API_KEY, RECAPTCHA_PROJECT_ID, RESEND_API_KEY, RESEND_AUDIENCE_ID } from '$app/env/private';
import { PUBLIC_RECAPTCHA_SITE_KEY } from '$app/env/public';

import type { RequestHandler } from './$types';

interface Payload {
  email?: unknown;
  full_name?: unknown;
  token?: unknown;
}

interface Assessment {
  tokenProperties?: {
    valid?: boolean;
    action?: string;
  };
  riskAnalysis?: {
    score?: number;
  };
}

type Verdict = 'ok' | 'bot' | 'unavailable';

const ACTION = 'waitlist';
const THRESHOLD = 0.5;
const SENDER = 'Quantm <noreply@breu.io>';

/** Opts out of global prerendering in `+layout.ts` so submissions hit the Node server. */
export const prerender = false;

/**
 * Evaluates a reCAPTCHA Enterprise assessment over REST instead of the GCP SDK
 * to avoid service-account IAM wiring. Distinguishes upstream failures from
 * bot verdicts so callers fail closed (`503`) rather than misreporting outages.
 */
const verify = async (token: string, project: string, key: string, site: string): Promise<Verdict> => {
  const endpoint = `https://recaptchaenterprise.googleapis.com/v1/projects/${encodeURIComponent(project)}/assessments?key=${encodeURIComponent(key)}`;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: {
          token,
          expectedAction: ACTION,
          siteKey: site,
        },
      }),
    });

    if (!res.ok) return 'unavailable';

    const data = (await res.json()) as Assessment;
    const score = data.riskAnalysis?.score;
    const valid =
      data.tokenProperties?.valid === true &&
      data.tokenProperties.action === ACTION &&
      typeof score === 'number' &&
      score >= THRESHOLD;

    return valid ? 'ok' : 'bot';
  } catch {
    return 'unavailable';
  }
};

/**
 * Writes the subscriber to the Resend Audience over raw `fetch` rather than the
 * Resend SDK, keeping zero extra runtime dependencies.
 */
const enroll = async (email: string, name: string, key: string, audience: string): Promise<boolean> => {
  try {
    const res = await fetch(`https://api.resend.com/audiences/${encodeURIComponent(audience)}/contacts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        first_name: name,
        unsubscribed: false,
      }),
    });

    return res.ok;
  } catch {
    return false;
  }
};

/**
 * Sends a best-effort waitlist confirmation email via `breu.io`. Failures are
 * logged and ignored because audience enrollment is the authoritative record.
 */
const notify = async (email: string, key: string): Promise<boolean> => {
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: SENDER,
        to: [email],
        subject: "You're on the Quantm waitlist",
        text: "Thanks for joining the Quantm waitlist. We'll be in touch when early access opens.",
      }),
    });

    return res.ok;
  } catch {
    return false;
  }
};

/**
 * Handles waitlist enrollment for prerendered pages via a dedicated endpoint,
 * coupling captcha verification to submission so clients cannot bypass it.
 *
 * - **Env guard:** Fails closed (`503`) if reCAPTCHA or Resend config is unset.
 * - **Validation:** Runs shared {@link waitlist} rules and requires a captcha token (`400`).
 * - **Captcha gate:** Rejects unavailable upstream (`503`) and sub-threshold scores (`403`).
 * - **Enrollment:** Persists contact to Resend (`502` on error), then notifies best-effort.
 */
export const POST: RequestHandler = async ({ request }) => {
  if (
    !RECAPTCHA_PROJECT_ID ||
    !RECAPTCHA_API_KEY ||
    !PUBLIC_RECAPTCHA_SITE_KEY ||
    !RESEND_API_KEY ||
    !RESEND_AUDIENCE_ID
  ) {
    return Response.json({ error: 'Waitlist is temporarily unavailable.' }, { status: 503 });
  }

  let body: Payload;
  try {
    body = (await request.json()) as Payload;
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const name = typeof body.full_name === 'string' ? body.full_name.trim() : '';
  const token = typeof body.token === 'string' ? body.token.trim() : '';

  const errs = waitlist.validate({ email, full_name: name });
  if (errs.email || errs.full_name) {
    return Response.json({ errors: errs }, { status: 400 });
  }

  if (!token) {
    return Response.json({ error: 'Security verification is required.' }, { status: 400 });
  }

  const verdict = await verify(token, RECAPTCHA_PROJECT_ID, RECAPTCHA_API_KEY, PUBLIC_RECAPTCHA_SITE_KEY);
  if (verdict === 'unavailable') {
    return Response.json({ error: 'Security verification unavailable. Please try again.' }, { status: 503 });
  }
  if (verdict === 'bot') {
    return Response.json({ error: 'Sorry! We suspect that you are not a human.' }, { status: 403 });
  }

  const enrolled = await enroll(email, name, RESEND_API_KEY, RESEND_AUDIENCE_ID);
  if (!enrolled) {
    return Response.json({ error: 'Unable to save your waitlist request. Please try again.' }, { status: 502 });
  }

  const notified = await notify(email, RESEND_API_KEY);
  if (!notified) {
    console.error('Resend confirmation email failed');
  }

  return Response.json({ ok: true });
};
