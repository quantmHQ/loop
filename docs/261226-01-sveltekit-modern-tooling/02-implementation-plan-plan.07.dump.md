# Grounding: 02-implementation-plan-plan.07 (runtime parity — shell and theming)

Compiled from the record at the point of `07-implementation-analysis.md`, branch `runtime-parity`, HEAD `fbcab9f`, landing merge `66de1a7`. The stem follows the record's per-iteration pattern; amend in place on a delta.

## Documentation & Directives

- **Compile scope:** the wiki disowns this work. `okfs` returns only engine-domain pages (configuration, install-experience, workflows); no page covers Svelte, SvelteKit, CSS, or theming. The plan rules this at [02-implementation-plan-plan.md:28](02-implementation-plan-plan.md) — each phase cites its tree location in place of a page. The record's own documents are the only memory.
- **Directives:** R13 ([02-implementation-plan-plan.resolutions.md:84-92](02-implementation-plan-plan.resolutions.md)) steered node 3 down to the nine illustrations and the typed registry. The header, footer, `Logo`, `SwitchTheme` and its store, their styles, and every token declaration are deferred out of every phase of this plan; they return with the theming system, later work, not this plan. Recorded at [05-sveltekit-modern-tooling-changelog.md:21](05-sveltekit-modern-tooling-changelog.md) and [02-implementation-plan-plan.05.dump.md:8](02-implementation-plan-plan.05.dump.md).
- **Directives:** R15 re-scoped node 5 the same way for the hero and the feature sections: they lift app-side into `apps/www` and consume the library's registry ([02-implementation-plan-plan.05.dump.md:6](02-implementation-plan-plan.05.dump.md)).
- **Directives:** the `social_click` and `banner_click` events return with the theming system, because R13 removed their call sites ([02-implementation-plan-plan.06.changelog.md:18](02-implementation-plan-plan.06.changelog.md)).
- **Directives:** an undefined custom property makes its declaration invalid at computed-value time — a rendering defect, not a deferral ([02-implementation-plan-plan.resolutions.md:115](02-implementation-plan-plan.resolutions.md)).
- **Boundaries & Exclusions:** the plan's "Not lifted" table stands ([02-implementation-plan-plan.md:50-61](02-implementation-plan-plan.md)): waitlist form and HubSpot, reCAPTCHA, legal pages, server endpoints, sitemap. The shell's waitlist capture and legal links belong to that table.
- **Boundaries & Exclusions:** `gtag` stays out of `libs/ui`; dependencies run from the app to the library only ([02-implementation-plan-plan.md:213](02-implementation-plan-plan.md)).
- **Patterns to Avoid:** hand edits to `package.json`; new dependencies enter through pnpm ([02-implementation-plan-plan.md:212](02-implementation-plan-plan.md)).
- **Patterns to Avoid:** the SCSS mixins `flex` and `mq` are not carried ([02-implementation-plan-plan.md:210](02-implementation-plan-plan.md)).
- **Historical Context:** the plan's Phase 3 scope (header, footer, hero, feature sections, `Logo`, `SwitchTheme` as library exports) was written, then replaced mid-execution by R13. Phase 6's brief assumed those exports; its Move 1 check narrowed accordingly ([02-implementation-plan-plan.06.dump.md:140](02-implementation-plan-plan.06.dump.md)). Phase numbers below follow the plan, not the shipped scope.

## File References

- `Root layout`: `apps/www/src/routes/+layout.svelte:1-15` — writes `title` and `description` to `<svelte:head>`; renders children only. No shell.
- `Public layout`: `apps/www/src/routes/(public)/+layout.svelte:1-33` — imports `@quantm.io/ui/styles` (:2) and `app.css` (:3); mounts the consent gate (:27-32). Renders no header, footer, or nav.
- `Consent banner SSR note`: `apps/www/src/routes/(public)/+layout.svelte:12-14` — the decision is undefined during SSR, so the served HTML carries the banner.
- `Consent store`: `apps/www/src/lib/stores/consent.svelte.ts:1-28` — the only store in the app. Read on mount, `$state` decision, persists to `localStorage` key `consent`.
- `GA integration`: `apps/www/src/lib/fns/gtag.ts:10-17` — a call with no `dataLayer` is dropped silently.
- `Landing page`: `apps/www/src/routes/(public)/+page.svelte:12-16` — `Hero` plus a `Feature` list. No shell wrapper.
- `Hero`: `apps/www/src/routes/(public)/hero.svelte` — no waitlist banner and no `gtag` call. The reference's teal "Join the Waitlist!" CTA has no counterpart on this branch.
- `Landing styles`: `apps/www/src/routes/(public)/landing.css:1-45` — no page container: no `max-width`, no centering; the hero runs full-bleed.
- `Blog list styles`: `apps/www/src/routes/(public)/blog/blog.css:1-12` — media queries only; no container.
- `Blog list header`: `apps/www/src/routes/(public)/blog/+page.svelte:20-37` — an article-level `<header>` (page title area), not the site shell.
- `Post layout`: `apps/www/src/routes/(public)/blog/[slug]/+layout.svelte:1-9` — imports `prismjs.css` (:2) then `style.css` (:3). This order decides the code-color cascade.
- `Post aside`: `apps/www/src/routes/(public)/blog/[slug]/+page.svelte:64-80` — TOC title, scroll-to-top button, anchor list. No "Talk to an Expert!" CTA; it was never lifted.
- `Post styles`: `apps/www/src/routes/(public)/blog/[slug]/style.css:87-89` — `code { color: var(--brand) }` inside `.content`. At equal specificity with the prismjs base rule, the later import wins.
- `Post measure`: `apps/www/src/routes/(public)/blog/[slug]/style.css:27-29` — `article { max-inline-size: 40rem }`. A text measure, not a page container.
- `Prism palette`: `apps/www/src/routes/(public)/blog/[slug]/prismjs.css:6-17` — `--code-bg: #263238` (:6) and `--code-text: #c3cee3` (:7) match the reference values. The base rule (:31-36) applies them to `code[class*='language-'], pre[class*='language-']`; it hardcodes `font-family: monospace` (:38).
- `Library edge`: `libs/ui/src/lib/index.ts:1-3` and `libs/ui/src/lib/components/index.ts:1` — the library exports `Hello` and the illustration registry only. No header, footer, hero, `Logo`, or `SwitchTheme` exists under `libs/ui/src`.
- `Library stylesheet`: `libs/ui/src/lib/theme.css` — the base stylesheet, 192 custom-property declarations. Imported app-side as `@quantm.io/ui/styles`.
- `Theme default`: `libs/ui/src/lib/theme.css:188-206` — `:root` maps the dark primitives and sets `color-scheme: dark`.
- `Theme media flip`: `libs/ui/src/lib/theme.css:208-228` — `@media (prefers-color-scheme: light)` maps the light primitives. This is the only live theme path.
- `Theme attribute blocks`: `libs/ui/src/lib/theme.css:230-252` and `:254-272` — `[color-scheme='dark']` and `[color-scheme='light']` remap every semantic token. The raised dark shadows live only here: `--shadow-sm/md/lg` at alpha 0.08/0.12/0.16 (:249-251) against the base 0.04/0.08/0.12 (:170-172).
- `App shell page`: `apps/www/src/app.html:1-14` — no `color-scheme` attribute, no inline script, no theme wiring.
- `App css`: `apps/www/src/app.css:1-30` — text-wrap rules, smooth scroll, `.sr-only`. No tokens.

## Conventions & Capabilities

- `Read/store/reflect store`: `apps/www/src/lib/stores/consent.svelte.ts:1-28` — the class-with-`$state` pattern that reads `localStorage` on mount and writes on decision. The one precedent in the app for a theme store.
- `Single writer`: `apps/www/src/routes/+layout.svelte:10` — every route returns title and description from `load`; the root layout is the only writer. Established by Phase 5.
- `Build-time anchors`: `apps/www/src/routes/(public)/blog/[slug]/+page.svelte:31-40` — mdsvex gives headings ids at build; the TOC scrapes the rendered DOM on mount.
- `Cascade by import order`: `apps/www/src/routes/(public)/blog/[slug]/+layout.svelte:2-3` — at equal specificity, the later stylesheet wins. prismjs loses to `style.css` on `code` color for this reason.
- `Rexun model`: sections live app-side; the library holds primitives and the registry ([05-sveltekit-modern-tooling-changelog.md:21](05-sveltekit-modern-tooling-changelog.md)).

## Divergence & Observations

- The analysis frames the shell loss as "the site shell exists only before hydration" ([07-implementation-analysis.md:15-25](07-implementation-analysis.md)). The repo fact: no shell markup exists anywhere under `apps/www/src` or `libs/ui/src`; the SSR-with-shell evidence matches the reference app, not this branch. Both records stand; the dump does not reconcile them.
- The analysis states "when it lands there is nothing for it to drive" for `SwitchTheme` ([07-implementation-analysis.md:35](07-implementation-analysis.md)). The repo fact: the attribute-driven substrate exists — `theme.css:230-272` remaps every token on a `color-scheme` attribute. What is missing is the writer: no code sets the attribute, reads `qtm.theme`, or defines a theme store. Both records stand.
- The analysis measures 144 `:root` custom properties against the reference's 269 ([07-implementation-analysis.md:49-51](07-implementation-analysis.md)). The repo fact: `theme.css` holds 192 declarations across several blocks; the missing families measure zero in source: `--size-relative-*`, `--size-fluid-*`, `--size-px-*`, `--radius-blob/drawn/conditional-*`, `--shadow-1..6` with `--shadow-color`/`--shadow-strength`, `--inner-shadow-*`, `--border-size-*`, `--ease-1`. Both measures stand; they count different things.
- One live consumer of a missing token: `libs/ui/src/lib/theme.css:530` — `:where(select) { padding-inline: var(--size-relative-4) 0 }`. Under the recorded ruling (resolutions:115), this is a rendering defect.
- `--font-mono` is commented out at `libs/ui/src/lib/theme.css:9`; `prismjs.css:38` hardcodes `monospace` in its place.
- `--color-1: oklch(95% 0.06 var(--color-hue, 0))` is defined at `libs/ui/src/lib/theme.css:78` and consumed at `apps/www/src/routes/(public)/landing.css:92`. The analysis records it as the one token the reference does not define.
- The analysis records the production-build hydration loss as implied, not established ([07-implementation-analysis.md:27](07-implementation-analysis.md)). Nothing in this dump measured prod output either; the record stands as written.
- The shadow delta the analysis measured in forced dark (delta 3) has a located cause: the raised alphas exist only inside the `[color-scheme='dark']` block (`theme.css:249-251`), which no code selects; the live dark path (`:root` default, `theme.css:188-206`) carries the base alphas. The dump states this; it does not prescribe the fix.
