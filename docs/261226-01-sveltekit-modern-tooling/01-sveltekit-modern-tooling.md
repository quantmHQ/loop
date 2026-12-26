# migrating quantm.io to sveltekit with modern tooling

Date: 2026-12-26. Status: design proposal.

## Context

The quantm.io website is being brought back to life. Its source is [quantm/web](/Users/ysf/Work/quantm/web) at HEAD `1196ea5` (2025-04-19): a Yarn and Turbo repository where the marketing site is [apps/www](/Users/ysf/Work/quantm/web/apps/www), built on SvelteKit 2, Vite 6, SCSS and mdsvex 0.12, and deployed to Firebase Hosting through a Firebase adapter.

That site is attached to the rest of the old repository: HubSpot for the waitlist, Google reCAPTCHA for bot checks, and packages that belonged to the console. Most of that is not required.

The destination is this workspace: one project (`apps/loop`), Nx 24.1.1, pnpm, oxlint and oxfmt. The goal is to make Svelte a first-class citizen here, on TypeScript 7, and to migrate the website onto that foundation.

## Why it is not a lift and shift

Lifting the site as it stands carries the attachments with it. `NOMAD_URL`, the HubSpot credentials, the reCAPTCHA keys, the Firebase adapter and the server endpoints behind the form would all need configuring before a page renders. If the console was tied to the site in any way, that tie is removed.

The shape of the old code is the least of the concerns. Setting it up properly is the main one.

- The substrate: Svelte in this workspace, a skeleton library and a skeleton app, and the tooling between them.
- The lift: the design, the blog posts, Google Analytics.

The substrate comes first. With it ready, the lift is easy.

## Principle: do it properly, on general guidance

- `package.json` is never edited by hand. Dependencies enter through pnpm.
- Projects are scaffolded by the official SvelteKit CLI, `sv`, which writes its own dependency entries ([`sv create`](https://sv.deno.dev/docs/cli/sv-create)).
- Versions are the latest at install time.
- Lint and format are oxlint and oxfmt, the tools this workspace already runs.

Hand-written is only what no generator produces: the Nx `project.json` targets and the Vite resolve conditions.

## Substrate design

### Two skeletons

| Project           | Path       | Package          |
| ----------------- | ---------- | ---------------- |
| SvelteKit library | `libs/ui`  | `@quantm.io/ui`  |
| SvelteKit app     | `apps/www` | `@quantm.io/www` |

- The library is `sv create --template library`.
- The app is `sv create --template minimal --types ts --no-add-ons`. The add-ons are declined because they include Prettier and ESLint.

Brand, theme and design tokens belong to the library. Pages, layouts, content and integrations belong to the app. Dependencies run from the app to the library only.

### The app consumes the library from source

The library has no build step.

- `@quantm.io/ui`'s `package.json` exports its `src/index.ts` under the `@quantm/source` condition.
- [tsconfig.base.json](../../../tsconfig.base.json) already lists `@quantm/source` in `customConditions`.
- `apps/www/vite.config.ts` sets `resolve.conditions` for the `client` and `ssr` environments. The array replaces Vite's defaults, so they are restated and `@quantm/source` is appended. Pattern: [rexun's website config](/Users/ysf/Work/rexun/apps/website/vite.config.ts), lines 24 to 31.

A change in `libs/ui` has to reach `apps/www` with no build in between.

### Vite and Nx together

Nx reads the dependency from the `package.json` entry that `pnpm add --filter @quantm.io/www @quantm.io/ui` writes. With that edge, `nx affected` treats a library change as touching the app.

Targets are declared in each `project.json` as `nx:run-commands` with `cwd: {projectRoot}`: `build`, `serve`, `check`, `lint`, `format`. `@nx/vite/plugin` is not registered: it evaluates `vite.config.ts` in an Nx worker thread, where the working-directory correction SvelteKit needs cannot run ([rexun ADR-00154](/Users/ysf/Work/rexun/adrs/src/00154-vite-config-worker-chdir/01-diagnosis.md)).

Plugin inference exclusions in [nx.json](../../../nx.json) are added only where `nx show project` shows a plugin misfiring.

### Svelte tooling

`rsvelte` covers lint, format and type check for Svelte files ([rexun ADR-00209](/Users/ysf/Work/rexun/adrs/src/00209-rust-toolchain-migration/01-rust-toolchain-migration-plan.md)):

| Concern    | Command                                | What it runs                                                      |
| ---------- | -------------------------------------- | ----------------------------------------------------------------- |
| Lint       | `rsvelte lint`                         | oxlint on scripts, the `svelte/*` rules on whole `.svelte` files. |
| Format     | `rsvelte format`                       | oxfmt plus a Svelte formatter, reading `.oxfmtrc.json`.           |
| Type check | `svelte-kit sync && rsvelte typecheck` | `tsrs`, a TypeScript 7.1 checker.                                 |

`tsrs` is a peer of `@rsvelte/cli`, so no TypeScript entry changes at the root and `apps/loop` keeps `tsc` 6.

Config stays JSON: Nx tracks an `extends` chain as task input only for JSON configs (ADR-00209).

### The gate

The lift waits on:

- `nx graph` shows `@quantm.io/www` depending on `@quantm.io/ui`.
- `nx run-many -t check,lint,format` passes on both projects.
- A change under `libs/ui` makes `nx affected -t build` include `@quantm.io/www`.
- `nx serve @quantm.io/www` renders a component from `@quantm.io/ui` with hot reload.
- `apps/loop` builds, lints and type checks as before.

## Lifted

- The design: [theme tokens](/Users/ysf/Work/quantm/web/packages/shared/styles/theme.scss), header, footer, hero, feature sections.
- The illustrations: [svgs/](/Users/ysf/Work/quantm/web/apps/www/src/svgs), one hero image and four feature pieces, about 5,600 lines of inline SVG.
- The blog: [two posts](/Users/ysf/Work/quantm/web/apps/www/src/content) and their rendering.
- Google Analytics: [GA component and `gtag.ts`](/Users/ysf/Work/quantm/web/packages/shared/vendors), behind a consent banner.
- Favicon and `app.html`.

## Not lifted

| From the old repository                                   | Why                                                       |
| --------------------------------------------------------- | --------------------------------------------------------- |
| The waitlist form and its HubSpot call                    | Dropped.                                                  |
| The legal pages                                           | Dropped.                                                  |
| reCAPTCHA and its verify endpoint                         | Only the waitlist form used it.                           |
| `NOMAD_URL`, `@quantm.io/nomad`, the `api` submodule      | The site is untied from the console and from any backend. |
| The Firebase adapter and `firebase.json`                  | The default adapter is used.                              |
| `apps/console`, `apps/cms`, `packages/firebase-fns`       | Not the marketing site.                                   |
| The GCP logger and request middleware                     | Built for Cloud Functions.                                |
| ESLint, Prettier, `.husky`, `.licensure.yml`, Turbo, Yarn | This workspace has its own tooling.                       |

## Proposed design for the lifted site

Proposals, not rulings.

### Analytics behind consent

The old site loads GA4 on every page unless debug mode is on. Proposed, following [rexun ADR-00212](/Users/ysf/Work/rexun/adrs/src/00212-website-analytics/03-website-analytics-ruling.md): a consent banner on public pages, gtag.js injected only after the visitor accepts, and the measurement ID in an optional `PUBLIC_GA_ID`. An unset ID turns every analytics path into a no-op.

### Head tags in the served HTML

The old site writes the page title and description from `onMount` through a store ([head.svelte](/Users/ysf/Work/quantm/web/apps/www/src/components/head.svelte)), so they are absent from prerendered bytes. Proposed: each route's `load` returns `title` and `description`, and the root layout writes them to `<svelte:head>`. [rexun ADR-00214](/Users/ysf/Work/rexun/adrs/src/00214-website-aeo/01-website-aeo.md) records the same reasoning.

### Blog

mdsvex is installed through `sv add mdsvex`. Its `anchors` plugin is on by default and gives headings ids at build.

### Illustrations

The old site finds its illustrations at runtime through `import.meta.glob` in `onMount`, with two `@ts-expect-error` suppressions ([+page.svelte](/Users/ysf/Work/quantm/web/apps/www/src/routes/+page.svelte)). Proposed: static imports in one typed registry, so a missing illustration is a type error.

### Styling

Proposed: plain CSS with `postcss-nested` instead of SCSS ([rexun ADR-00008](/Users/ysf/Work/rexun/adrs/src/00008-scss-to-postcss/index.md)). The token structure of `theme.scss` is kept: light and dark primitives mapped to semantic names such as `--text-1` and `--surface-2`. The SCSS mixins `flex` and `mq` are not carried.

## Hosting

SvelteKit's default adapter. With the form and its endpoints gone, nothing on the site needs a server at runtime.

## Unverified

- `rsvelte lint` reads the nearest `svelte.config.js` per file. `libs/ui` has none above it.
- Which `@nx/*` plugins misfire on a SvelteKit project. Only the `@nx/vite/plugin` failure is recorded.
- The `devtools` add-on offers an `oxc` plugin. What it installs is unknown; it is declined.
- `npx sv@<version>` failed with "no matching version" on this machine while the registry listed that version. Unpinned `npx sv` resolved.
- API changes the lifted code meets: SvelteKit 2 to 3, mdsvex 0.12 to 1.2.

## Open

- Where the site is hosted.
