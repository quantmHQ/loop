# Implementation plan: SvelteKit modern tooling

Source: [01-sveltekit-modern-tooling.md](01-sveltekit-modern-tooling.md) (ADR-261226-01). Date: 2026-12-26.

The plan selects text from the source. It does not add scope. Each quoted line comes from the source. Grounding: `quantm/web` at `1196ea5` and the `rexun` files the source cites.

## Problem

The quantm.io website is dead and its source cannot be lifted as it stands (Substrate design, phases 1 to 4).

- The workspace has no Svelte project, no Svelte lint, format or type check, and no way to run a SvelteKit project through Nx. (Phases 1, 2, 4.)
- The old site is attached to HubSpot, reCAPTCHA, the Firebase adapter and the console. "`NOMAD_URL`, the HubSpot credentials, the reCAPTCHA keys, the Firebase adapter and the server endpoints behind the form would all need configuring before a page renders." (Phase 4 replaces the runtime; the attachments are out of scope.)
- The old pages carry a `<title>` each and no description tag. The page copy comes through `+page.server.ts`. (Phase 5.)
- The old illustrations are found at runtime, "with two `@ts-expect-error` suppressions". (Phase 3.)
- The old site "loads GA4 on every page unless debug mode is on". (Phase 6.)
- The old styling is SCSS. (Phases 2, 3, 5.)

## Appetite

Six phases. Each phase is one execution unit of the `code` tier. Phase 3 must land before Phase 6. Phases 5 and 6 are independent of each other.

## Rulings

These are the planner's decisions on the situations the source leaves to the executor.

### Domain

`okfs` returns no page for Svelte, SvelteKit, the website, Nx project targets or Vite conditions. Every page it returns disowns the work. The phases therefore follow the seam the source draws: "The substrate: Svelte in this workspace, a skeleton library and a skeleton app, and the tooling between them. The lift: the design, the blog posts, Google Analytics." No wiki page hosts a phase. Each phase cites its tree location in place of a page.

### Lifted items bring their imports

The source's "Lifted" list names components, not their dependencies. Grounding shows what they import.

| Lifted item                      | Imports that the source does not list                                                                                                                             | Ruling                                                                                                                     |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `theme.scss` (whole file)        | Element and class rules: `html`, `body`, headings, links, buttons, form controls, `.surface-1` to `.surface-4`; token groups the source does not name             | Lifted, Phase 2, as the library's base stylesheet in plain CSS                                                             |
| `header.svelte`, `footer.svelte` | `Logo` from `packages/shared/components/svgs`                                                                                                                     | Lifted into the library, Phase 3. "Brand, theme and design tokens belong to the library."                                  |
| `header.svelte`                  | `SwitchTheme` from `packages/shared/components/theme` (store and switch)                                                                                          | Lifted into the library, Phase 3. It belongs to the theme.                                                                 |
| `header.svelte`                  | `@icons-pack/svelte-simple-icons` (SiDiscord, SiGithub, SiX)                                                                                                      | Lifted, Phase 3. It enters through pnpm.                                                                                   |
| `theme.scss`                     | `@fontsource/lexend/latin.css`                                                                                                                                    | Lifted, Phase 2. `--font-sans` is `'Lexend'`. It enters through pnpm.                                                      |
| `theme.scss`                     | Its element and class rules (`html`, `body`, headings, links, buttons, form controls, `.surface-1` to `.surface-4`) and the token groups the source does not name | Lifted, Phase 2, as the library's base stylesheet in plain CSS. They are part of the file whose "token structure is kept". |
| `header.svelte`, `hero.svelte`   | `gtag` event calls (`social_click`, `banner_click`)                                                                                                               | Not lifted in Phase 3. They are GA and belong to Phase 6, in the app.                                                      |
| `footer.svelte`                  | `JoinWaitlist`                                                                                                                                                    | Not lifted. The waitlist form is on the "Not lifted" table.                                                                |
| Blog pages                       | `lucide-svelte`, `open-props`, `prismjs.scss`, `style.scss`                                                                                                       | Lifted, Phase 5. Styles become plain CSS. Dependencies enter through pnpm.                                                 |
| `routes/layout.scss`             | `open-props`                                                                                                                                                      | Lifted, Phase 5, as plain CSS.                                                                                             |
| `+page.server.ts`, `+page.ts`    | `routes/data.json` (hero and feature copy)                                                                                                                        | Lifted, Phase 5, as page content.                                                                                          |

### Not lifted, by the same rule

These files are in the old app and are on neither list of the source. They stay out.

- `routes/api/posts`: the blog list reads it. "With the form and its endpoints gone, nothing on the site needs a server at runtime."
- `routes/api/recaptcha`: "reCAPTCHA and its verify endpoint: Only the waitlist form used it."
- The mdsvex plugins `rehype-slug`, `remark-toc` and `rehype-unwrap-images`. The source gives the anchor mechanism: "`sv add mdsvex`. Its `anchors` plugin is on by default and gives headings ids at build."
- `routes/robots.txt`, `routes/sitemap.xml` and `super-sitemap`.
- `routes/consult`, `routes/+error.svelte`.
- `hooks.server.ts`: "The GCP logger and request middleware: Built for Cloud Functions."
- `lib/config`: `debug` and `PUBLIC_DEBUG` leave with the GA debug switch. The brand constants are page content; Phase 5 takes what its pages import.
- `svelte-meta-tags`, `schema-dts`, `zod`, `sveltekit-superforms`.
- `packages/shared` `utils`, `directives`, `logger`, `middleware`.
- `layout.scss` and `components.scss` mixins beyond what the rule above lifts.

### Inference exclusions

The source says: "Plugin inference exclusions in nx.json are added only where `nx show project` shows a plugin misfiring." A misfire is visible only when a SvelteKit project exists. Phase 1 adds no exclusion. Phase 2 and Phase 4 add exclusions for the project each one creates, when `nx show project` shows the misfire.

### Patterns from rexun

The source cites one rexun file as a pattern. Grounding confirms it and shows three more that carry the same decisions.

| Pattern                                                                                                | What it shows                                                                                          | Phase |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ----- |
| [apps/website/vite.config.ts](/Users/ysf/Work/rexun/apps/website/vite.config.ts), lines 24 to 31       | Restated conditions with the source condition appended                                                 | 4     |
| [apps/website/project.json](/Users/ysf/Work/rexun/apps/website/project.json)                           | `nx:run-commands` targets with `cwd: {projectRoot}`; `check` is `svelte-kit sync && rsvelte typecheck` | 2, 4  |
| [rsvelte.config.json](/Users/ysf/Work/rexun/rsvelte.config.json)                                       | `rsvelte typecheck` reads a named tsconfig                                                             | 2, 4  |
| ADR-00214: "Public pages prerender with `ssr = true` + `prerender = true`; head bytes reach the wire." | Head tags reach served HTML only when pages prerender                                                  | 5     |

### Unverified tooling claims

The source lists its own unverified claims. Each is settled in the first phase that can observe it.

| Unverified claim                                                                 | Settled in        |
| -------------------------------------------------------------------------------- | ----------------- |
| `rsvelte lint` reads the nearest `svelte.config.js`; `libs/ui` has none above it | Phase 2           |
| Which `@nx/*` plugins misfire on a SvelteKit project                             | Phases 2 and 4    |
| `npx sv@<version>` failed; unpinned `npx sv` resolved                            | Phases 2 and 4    |
| API changes: SvelteKit 2 to 3, mdsvex 0.12 to 1.2                                | Phases 3, 5 and 6 |

The `devtools` add-on is declined in every phase: "What it installs is unknown; it is declined."

### Hosting

"Where the site is hosted" is open in the source. No phase addresses it. Every phase uses "SvelteKit's default adapter".

## Solution

The work is the substrate, then the lift. "The substrate comes first. With it ready, the lift is easy."

### Phases

Dependency DAG:

```text
1 tooling-substrate
        │
        ▼
2 ui-library ──────────────┐
        │                  │
        ▼                  │
3 ui-sections              │
        │                  │
        ├──────┐           │
        ▼      │           ▼
4 www-skeleton ◄───────────┘
        │
        ├─► 5 www-pages
        └─► 6 analytics-consent  ◄── also depends on 3 ui-sections
```

#### Phase 1: tooling-substrate

- Tier: `code`.
- Domain: workspace tooling (no wiki page). Location: the workspace root.
- Goal: Svelte lint, format and type check are available to any Svelte project.
- Scope, verbatim:
  - "`rsvelte` covers lint, format and type check for Svelte files": `rsvelte lint`, `rsvelte format`, `svelte-kit sync && rsvelte typecheck`.
  - "`tsrs` is a peer of `@rsvelte/cli`, so no TypeScript entry changes at the root and `apps/loop` keeps `tsc` 6."
  - "`package.json` is never edited by hand. Dependencies enter through pnpm." "Versions are the latest at install time."
  - "Targets are declared in each `project.json` as `nx:run-commands` with `cwd: {projectRoot}`: `build`, `serve`, `check`, `lint`, `format`. `@nx/vite/plugin` is not registered."
- Done when: `apps/loop` "builds, lints and type checks as before", and `rsvelte` resolves from the workspace root.
- Not here: `project.json` files (Phases 2 and 4), `nx.json` exclusions (Rulings).

#### Phase 2: ui-library

- Tier: `code`.
- Domain: library (no wiki page). Location: `libs/ui`.
- Goal: `@quantm.io/ui` exists, is consumed from source, and carries the theme tokens.
- Scope, verbatim:
  - "The library is `sv create --template library`." Package `@quantm.io/ui`.
  - "`@quantm.io/ui`'s `package.json` exports its `src/index.ts` under the `quantm/source` condition." "The library has no build step."
  - `project.json` targets: `build`, `serve`, `check`, `lint`, `format` as `nx:run-commands` with `cwd: {projectRoot}`.
  - Tokens: "plain CSS with `postcss-nested` instead of SCSS". "The token structure of `theme.scss` is kept: light and dark primitives mapped to semantic names such as `--text-1` and `--surface-2`. The SCSS mixins `flex` and `mq` are not carried."
  - The Lexend font import (Rulings, lifted imports).
- The whole file: its token groups beyond the ones the source names, and its element and class rules (`html`, `body`, headings, links, buttons, form controls, `.surface-1` to `.surface-4`). They are lifted in Phase 2 as the library's base stylesheet, in plain CSS.
- Depends on: Phase 1.
- Done when: `nx run-many -t check,lint,format` passes on `@quantm.io/ui`; `nx show project @quantm.io/ui` shows no plugin misfire; `apps/loop` builds, lints and type checks as before.

#### Phase 3: ui-sections

- Tier: `code`.
- Domain: library (no wiki page). Location: `libs/ui`.
- Goal: header, footer, hero, feature sections, their illustrations, `Logo` and `SwitchTheme` are typed exports of the library.
- Scope, verbatim:
  - "The design: theme tokens, header, footer, hero, feature sections."
  - "The illustrations: svgs/, one hero image and four feature pieces, about 5,600 lines of inline SVG."
  - "static imports in one typed registry, so a missing illustration is a type error."
  - Lifted imports for these items (Rulings). `gtag` calls are not lifted here.
- Depends on: Phase 2.
- Done when: Phase 2's gate is green again, and `nx run-many -t check,lint,format` passes on `@quantm.io/ui`.

#### Phase 4: www-skeleton

- Tier: `code`.
- Domain: app (no wiki page). Location: `apps/www`.
- Goal: `@quantm.io/www` renders a library component from source and passes the gate.
- Scope, verbatim:
  - "The app is `sv create --template minimal --types ts --no-add-ons`. The add-ons are declined because they include Prettier and ESLint." Package `@quantm.io/www`.
  - "`apps/www/vite.config.ts` sets `resolve.conditions` for the `client` and `ssr` environments. The array replaces Vite's defaults, so they are restated and `@quantm/source` is appended."
  - "Nx reads the dependency from the `package.json` entry that `pnpm add --filter @quantm.io/www @quantm.io/ui` writes."
  - `project.json` targets: `build`, `serve`, `check`, `lint`, `format` as `nx:run-commands` with `cwd: {projectRoot}`.
  - "Favicon and `app.html`." "SvelteKit's default adapter."
- Depends on: Phase 2.
- Done when, verbatim:
  - "`nx graph` shows `@quantm.io/www` depending on `@quantm.io/ui`."
  - "`nx run-many -t check,lint,format` passes on both projects."
  - "A change under `libs/ui` makes `nx affected -t build` include `@quantm.io/www`."
  - "`nx serve @quantm.io/www` renders a component from `@quantm.io/ui` with hot reload."
  - "`apps/loop` builds, lints and type checks as before."
  - `nx show project @quantm.io/www` shows no plugin misfire.

#### Phase 5: www-pages

- Tier: `code`.
- Domain: app (no wiki page). Location: `apps/www`.
- Goal: the lifted pages serve title and description from `load` and render the two blog posts with no server endpoint.
- Scope, verbatim:
  - "each route's `load` returns `title` and `description`, and the root layout writes them to `<svelte:head>`."
  - "mdsvex is installed through `sv add mdsvex`. Its `anchors` plugin is on by default and gives headings ids at build."
  - "The blog: two posts and their rendering."
  - Page assembly, the hero and feature copy from `routes/data.json`, and the lifted imports for pages and blog (Rulings).
- Depends on: Phase 4.
- Done when: Phase 4's gate is green again; the served HTML of each route contains its title and description; both posts render with heading ids; `nx build @quantm.io/www` passes on the default adapter with no server endpoint.

#### Phase 6: analytics-consent

- Tier: `code`.
- Domain: app (no wiki page). Location: `apps/www`.
- Goal: GA loads only after consent, and the lifted sections carry no analytics code.
- Scope, verbatim: "a consent banner on public pages, gtag.js injected only after the visitor accepts, and the measurement ID in an optional `PUBLIC_GA_ID`. An unset ID turns every analytics path into a no-op." "Google Analytics: GA component and `gtag.ts`, behind a consent banner."
- Depends on: Phases 3 and 4. The `social_click` and `banner_click` events were calls inside the header and the hero; the app now owns them.
- Done when: Phase 4's gate is green again; with `PUBLIC_GA_ID` unset no analytics script loads; after acceptance with the ID set, gtag.js loads; `social_click` and `banner_click` are sent from the app.

## Rabbit holes

- Every row of the source's "Not lifted" table: the waitlist form and HubSpot call, legal pages, reCAPTCHA and its verify endpoint, `NOMAD_URL`, `@quantm.io/nomad`, the `api` submodule, the Firebase adapter and `firebase.json`, `apps/console`, `apps/cms`, `packages/firebase-fns`, the GCP logger and request middleware, ESLint, Prettier, `.husky`, `.licensure.yml`, Turbo, Yarn.
- Everything under "Not lifted, by the same rule" in Rulings.
- `@nx/vite/plugin`.
- The `devtools` add-on.
- Hosting.
- The SCSS mixins `flex` and `mq`.
- Build steps for `@quantm.io/ui`.
- Hand edits to `package.json`.
- `gtag` inside `libs/ui`. "Dependencies run from the app to the library only."
- Tests, test runners and new tooling beyond what the source names.

## Stale

### Wiki

No wiki page covers this work, so no wiki claim is stale.

### Source claims that grounding corrects

- "The old site writes the page title and description from `onMount` through a store (`head.svelte`), so they are absent from prerendered bytes." Incorrect as read. `head.svelte` mounts GA and reCAPTCHA only. Each route writes its own `<title>` in `<svelte:head>`. No route writes a description. The design stands: one `load` contract and one root layout writer replace the per-page titles and add the description.
- "The illustrations: svgs/, one hero image and four feature pieces." The directory holds nine Svelte components: `HeroImage.svelte`, four feature images and four feature icons. The registry imports components, not SVG files.
- "semantic names such as `--text-1` and `--surface-2`". The names in `theme.scss` carry a suffix: `--text-1-light`, `--surface-2-dark`, and the same for brand, border and surface 1 to 4.
- "GA component and `gtag.ts`, behind a consent banner." The old site has no consent banner. `head.svelte` mounts `GoogleAnalytics` unconditionally unless `debug` is set. The banner is new work.
- The old GA ID is `PUBLIC_GOOGLE__ANALYTICS__TRACKING_ID` read from `$env/static/public`. The source's `PUBLIC_GA_ID` replaces it.

### Source claims that grounding confirms

- `tsconfig.base.json` "already lists `@quantm/source` in `customConditions`".
- `quantm/web` HEAD is `1196ea5`, 2025-04-19.
- `theme.scss` already defines CSS custom properties.
- rexun `apps/website/vite.config.ts` lines 24 to 31 restate the conditions and append the source condition.
