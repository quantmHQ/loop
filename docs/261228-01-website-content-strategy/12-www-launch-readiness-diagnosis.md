# apps/www launch readiness: captcha, mailing list, and SEO

## Symptom

Three launch surfaces in `apps/www` are unbacked or regressed against the previous `quantm.io` deployment (`../web`): `#join-waitlist` discards submissions, no captcha or Resend integration exists in `apps/www` or `libs/ui`, and the Firebase App Hosting deployment lacks redirects, `/sitemap.xml`, canonical tags, and three previously indexed routes.

## Traced path

### Waitlist form and captcha

`apps/www/src/lib/components/footer.svelte:13-16` intercepts submit with `event.preventDefault()`, validates `email` format client-side, and sends nothing. `libs/ui/src/lib/vendors/google/` exports `GoogleAnalytics` and `gtag`, with no captcha component or client token helper.

`apps/www/src/routes/+layout.ts:3` sets `export const prerender = true` globally. Because `/` compiles to static HTML, a SvelteKit form action (`?/waitlist`) on `+page.server.ts` cannot execute unless `/` opts out of prerendering or submits to a dedicated non-prerendered endpoint.

| Codebase                   | Captcha mechanism                                                                   | Mailing list / email backend                                                | Current state                                                             |
| -------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `apps/www` (current)       | None                                                                                | None                                                                        | `#join-waitlist` validates locally and drops submit                       |
| `../web` (old `quantm.io`) | reCAPTCHA v3 (`api.js`, `/api/recaptcha` `siteverify`)                              | HubSpot Forms API via `+page.server.ts`                                     | Client check ran before submit; HubSpot dropped in ADR-261226-01          |
| `../rexun`                 | GCP IAM `module.permissions.recaptcha.x` (`infra/envs/v0/api.tf:18`)                | None wired (`RESEND__API_KEY` in `locals.tf:55` for API transactional mail) | `apps/website` `waitlist-form.svelte` had no captcha and simulated submit |
| `../double/redux`          | reCAPTCHA Enterprise (`enterprise.js`, `recaptchaenterprise_v1` `CreateAssessment`) | Resend (`RESEND_API_KEY`, `RESEND_SENDER_DOMAIN`, Cloudflare DKIM/MX/SPF)   | Active captcha verification (`score >= 0.5`) and Resend DNS/API config    |

### Firebase App Hosting and redirects

`firebase.json:2-12` configures Firebase App Hosting (`backendId: "www"`, `rootDir: "apps/www"`) against project `quantm-live` (`.firebaserc:3`). `apps/www/vite.config.ts:2, 13-15` uses `@sveltejs/adapter-node`, and `apps/www/apphosting.yaml:11-12` builds `@quantm.io/www` and runs `node build/index.js` on Cloud Run.

Old `quantm/web` ran on Firebase Hosting plus Cloud Functions (`../web/firebase.json`), where `hosting.redirects` lives in `firebase.json`. Firebase App Hosting ignores `firebase.json` `hosting.redirects` and `apphosting.yaml` provides no `redirects` schema; all non-static HTTP requests hit the `@sveltejs/adapter-node` server directly, which currently has no `hooks.server.ts`.

### Old `quantm.io` routes and SEO parity

| Old `quantm.io` surface (`../web`)                    | Current `apps/www` status        | Gap                                                                                                   |
| ----------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `/`                                                   | Present                          | Missing anchor targets `#how-it-works` and `#workflows` linked in `header.svelte` and `footer.svelte` |
| `/blog`, `/blog/golang-channels`, `/blog/golang-sync` | Present                          | Preserved under `(content)/blog` and `src/content/blog/*.svx`                                         |
| `/legal/privacy-policy`                               | Missing                          | Returns 404; previously a full route and linked in footer                                             |
| `/legal/terms-of-service`                             | Missing                          | Returns 404; previously a full route and linked in footer                                             |
| `/consult`                                            | Missing                          | Returns 404; previously `303` redirect to Google Calendar (`ZqN6NiqBm6kfMrYN6`)                       |
| `/sitemap.xml`                                        | Missing                          | Returns 404; previously generated dynamically via `super-sitemap`                                     |
| `/robots.txt`                                         | Present (`static/robots.txt`)    | Missing `Sitemap: https://quantm.io/sitemap.xml` directive                                            |
| Document `<head>` SEO                                 | Partial (`+layout.svelte:31-32`) | Missing `<link rel="canonical">`, OpenGraph (`og:*`), and Twitter card tags                           |
| Error boundary (`+error.svelte`)                      | Missing                          | No `noindex` meta or branded 404 recovery                                                             |
| Host and slash canonicalization                       | Missing                          | No `www.quantm.io` -> `quantm.io` or trailing-slash `301` handling                                    |

## Root cause

`apps/www` was migrated off Firebase Hosting, HubSpot, and reCAPTCHA v3 as a prerendered shell (`ADR-261226-01`), then moved onto Firebase App Hosting (`d4e86a3`) without a server hook, API endpoint, or SEO artifact parity layer.

| Property                                      | Evidence                                   | Effect                                                                                     |
| --------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Global `prerender = true`                     | `routes/+layout.ts:3`                      | Prevents `+page.server.ts` actions on `/` without an explicit server endpoint              |
| No captcha or Resend contract                 | `env.ts:8-13`, `libs/ui/src/lib/vendors/`  | `#join-waitlist` cannot verify humans or persist subscribers                               |
| App Hosting routes to Node server             | `firebase.json:2-12`, `apphosting.yaml:12` | `firebase.json` redirects cannot apply; missing `hooks.server.ts` turns old URLs into 404s |
| Unmigrated legal, consult, and sitemap routes | `src/routes/`, `src/content/`              | Crawlers and existing backlinks hit 404s; `/robots.txt` omits sitemap discovery            |
| Minimal `<head>` in root layout               | `routes/+layout.svelte:29-33`              | Duplicate/host-variant URLs lack canonical and social metadata                             |

## Fix direction

### Captcha in `libs/ui` and `apps/www`

Proposed: move reusable client loading (`GoogleRecaptcha.svelte`) and token execution (`recaptcha.ts`) into `libs/ui/src/lib/vendors/google/`, matching `GoogleAnalytics.svelte`, and verify the token server-side inside the waitlist submission endpoint rather than in a standalone `/api/recaptcha` route. Verifying inside `/api/waitlist` prevents bots from bypassing a separate client-called `/api/recaptcha` check.

Load captcha unconditionally without gating on GA cookie consent, as bot protection is strictly necessary for form submission. Display Google's reCAPTCHA privacy/terms notice beneath the submit button in `footer.svelte` when using invisible verification.

| Option                                           | Client + server surface                                                                            | Trade-off                                                                                                                           |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| reCAPTCHA Enterprise (`../double/redux` pattern) | `enterprise.js?render=` + REST `projects/{id}/assessments` or `@google-cloud/recaptcha-enterprise` | Aligns with `quantm-live` GCP project and `../double` / `../rexun` IAM; needs `RECAPTCHA_PROJECT_ID` and GCP credentials or API key |
| reCAPTCHA v3 (`../web` pattern)                  | `api.js?render=` + `fetch` to `recaptcha/api/siteverify`                                           | Zero GCP SDK/IAM setup beyond `RECAPTCHA_SECRET_KEY`; legacy Google API compared to Enterprise                                      |

### Waitlist via Resend

Proposed: add `apps/www/src/routes/api/waitlist/+server.ts` with `export const prerender = false`, keeping `/` and all `(content)` routes prerendered. On `POST`, validate `{ email, full_name, recaptchaToken }`, verify the captcha score (`>= 0.5`), and write the contact directly to Resend over `fetch` (`https://api.resend.com`), avoiding extra third-party SDK dependencies.

Resend stores waitlist subscribers in an Audience/Segment via `POST /audiences/{id}/contacts` (or `POST /contacts` with segment membership) with `{ email, first_name: full_name, unsubscribed: false }`. Sending a welcome/confirmation email via `POST /emails` is optional and requires verified DKIM (`resend._domainkey`), `send` MX, and SPF DNS records on `quantm.io`; contact ingestion alone does not.

Declare the runtime contract in `apps/www/src/env.ts` and wire secrets in `apps/www/apphosting.yaml`:

- `PUBLIC_RECAPTCHA_SITE_KEY` (`BUILD`, `RUNTIME`)
- `RECAPTCHA_SECRET_KEY` or Enterprise project/API credentials (`RUNTIME` secret via `firebase apphosting:secrets:set`)
- `RESEND_API_KEY` (`RUNTIME` secret via `firebase apphosting:secrets:set`)
- `RESEND_AUDIENCE_ID` (`RUNTIME` env or secret)

### Firebase App Hosting redirects and SEO

Boundary: Firebase App Hosting forwards requests to `@sveltejs/adapter-node`, so `apps/www/src/hooks.server.ts` owns all `301` redirects and host/slash canonicalization before SvelteKit resolves routes or returns 404.

- Host canonicalization: `301` `www.quantm.io` -> `https://quantm.io{pathname}{search}`.
- Trailing-slash canonicalization: `301` `/path/` -> `/path` (excluding `/`) to match SvelteKit's `trailingSlash = 'never'` default.
- Retired-route redirect map: `301` table in `hooks.server.ts` for any unmigrated `quantm.io` paths.
- Sitemap and robots: add prerendered `apps/www/src/routes/sitemap.xml/+server.ts` sourced from `SLUGS` (same registry pattern as `../rexun/apps/website/src/routes/sitemap.xml/+server.ts`) and add `Sitemap: https://quantm.io/sitemap.xml` to `apps/www/static/robots.txt`.
- Head and error tags: add `<link rel="canonical">`, `og:title`, `og:description`, `og:url`, and `twitter:card` in `apps/www/src/routes/+layout.svelte`, and restore `apps/www/src/routes/+error.svelte` with `<meta name="robots" content="noindex" />`.
- Cloud Run warm capacity: `apps/www/apphosting.yaml:4` sets `minInstances: 0`; setting `minInstances: 1` avoids cold starts on `/api/waitlist` and uncached redirect requests at the cost of one always-warm container.

## Open questions

- Captcha flavor and failure mode: use reCAPTCHA Enterprise or standard reCAPTCHA v3, and fail-open (`../web` behavior) or fail-closed if Google's verification API is unreachable?
- Resend scope and validation: write contacts to Resend Audience/Segment only or also send a confirmation email (requires `quantm.io` DKIM/SPF/MX records), and keep the free-provider block (`gmail`, `yahoo`, `outlook`, `hotmail`, `live`) or accept any valid email?
- Missing old routes: restore `/legal/privacy-policy` and `/legal/terms-of-service` under `apps/www/src/content/legal/` (and link them in `footer.svelte`) or `301` them, and keep `/consult` pointing at `https://calendar.app.google/ZqN6NiqBm6kfMrYN6` or `301` it to `/#join-waitlist`?
- Historical URLs: any other indexed `quantm.io` URLs (such as `/about`, `/contact`, `/pricing`, or older blog slugs from Search Console) to add to the `hooks.server.ts` `301` map?
- Cold starts: keep `minInstances: 0` or raise to `1` in `apps/www/apphosting.yaml`?

## References

- `apps/www/src/lib/components/footer.svelte`: lines 13–16, 31–57
- `apps/www/src/routes/+layout.ts`: lines 3–4
- `apps/www/src/routes/+layout.svelte`: lines 29–53
- `apps/www/src/env.ts`: lines 8–13
- `apps/www/apphosting.yaml`: lines 1–28
- `firebase.json`: lines 1–13
- `.firebaserc`: lines 1–5
- `apps/www/vite.config.ts`: lines 2, 13–15
- `apps/www/static/robots.txt`: lines 1–3
- `libs/ui/src/lib/vendors/google/index.ts`: lines 1–3
- Outside the repository: `../web/apps/www/src/components/forms/waitlist/`, `../web/apps/www/src/routes/api/recaptcha/+server.ts`, `../web/apps/www/src/routes/consult/+page.server.ts`, `../web/apps/www/src/routes/legal/`, `../web/apps/www/src/routes/sitemap.xml/+server.ts`, `../web/packages/shared/vendors/google/`; `../double/redux/api/src/common/utils/recaptcha.py`, `../double/redux/api/src/conf/settings/connections.py`, `../double/redux/devops/environments/live/dns.tf`; `../rexun/infra/envs/v0/api.tf`, `../rexun/apps/website/src/routes/sitemap.xml/+server.ts`
