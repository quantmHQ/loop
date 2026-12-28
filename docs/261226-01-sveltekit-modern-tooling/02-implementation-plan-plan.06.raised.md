# 02-implementation-plan-plan.06.brief — raised

## Boundary

Measured against [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 6.

- Tier: `code`. Domain: app. No wiki page owns this work. Location: `apps/www`.
- Depends on Phase 3, `ui-sections`, and Phase 4, `www-skeleton`. Phase 5 is independent: this phase assumes no page, route, `load` or head tag from Phase 5.
- In scope: one consent banner, one GA integration, the optional `PUBLIC_GA_ID`, the `social_click` and `banner_click` events, all mounted on the root layout that Phase 4 provides.
- Owned by other phases: every file under `libs/ui` (Phases 2 and 3); the library edge, `vite.config.ts` and the adapter (Phase 4); pages, layouts, routes and head tags (Phase 5).
- The ceiling is the two groups below. The raise adds no endpoint, no dependency, no test runner and no vendor.

### Rabbit holes

- Loading GA on every page, or on debug mode.
- A consent management platform. The source names a banner only.
- Other vendors from `packages/shared/vendors` that the source does not list as lifted.
- HubSpot and reCAPTCHA.
- Server endpoints and a non-default adapter.
- The error-report filter of rexun ADR-00212. It belongs to rexun's error pipe, which this site does not have.
- Pages, layouts, routes and head tags (Phase 5). This phase adds no route.
- ESLint and Prettier.
- Tests and tooling the source does not name.

### No-gos

- Phase 5 runs independently of this phase and owns pages, layouts, routes and head tags. Do not add a route or change a page's `load`. Mount the banner and the integration on the root layout that Phase 4 provides.
- Phases 2 and 3 own `libs/ui`. Do not add `gtag` to the library to make an event fire.
- Do not change the library edge, `vite.config.ts` or the adapter.
- Do not edit `package.json` by hand.
- Do not lift any row of the source's "Not lifted" table.

Material the worker fetches; this document asserts none of it:

- `packages/shared/vendors/google/GoogleAnalytics.svelte` and `gtag.ts` in the old app at `1196ea5`.
- The arguments of `gtag('event', 'social_click', …)` in the old `header.svelte` and of the two `gtag('event', 'banner_click', …)` calls in the old `hero.svelte`.
- The props that the Phase 3 exports of header and hero accept, read from `libs/ui`.
- The installed SvelteKit API for an optional public environment variable.
- rexun ADR-00212, the consent pattern the brief cites.

## Goal

Let a visitor read quantm.io with zero bytes sent to Google until they say yes, and count the two clicks the lifted sections used to count.

## Success

- With `PUBLIC_GA_ID` unset, the page makes no request to Google, defines no `gtag`, shows no banner and sends no event (Rung 1, Unset ID).
- With `PUBLIC_GA_ID` set, a visitor who has not accepted makes no request to Google; after acceptance gtag.js loads once with that ID (Rung 1, Acceptance first).
- Each social link and each banner link of the lifted sections sends its event from a file under `apps/www/src`, with the old arguments (Rung 2, Events from the app).
- No file under `libs/ui` references `gtag`; nothing outside `apps/www/src` changes (Rung 2, Clean edge).
- Phase 4's gate is green again: `nx run-many -t check,lint,format` passes on both projects, and `apps/loop` builds, lints and type checks as before. The standing bench runs this gate; this phase adds no step for it.

## Ladder

### Rung 1 — Send nothing before consent

Done better means the promise is read from the wire, not from the code. The old site read a `debug` flag; this phase proves the gate from the requests the page makes and from the `gtag` global, in every state a visitor can be in.

Raw material: the requests a page of `@quantm.io/www` makes, and the calls on the `gtag` global, in each of four visitor states: ID unset; ID set and no answer; ID set and accepted; ID set and refused. Load-bearing assumption: gtag.js is requested from `googletagmanager.com` for any well-formed ID, so a synthetic ID proves the path and no real measurement ID is needed. Target treated as reasonable: zero bytes to Google before acceptance, in every state, including after a refused visitor navigates. The new signal is the refusal state; the brief names only unset, before and after acceptance.

#### Unset ID

##### Owner

`agent`

##### Lifetime

`durable` — it holds for every later change to the app.

##### Check

Build and serve `@quantm.io/www` with `PUBLIC_GA_ID` unset. Read the built page and observe the requests it makes on load and after a client-side navigation. Observe whether a `gtag` global exists. Click a social link and a banner link of the lifted sections.

##### Green

No request goes to `googletagmanager.com` or `google-analytics.com`. No `gtag` global is defined. No banner renders. The clicks send nothing and raise no error.

##### Red

Any request to Google, any `gtag` global, or any banner with the ID unset. This is a circuit breaker.

##### Judge

Privacy compliance auditor. One judge per build, reading only the served page's requests and globals.

#### Acceptance first

##### Owner

`agent`

##### Lifetime

`durable` — it is the consent gate for every later change to the app.

##### Check

Serve `@quantm.io/www` with a synthetic `PUBLIC_GA_ID`. As a fresh visitor, observe the requests on load and the `gtag` global before any answer. Accept. Observe the requests and the `gtag` calls that follow. Navigate within the app and observe whether a second gtag.js request follows. Repeat as a fresh visitor who refuses, then reload and navigate.

##### Green

Before acceptance: the banner shows, no request goes to Google, no `gtag` global exists. After acceptance: exactly one request for `gtag/js` that carries the ID, then a `config` call with that ID. Client-side navigation adds no second request. After refusal, on reload and navigation, no request goes to Google.

##### Red

Any request to Google before acceptance or after refusal. A gtag.js request that carries no ID or a different ID. A second gtag.js request on navigation. This is a circuit breaker.

##### Judge

Privacy compliance auditor. One judge per build, reading only the served page's requests and `gtag` calls.

### Rung 2 — Count the two clicks from the app

Done better means the lifted sections lose nothing the old site measured, and the library stays ignorant of analytics. The event names and arguments are compared with the old call sites, not recalled.

Raw material: the three old `gtag('event', …)` calls, the `gtag` calls observed on each click, and the file tree of both projects. Load-bearing assumption: the Phase 3 exports of header and hero let the app observe the click on each social link and each banner link. If they do not, the gap belongs to Phase 3.

#### Events from the app

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

With the ID set and consent accepted, click each social link in the header and each banner link in the hero. Observe each `gtag` call. Compare the event name and arguments with the three old call sites. With the ID unset, click the same links again.

##### Green

Each click sends one event: `social_click` for each social link, `banner_click` for each banner link. The arguments equal the old call sites'. With the ID unset the clicks send nothing and raise no error.

##### Red

A link sends no event, sends the wrong name or different arguments, or raises an error with the ID unset. This is a circuit breaker.

##### Judge

Web analyst. One judge, reading only the observed `gtag` calls and the three old call sites.

#### Clean edge

##### Owner

`agent`

##### Lifetime

`durable` — it guards the plan's rule "Dependencies run from the app to the library only."

##### Check

Search all files under `libs/ui` for `gtag`, `GoogleAnalytics` and a consent banner. Search all files under `apps/www` for `PUBLIC_GOOGLE__ANALYTICS__TRACKING_ID`, `PUBLIC_DEBUG`, `recaptcha`, `hubspot`, `lead_capture`. Observe whether any route file was added and whether `vite.config.ts`, the adapter and `libs/ui` differ from the state before this phase.

##### Green

Every search is empty. No route file was added. `vite.config.ts`, the adapter and `libs/ui` are unchanged. Every analytics file sits under `apps/www/src`.

##### Red

Any hit, any new route file, or any change to `vite.config.ts`, the adapter or `libs/ui`. This is a circuit breaker.

##### Judge

Migration auditor. One judge, spawned after the last move, reading only `libs/ui`, `apps/www` and the change set.

## Order

### Move 1 — Gate on Phases 3 and 4

Confirm Phase 4 landed: `@quantm.io/www` has a root layout and its gate is green. Confirm Phase 3 exports header and hero. Read the props those exports accept. Stop if they do not let the app observe the click on a social link or a banner link; the gap goes back to Phase 3 and carries the Red of Clean edge.

### Move 2 — Settle the API change and the two decisions

Read the old GA component, `gtag.ts` and the three old event calls. Read the installed SvelteKit API for an optional public environment variable. Decide the smallest change that keeps the lifted code's behavior. Decide whether consent persists across visits; a refusal must hold across reload either way. Stop and report if the installed API cannot express an unset public variable; this carries the Red of Unset ID.

### Move 3 — Lift the GA code into the app

Start when Move 2 leaves the environment variable expressible. Lift `gtag.ts` and the GA component into `apps/www/src` with `PUBLIC_GA_ID`. Carry no `debug` switch. Stop if a lifted file needs an import on the "Not lifted" table; this carries the Red of Clean edge.

### Move 4 — Gate the script on the banner

Mount the banner and the GA component on the root layout, within the No-gos of the Boundary. An unset ID shows no banner and mounts no GA code.

### Move 5 — Send the two events from the app

Start when the script is gated. Send `social_click` and `banner_click` from files under `apps/www/src` on the clicks Move 1 identified. Add nothing to `libs/ui`.

### Move 6 — Verify from the wire

Run the judge of Unset ID on a build with the ID unset. Run the judge of Acceptance first on a build with a synthetic ID. Run the judge of Events from the app. Run the judge of Clean edge. A Red stops the phase and names its criterion. The standing bench closes the gate.

## Crew

### Privacy compliance auditor

Question: does a visitor send anything to Google before saying yes? Evidence: the requests and `gtag` globals in the four visitor states, with a synthetic ID standing in for a real one. No conflict. Owns Unset ID and Acceptance first.

### Web analyst

Question: does the lift lose a measurement the old site had? Evidence: the `gtag` call on each click against the three old call sites. No conflict. Owns Events from the app.

### Migration auditor

Question: did the lift carry the GA code and only that, inside the app? Evidence: the forbidden-reference searches over both projects and the change set outside `apps/www/src`. No conflict. Owns Clean edge.
