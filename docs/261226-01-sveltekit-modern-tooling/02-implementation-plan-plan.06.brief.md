# Brief 06: analytics-consent

- Tier: `code`
- Domain: app. No wiki page owns this work. Location: `apps/www`.
- Dependency: Phase 3, `ui-sections`, and Phase 4, `www-skeleton`.
- Governing Plan: [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 6.

Source text is quoted from [01-sveltekit-modern-tooling.md](01-sveltekit-modern-tooling.md). Grounding: `quantm/web` at `1196ea5` and rexun ADR-00212.

## Problem

"The old site loads GA4 on every page unless debug mode is on." The lifted site must load it only after the visitor consents, and must do nothing when no measurement ID is configured. Phase 3 lifted the header and the hero without their `gtag` calls. The app now owns those two events.

## Appetite

One phase. One consent banner, one GA integration, one optional environment variable, two events.

## Solution

### Gate analytics on consent

- Proposed, "following rexun ADR-00212": "a consent banner on public pages, gtag.js injected only after the visitor accepts, and the measurement ID in an optional `PUBLIC_GA_ID`. An unset ID turns every analytics path into a no-op."

### Lift the GA code

- "Google Analytics: GA component and `gtag.ts`, behind a consent banner." Source: `packages/shared/vendors/google/GoogleAnalytics.svelte` and `gtag.ts` in `quantm/web` at `1196ea5`.
- What the old component does: it renders a `<script async>` for `googletagmanager.com/gtag/js` in `<svelte:head>` after mount, and on load calls `gtag('js', …)` and `gtag('config', id)`.
- What is not carried:
  - The old ID is `PUBLIC_GOOGLE__ANALYTICS__TRACKING_ID` read from `$env/static/public`. `PUBLIC_GA_ID` replaces it.
  - The `debug` switch (`PUBLIC_DEBUG`) that turned GA off. The consent gate replaces it.
  - The old site has no consent banner. The banner is new work.
  - `GoogleRecaptcha` and `recaptcha.ts`. They are "Not lifted".

### Restore the two events from the app

- The old calls: `gtag('event', 'social_click', …)` in `header.svelte`, and `gtag('event', 'banner_click', …)` twice in `hero.svelte`.
- "Dependencies run from the app to the library only." `libs/ui` stays free of `gtag`. The app sends both events.
- `lead_capture` belonged to the waitlist form and is not carried.

### Place the integration in the app

- "Pages, layouts, content and integrations belong to the app."
- Keep the runtime serverless: "nothing on the site needs a server at runtime."
- Settle the API change the lifted code meets: "SvelteKit 2 to 3".

### Done when

- Phase 4's gate is green again: `nx run-many -t check,lint,format` passes on both projects, and `apps/loop` builds, lints and type checks as before.
- With `PUBLIC_GA_ID` unset, no analytics script loads and no call to GA is made.
- With `PUBLIC_GA_ID` set, no analytics script loads before acceptance.
- After acceptance, gtag.js loads.
- `social_click` and `banner_click` are sent from files under `apps/www/src` only.
- No file under `libs/ui` references `gtag`.

## Rabbit holes

- Loading GA on every page, or on debug mode.
- A consent management platform. The source names a banner only.
- Other vendors from `packages/shared/vendors` that the source does not list as lifted.
- HubSpot and reCAPTCHA.
- Server endpoints and a non-default adapter.
- The error-report filter of rexun ADR-00212. It belongs to rexun's error pipe, which this site does not have.
- Pages, layouts, routes and head tags (Phase 5). This phase adds no route.
- ESLint and Prettier.
- Tests and tooling the source does not name.

## No-gos

- Phase 5 runs independently of this phase and owns pages, layouts, routes and head tags. Do not add a route or change a page's `load`. Mount the banner and the integration on the root layout that Phase 4 provides.
- Phases 2 and 3 own `libs/ui`. Do not add `gtag` to the library to make an event fire.
- Do not change the library edge, `vite.config.ts` or the adapter.
- Do not edit `package.json` by hand.
- Do not lift any row of the source's "Not lifted" table.
