# Launch readiness: captcha, waitlist, redirects, and SEO

## What changed

- `apps/www/src/env.ts` — Declared `PUBLIC_RECAPTCHA_SITE_KEY`, `RECAPTCHA_PROJECT_ID`, `RECAPTCHA_API_KEY`, `RESEND_API_KEY`, and `RESEND_AUDIENCE_ID` as optional build-time pass-through variables in `defineEnvVars`.
- `apps/www/apphosting.yaml` — Preserved `minInstances: 0` and wired `BUILD`/`RUNTIME` env and secret bindings for reCAPTCHA Enterprise and Resend.
- `apps/www/src/lib/components/recaptcha.svelte` — Added client-only `<svelte:head>` script injector for Google reCAPTCHA Enterprise (`enterprise.js?render=`).
- `apps/www/src/lib/fns/recaptcha.ts` — Added fail-closed `recaptcha(key, action)` token executor wrapping `window.grecaptcha.enterprise`.
- `apps/www/src/lib/fns/waitlist.ts` — Added shared `waitlist.check` and `waitlist.validate` rules enforcing work-email format (excluding free providers) and `full_name` length bounds.
- `apps/www/src/routes/api/waitlist/+server.ts` — Added `prerender = false` `POST` endpoint that fails closed on missing env or reCAPTCHA Enterprise verification (`score >= 0.5`, `action === 'waitlist'`), enrolls contacts into Resend Audience, and sends confirmation mail from `Quantm <noreply@breu.io>`.
- `apps/www/src/lib/components/footer.svelte` — Bound `full_name`, wired validation, reCAPTCHA Enterprise token execution, `/api/waitlist` submission, feedback states, Google reCAPTCHA notice, `lead_capture` `gtag` event, and footer links to `/about`, `/blog`, `/legal/privacy-policy`, and `/legal/terms-of-service`.
- `apps/www/src/routes/+layout.svelte` — Loaded `<Recaptcha>` unconditionally when `PUBLIC_RECAPTCHA_SITE_KEY` is set and emitted `<link rel="canonical">`, OpenGraph, and Twitter card tags guarded by `!page.error`.
- `apps/www/src/routes/+error.svelte` — Added error boundary with `<meta name="robots" content="noindex" />`, status messaging, and `@quantm.io/ui` `<Button>` links to `/` and `/blog`.
- `apps/www/src/hooks.server.ts` — Added Node server hook performing `301` redirects for `www.quantm.io` host canonicalization, trailing-slash removal, and `/privacy` and `/terms` aliases.
- `apps/www/src/routes/consult/+page.server.ts` — Added `prerender = false` load returning `303` redirect to Google Calendar (`https://calendar.app.google/ZqN6NiqBm6kfMrYN6`).
- `apps/www/src/content/about.svx` — Added `/about` page sourced from `README.md` why-Quantm-was-built prose.
- `apps/www/src/content/legal/privacy-policy.svx` — Restored Privacy Policy page under `(content)/[...slug]`.
- `apps/www/src/content/legal/terms-of-service.svx` — Restored Terms of Service page under `(content)/[...slug]`.
- `apps/www/src/routes/sitemap.xml/+server.ts` — Added prerendered XML sitemap covering `/`, `/blog`, and all live `SLUGS` entries.
- `apps/www/static/robots.txt` — Added `Sitemap: https://quantm.io/sitemap.xml`.

## Decisions

- Boundary: Kept all captcha components, helpers, and validation inside `apps/www` using existing `@quantm.io/ui` exports (`Button`, `Field`, `Logo`, `gtag`) to preserve single-domain scoping.
- Choice: Called reCAPTCHA Enterprise REST `assessments` and Resend REST endpoints directly via `fetch` instead of adding `@google-cloud/recaptcha-enterprise`, `resend`, or `super-sitemap` packages.
- Choice: Split Resend persistence (`enroll`) and confirmation email (`notify`) in `apps/www/src/routes/api/waitlist/+server.ts`; `enroll` failure returns `502`, while `notify` failure logs without discarding a saved waitlist contact.
- Choice: Imported `Handle` from `@sveltejs/kit/hooks` (SvelteKit 3.x module layout) and moved `event.url.search` reads inside each `redirect(301, ...)` branch in `apps/www/src/hooks.server.ts` so prerendered pages never trigger `url_search_unavailable_prerender`.
- Choice: Added `/about` (`README.md`), `/legal/privacy-policy`, and `/legal/terms-of-service` under `apps/www/src/content/` with `kind: record` so they enter `SLUGS`, prerendering, and `/sitemap.xml` automatically without editing `content.css`.
