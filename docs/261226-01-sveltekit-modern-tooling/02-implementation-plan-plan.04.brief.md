# Brief 04: www-skeleton

- Tier: `code`
- Domain: app. No wiki page owns this work. Location: `apps/www`.
- Dependency: Phase 2, `ui-library`.
- Governing Plan: [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 4.

Source text is quoted from [01-sveltekit-modern-tooling.md](01-sveltekit-modern-tooling.md).

## Problem

The workspace has no SvelteKit app. The site cannot be lifted until an app consumes the library from source and passes the gate the source sets for the lift.

## Appetite

One phase. One new project at `apps/www`, the edge to the library, and the gate.

## Solution

### Scaffold the app

- "The app is `sv create --template minimal --types ts --no-add-ons`. The add-ons are declined because they include Prettier and ESLint." Package `@quantm.io/www`.
- "`package.json` is never edited by hand. Dependencies enter through pnpm." "Versions are the latest at install time."

### Consume the library from source

- "Nx reads the dependency from the `package.json` entry that `pnpm add --filter @quantm.io/www @quantm.io/ui` writes. With that edge, `nx affected` treats a library change as touching the app."
- "`apps/www/vite.config.ts` sets `resolve.conditions` for the `client` and `ssr` environments. The array replaces Vite's defaults, so they are restated and `@quantm/source` is appended. Pattern: [rexun's website config](/Users/ysf/Work/rexun/apps/website/vite.config.ts), lines 24 to 31."
- "A change in `libs/ui` has to reach `apps/www` with no build in between."

### Declare the Nx targets

- "Targets are declared in each `project.json` as `nx:run-commands` with `cwd: {projectRoot}`: `build`, `serve`, `check`, `lint`, `format`."
- "`@nx/vite/plugin` is not registered."
- "Plugin inference exclusions in nx.json are added only where `nx show project` shows a plugin misfiring." Apply this to `@quantm.io/www` here.
- Pattern: [rexun apps/website/project.json](/Users/ysf/Work/rexun/apps/website/project.json). Its targets use `cwd: {projectRoot}`; its `check` target is `svelte-kit sync && rsvelte typecheck`. Its [vite.config.ts](/Users/ysf/Work/rexun/apps/website/vite.config.ts) lines 24 to 31 restate the conditions and append its source condition.

### Lift the shell

- "Favicon and `app.html`." Source: `apps/www/static/favicon.png`, `favicon.svg` and `apps/www/src/app.html` in `quantm/web` at `1196ea5`. `app.html` holds two icon links, the viewport meta, `%sveltekit.head%` and the body wrapper. It carries no vendor script.
- "SvelteKit's default adapter." "The Firebase adapter and `firebase.json`" are not lifted.
- Not carried: `hooks.server.ts` ("The GCP logger and request middleware: Built for Cloud Functions."), the kit aliases and `csrf.checkOrigin: false` from the old `svelte.config.js`. The old SCSS importer goes with SCSS.

### Done when

Verbatim from the source:

- "`nx graph` shows `@quantm.io/www` depending on `@quantm.io/ui`."
- "`nx run-many -t check,lint,format` passes on both projects."
- "A change under `libs/ui` makes `nx affected -t build` include `@quantm.io/www`."
- "`nx serve @quantm.io/www` renders a component from `@quantm.io/ui` with hot reload."
- "`apps/loop` builds, lints and type checks as before."

Plus: `nx show project @quantm.io/www` shows no plugin misfire.

## Rabbit holes

- The `devtools` add-on is declined.
- `@nx/vite/plugin`.
- The Firebase adapter, `firebase.json`, and any hosting decision. "Where the site is hosted" is open; this phase uses the default adapter only.
- mdsvex, blog routes, the consent banner and per-route head tags (Phases 5 and 6).
- Composing the full index page from Phase 3 sections (Phase 5). This phase renders one library component to prove the edge.
- Server endpoints: "With the form and its endpoints gone, nothing on the site needs a server at runtime."
- ESLint and Prettier.
- Tests and tooling the source does not name.

## No-gos

- Phase 5 owns pages, layouts, content and head tags. Phase 6 owns analytics.
- Phase 2 and Phase 3 own `libs/ui`. Do not change it to make the app pass.
- Do not change `tsconfig.base.json`.
- Do not edit `package.json` by hand, except what `pnpm add` writes.
- Do not lift any row of the source's "Not lifted" table.
