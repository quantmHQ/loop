# Grounding: 02-implementation-plan-plan.06.brief — analytics-consent

## Documentation & Directives

- **Compile scope:** `okfs` returns no page for Svelte, SvelteKit, the website, GA4, consent or environment variables. Every page it returns owns the quantm engine, not this work. The plan's Domain ruling stands: no wiki page hosts Phase 6; the phases cite tree locations.
- **Directive:** Plan resolutions R13 (`02-implementation-plan-plan.resolutions.md:84-92`): node 3 was steered down to the nine illustrations and the typed registry. The header, footer, hero and feature sections, `Logo`, `SwitchTheme` and its store, their styles, and every token declaration are deferred out of every phase of this plan; they return with the theming system, later work. R9 and R10 are moot for the same reason.
- **Directive:** R14 and R15 (same file, lines 102 and 112): the library's export types arms point at source; the open-props scale names land in the Phase 2 token stylesheet on the library's lineage. Node 5 does not edit `libs/ui`.
- **Directive:** rexun ADR-00212 (`/Users/ysf/Work/rexun/adrs/src/00212-website-analytics/01-website-analytics.md`), titled "Consent-gated analytics on public pages", dated 2026-12-18: GA4 loads after acceptance, never before; no cookieless pings; the decision, accept and decline, persists in `localStorage` under `consent`; the measurement ID is the optional `PUBLIC_GA_ID`, and an unset ID turns every code path into a no-op; GA mechanics live in one typed module, the banner in a layout; no `app.html` changes. Its path-scope guard, SPA `page_view` effect, and error-report filter are rexun-specific; the brief's rabbit holes exclude the error-report filter.
- **Directive:** ADR-00212 consent fields: `analytics_storage` granted on accept; `ad_storage`, `ad_user_data`, `ad_personalization` stay denied but present (Consent Mode v2).
- **Boundary:** ADR-00212 decisions 2 and 3 scope by path and fire `page_view` from the root layout. This site has one public surface and the brief's No-gos forbid adding routes or changing `load`; the boundary the brief draws is the banner, the gate and the two events only.
- **Patterns to avoid:** ADR-00212 rejected full Consent Mode (sends to Google before consent), the paste-in snippet in `app.html` (untyped vendor JS in the shell), and Google Tag Manager (one tag does not need a container). The plan adds: no `gtag` in `libs/ui`, no hand edits to `package.json`, no debug switch, no consent management platform.
- **Historical context:** the old site mounted `GoogleAnalytics` unconditionally in `head.svelte` unless `PUBLIC_DEBUG` was set; it had no consent banner. The old ID was `PUBLIC_GOOGLE__ANALYTICS__TRACKING_ID` from `$env/static/public`. `lead_capture` belonged to the waitlist form and is not carried.

## File References

- `GoogleAnalytics (old)`: `/Users/ysf/Work/quantm/web/packages/shared/vendors/google/GoogleAnalytics.svelte:1-43` at `1196ea5` — props `{ id: string }`; `onMount` sets `mounted`; `<svelte:head>` renders `<script async src=".../gtag/js?id=${id}">` only while `mounted && !loaded`; the script's `onload` sets `dataLayer`, calls `gtag('js', new Date())` and `gtag('config', id)`.
- `gtag (old)`: `/Users/ysf/Work/quantm/web/packages/shared/vendors/google/gtag.ts:1-29` at `1196ea5` — FSL-1.1-MIT license header, lines 1 to 25; the function at lines 26 to 29. The lift ports the whole file; the header travels with it.
- Verbatim source of the two lifted files, as the delta asked. The frame's five-line filter yields to this delta; both blocks are the exact text at `1196ea5`.

  `GoogleAnalytics.svelte` at `1196ea5`, complete:

  ```svelte
  <script lang="ts">
    import { onMount } from 'svelte';

    import { gtag } from './gtag';

    interface Props {
      /**
       * Google Analytics ID
       */
      id: string;
    }

    let { id }: Props = $props();

    let loaded = $state(false);
    let mounted = $state(false);

    const onload = () => {
      loaded = true;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).dataLayer = (window as any).dataLayer || [];

      gtag('js', new Date());
      gtag('config', id);
    };

    onMount(() => {
      mounted = true;

      return () => (mounted = false);
    });
  </script>

  <svelte:head>
    {#if !loaded && mounted}
      <script
        async
        src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
        {onload}
      >
      </script>
    {/if}
  </svelte:head>
  ```

  `gtag.ts` at `1196ea5`, complete, 29 lines:

  ```ts
  // Copyright © 2024, Breu, Inc. <info@breu.io>. All rights reserved.
  //
  // FSL-1.1-MIT
  //
  // We hereby irrevocably grant you an additional license to use the Software under the MIT license that is effective on
  // the second anniversary of the date we make the Software available. On or after that date, you may use the Software
  // under the MIT license, in which case the following will apply:
  //
  // Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
  // documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
  // rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
  // persons to whom the Software is furnished to do so, subject to the following conditions:
  //
  // The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
  // Software.
  //
  // THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
  // WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS
  // OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
  // OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

  export function gtag(...args: unknown[]): void;
  export function gtag(): void;
  export function gtag() {
    if (window.dataLayer) {
      // eslint-disable-next-line
      window.dataLayer.push(arguments);
    }
  }
  ```
- `social_click (old)`: `apps/www/src/components/header.svelte:9-13` at `1196ea5` — `gtag('event', 'social_click', { event_label: label })`; the three social anchors call it with `github`, `discord`, `twitter` (lines 44, 51, 58).
- `banner_click (old)`: `apps/www/src/components/home/hero.svelte:17-27` at `1196ea5` — two calls: `{ event_label: 'durable_delivery', value: 1 }` and `{ event_label: 'join_waitlist', value: 1 }`; attached at lines 46 and 52, one anchor to a GitHub repo, one to `#join-waitlist`.
- `library root (current)`: `libs/ui/src/lib/index.ts:1-2` — re-exports `./components` and `./illustrations` only.
- `library components (current)`: `libs/ui/src/lib/components/index.ts:1` — the sole export is `Hello`. No header, footer, hero, `Logo` or `SwitchTheme` exists in `libs/ui`.
- `library illustrations (current)`: `libs/ui/src/lib/illustrations.ts:1-9` — static imports of the nine components into the typed registry; `HeroImage` is among them.
- `root layout (current)`: `apps/www/src/routes/+layout.svelte:1-5` — Phase 4's root layout; accepts `children` through `LayoutProps` and renders it. This is the mount point the brief names.
- `placeholder page (current)`: `apps/www/src/routes/+page.svelte:1-6` — renders `Hello` from `@quantm.io/ui`; proves the from-source edge.
- `app config (current)`: `apps/www/vite.config.ts:6-20` — runes forced for all non-`node_modules` files; `adapter-auto`; `resolve.conditions` restated per environment with `@quantm/source` appended.
- `app manifest (current)`: `apps/www/package.json` — `@sveltejs/kit ^3.7.0`, `svelte ^5.63.0`, `vite ^8.4.6`, `@sveltejs/adapter-auto ^10.0.0`; dependency `@quantm.io/ui workspace:*`. No `src/env.ts` exists under `apps/www/src`.
- `rexun gtag module`: `/Users/ysf/Work/rexun/apps/website/src/lib/fns/gtag.ts:1-99` — ADR-00212's typed GA module; the pattern the brief names. Exports `grant()` (lines 47-87) and `pageview(path)` (lines 89-99). `grant()` guards on `arm !== 'idle'`, returns when `PUBLIC_GA_ID` is unset, sets `window.dataLayer` and `window.gtag`, sends `consent default` with all four fields denied, appends the script tag, and on load sends `js`, `consent update` (only `analytics_storage` granted) and `config` with `send_page_view: false`; a single `queued` path slot replays at onload. Declares `Window.dataLayer` and `Window.gtag` globally (lines 34-39).
- `rexun consent store`: `/Users/ysf/Work/rexun/apps/website/src/lib/stores/consent.svelte.ts:1-30` — a runes class, not a persisted store (comment at line 5: a writable contract cannot back a `$state` class field). `localStorage` key `consent`; decision `accepted` or `declined`; `init()` reads the stored value at mount; `accept()` and `decline()` write and set `$state`.
- `rexun consent banner`: `/Users/ysf/Work/rexun/apps/website/src/routes/(public)/consent-banner.svelte:14-23` — renders an `<aside>` only when `PUBLIC_GA_ID` is set and no decision is stored; two plain buttons call `consent.accept()` / `consent.decline()`; fixed-position styles at lines 25-69.
- `rexun mount and gate`: `/Users/ysf/Work/rexun/apps/website/src/routes/+layout.svelte:38-41,85-93` — the root layout calls `consent.init()` in `onMount`, and one `$effect` gates boot: when `consent.decision === 'accepted'` and the path is public, it calls `grant()` then `pageview(path)`; the path guard runs before `grant()`.
- `rexun env declaration`: `/Users/ysf/Work/rexun/apps/website/src/env.ts:1-26` — the `defineEnvVars` exemplar; `PUBLIC_GA_ID` declared `public: true` with `schema: (value: string | undefined) => value` and a description that names the no-op contract.
- Rexun runs `@sveltejs/kit ^3.5.2`; the quantm app runs `^3.7.0`. Same major; the surfaces above were cross-checked against quantm's installed package, which the Conventions entries cite.

## Conventions & Capabilities

- `SvelteKit 3 env API — declaration`: `apps/www/node_modules/@sveltejs/kit/src/exports/env/public.d.ts:11-48` — `EnvVarConfig` with `public`, `static` and `schema`; the import is `import { defineEnvVars } from '@sveltejs/kit/env'` (`src/exports/env/index.js:21`). The declaration file is `apps/www/src/env.ts`, exporting one `variables` object. The exact shape, as rexun's `env.ts:24-26` writes it:

  ```ts
  import { defineEnvVars } from '@sveltejs/kit/env';

  export const variables = defineEnvVars({
    PUBLIC_GA_ID: {
      public: true,
      schema: (value: string | undefined) => value,
    },
  });
  ```
- `SvelteKit 3 env API — consumer`: `apps/www/node_modules/@sveltejs/kit/src/runtime/app/env/public/index.js:1` — `$app/env/public` re-exports `#app/env/public`; the consumer import is `import { PUBLIC_GA_ID } from '$app/env/public';`. rexun imports exactly this in `gtag.ts:1` and `consent-banner.svelte:4`.
- `SvelteKit 3 env API — typing`: `apps/www/node_modules/@sveltejs/kit/src/core/env.js:304-320` — `create_explicit_env_types` emits `declare module '$app/env/public'` with one `export const <NAME>: InferOutput<schema>` per declared variable. A schema function returning `string | undefined` types the variable `string | undefined`; the d.ts comment (lines 38-39) states a function returning `undefined` describes an optional variable.
- `SvelteKit 3 env API — generation`: `apps/www/node_modules/@sveltejs/kit/src/core/env.js:152-190` (`create_env_modules`) — with `static: true` the generated module inlines the validated value (`export const NAME = <devalue value>`); with the default `static: false` it emits `export const NAME = env.NAME`, read when the app starts, so an unset variable is `undefined`. With no `src/env.ts`, the loop runs over zero variables and the module declares no named exports — an import of an undeclared `PUBLIC_GA_ID` fails typecheck. Declaration is load-bearing.
- `Kit 3 deprecates the old modules`: `apps/www/node_modules/@sveltejs/kit/src/runtime/env/static/public.js:6` and `.../dynamic/public.js:6` — both emit `env_module_deprecated` in dev with replacement `$app/env/public`.
- `Kit 3 without src/env.ts`: `apps/www/node_modules/@sveltejs/kit/src/core/env.js:44-46` — no entry file yields `variables: null`; `create_env_modules` loops over zero names and `write_env.js` emits empty `$app/env/<public|private>` declarations. No name is declared from `process.env` alone; the `write_env.js:10-11` docstring that names `process.env` is stale. An undeclared import fails typecheck under both `$app/env/public` and the legacy `$env/*` paths.
- `Runes mode (current)`: `apps/www/vite.config.ts:6-10` — the compiler forces runes on app and library source; the old component's `$props()`/`$state()` runes idioms lift as written.

## Divergence & Observations

- Brief Move 1 states Phase 3 exported header and hero, and the plan (line 200) says Phase 6 depends on Phase 3 for the two events. Repo fact: R13 deferred the sections out of every phase of this plan; `libs/ui` exports only `Hello` and the illustrations. No lifted social link or banner link exists on this branch to observe a click on.
- The brief's Success rung 2 requires the clicks to fire from `apps/www/src` on "the lifted sections". The sections the events were attached to are not in the tree; the plan's "Done when" (line 201) says they are sent from the app. These two records do not agree. Stated, not reconciled.
- The brief lists "SvelteKit 2 to 3" as an unverified claim to settle. Repo fact: the Phase 4 scaffold installed Kit 3.7; the claim is settled in the tree.
- The brief expects the lifted GA code to keep its behavior. Repo fact: the old `$env/static/public` import is deprecated in Kit 3 dev mode; the installed API routes public variables through `$app/env/public` and `src/env.ts`, where optionality is expressible. The lift meets an API change, not a lift-and-keep.
- Grounding pins `quantm/web` at `1196ea5`; the checkout's HEAD is `b4f6c85` (2026-12-26). All old-app facts above were read at `1196ea5` through `git show`.
- Phase 5 has not landed on this branch. `apps/www` carries only the Phase 4 skeleton; pages, layouts and head tags are Phase 5's and run independently of this phase.
- Branch state: `analytics-consent` at `0a929c0`; merges for nodes 1 to 4 and the R14+R15 corrections are in. No node 5 or node 6 merge exists.
