# Brief 02: ui-library

- Tier: `code`
- Domain: library. No wiki page owns this work. Location: `libs/ui`.
- Dependency: Phase 1, `tooling-substrate`.
- Governing Plan: [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 2.

Source text is quoted from [01-sveltekit-modern-tooling.md](01-sveltekit-modern-tooling.md). Grounding: `quantm/web` at `1196ea5` and `rexun`.

## Problem

The workspace has no SvelteKit library. The app in Phase 4 needs one that it can consume from source, with no build in between, and a home for the theme tokens.

## Appetite

One phase. One new project at `libs/ui` and its tokens. No components beyond what `sv create --template library` writes.

## Solution

### Scaffold the library

- "The library is `sv create --template library`." Path `libs/ui`, package `@quantm.io/ui`.
- "`package.json` is never edited by hand. Dependencies enter through pnpm." "Projects are scaffolded by the official SvelteKit CLI, `sv`, which writes its own dependency entries."
- "Versions are the latest at install time."
- Unpinned `npx sv` is the invocation that resolved on this machine (Governing Plan, unverified claims).

### Export from source

- "The library has no build step."
- "`@quantm.io/ui`'s `package.json` exports its `src/index.ts` under the `quantm/source` condition."
- "`tsconfig.base.json` already lists `@quantm/source` in `customConditions`." That file needs no change.

### Declare the Nx targets

- "Targets are declared in each `project.json` as `nx:run-commands` with `cwd: {projectRoot}`: `build`, `serve`, `check`, `lint`, `format`."
- "Hand-written is only what no generator produces: the Nx `project.json` targets and the Vite resolve conditions."
- "`@nx/vite/plugin` is not registered: it evaluates `vite.config.ts` in an Nx worker thread, where the working-directory correction SvelteKit needs cannot run."
- "Plugin inference exclusions in nx.json are added only where `nx show project` shows a plugin misfiring." Apply this to `@quantm.io/ui` here.
- Patterns from rexun: [apps/website/project.json](/Users/ysf/Work/rexun/apps/website/project.json) shows the `nx:run-commands` shape with `cwd: {projectRoot}`; [rsvelte.config.json](/Users/ysf/Work/rexun/rsvelte.config.json) shows that `rsvelte typecheck` reads a named tsconfig.

### Port the theme tokens

- Source: [theme.scss](/Users/ysf/Work/quantm/web/packages/shared/styles/theme.scss), 561 lines.
- "plain CSS with `postcss-nested` instead of SCSS".
- "The token structure of `theme.scss` is kept: light and dark primitives mapped to semantic names such as `--text-1` and `--surface-2`."
- What the file holds: typography tokens (`--font-size-*`, `--font-weight-*`, `--font-letterspacing-*`, `--font-lineheight-*`, `--size-header-*`), the primitives `--quantm-blue-*`, `--quantm-green-500`, `--quantm-gray-*`, and the semantic sets with a suffix: `--brand`, `--text-1` and `--text-2`, `--surface-1` to `--surface-4`, `--border`, each as `-light` and `-dark`. Keep the names as they are written.
- `theme.scss` starts with `@import '@fontsource/lexend/latin.css'` and sets `--font-sans: 'Lexend'`. The font is lifted with the tokens (Governing Plan, lifted imports). It enters through pnpm.
- The whole file is lifted. Beyond the tokens named above it holds more semantic names (`--link`, `--focus`, `--error`, `--background` and others), the groups `--shadow-*`, `--z-*` and `--color-*`, and element and class rules from about line 252: `html`, `body`, headings, links, buttons, form controls, `.surface-1` to `.surface-4`. "The token structure of `theme.scss` is kept." The element and class rules are lifted with it as the library's base stylesheet, in plain CSS.
- "Brand, theme and design tokens belong to the library."
- The SCSS mixins `flex` and `mq` are not carried.

### Settle the unverified claim

- "`rsvelte lint` reads the nearest `svelte.config.js` per file. `libs/ui` has none above it." Observe the result on this project and record what holds.

### Done when

- `nx run-many -t check,lint,format` passes on `@quantm.io/ui`.
- `nx show project @quantm.io/ui` shows no plugin misfire.
- `apps/loop` builds, lints and type checks as before.

## Rabbit holes

- The `devtools` add-on is declined.
- A build step for `@quantm.io/ui`.
- The SCSS mixins `flex` and `mq`.
- Header, footer, hero, feature sections, `Logo`, `SwitchTheme` and illustrations (Phase 3).
- Pages, layouts, content and integrations: those "belong to the app".
- The theme switch and store in `packages/shared/components/theme` (Phase 3).
- ESLint and Prettier.
- Tests and tooling the source does not name.

## No-gos

- Phase 3 owns the section components, `Logo`, `SwitchTheme` and the illustration registry. Do not add them here.
- Phase 4 owns `apps/www`, its `vite.config.ts` and the `pnpm add` edge from the app to the library.
- Do not touch `tsconfig.base.json`.
- Do not edit `package.json` by hand, except the `@quantm/source` export the source names.
- Do not lift any row of the source's "Not lifted" table.
