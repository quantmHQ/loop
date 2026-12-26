# Phase 6: analytics-consent — GA loads only after visitor consent

## What changed

- `apps/www/src/env.ts` — declares `PUBLIC_GA_ID` as a public, optional variable. An unset ID disables every analytics path.
- `apps/www/src/lib/fns/gtag.ts` — lifts `gtag` from the old site. One call pushes one arguments array onto `window.dataLayer`. The `Window.dataLayer` type declaration is new.
- `apps/www/src/lib/stores/consent.svelte.ts` — new consent store. It keeps the visitor's decision in `localStorage` under `consent`. Values: `accepted`, `declined`, or unset.
- `apps/www/src/routes/(public)/google-analytics.svelte` — lifts the GA component from the old site. It sends `consent default` with all four fields denied before the script loads. On script load it sends `js`, `consent update` with `analytics_storage` granted and the other three denied, then `config`.
- `apps/www/src/routes/(public)/consent-banner.svelte` — new consent banner. It shows Accept and Decline buttons while the decision is unset.
- `apps/www/src/routes/(public)/+layout.svelte` — mounts the banner and the GA component on the public group layout, beside the theme wiring. GA mounts only after acceptance. The banner shows only while the decision is unset. An unset ID renders neither.

## What it cost

- The banner uses literal colors, not theme tokens. The app loads no theme in this phase, so token references would not resolve. The theming system re-skins the banner later.

## Decisions

- `social_click` and `banner_click` are not restored. R13 defers the header and the hero out of every phase of this plan, so their call sites do not exist. The events return with the theming system.
- App code uses relative imports, not `$lib`. `svelte-check` 4.8.2 on the TypeScript 7 engine does not resolve `$lib`, and `apps/www/tsconfig.json` declares no mapping. `$app/env/public` resolves through the ambient types that `svelte-kit sync` writes.
- The `src/env.ts` declaration is load-bearing. Without it, `$app/env/public` declares no names, and any import of `PUBLIC_GA_ID` fails typecheck.
- The lift carries no FSL license header. The human instruction "remove all fsl comments" supersedes the dump's lift contract. Lifts from `quantm/web` land without FSL comment blocks.
- `gtag` uses one rest-parameter signature. The old overload pair and `arguments` object failed lint. The dataLayer entry shape is unchanged: one array per call.
- The consent machinery sits on the `(public)` group layout, not the root layout. The merge against node 5's restructure resolved the `+layout.svelte` conflict this way: the root layout is the head-writer-only form, the public group layout is the site surface, and the banner is site-surface UI — rexun's ADR-00212 shape, which colocolates its banner under `routes/(public)/`. The two components moved with the mount.

## Out-of-set ledger

- None. Every change stays inside `apps/www/src` and the dump artifact.
