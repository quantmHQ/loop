# Brief 01: tooling-substrate

- Tier: `code`
- Domain: workspace tooling. No wiki page owns this work. Location: the workspace root.
- Dependency: none.
- Governing Plan: [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 1.

Source text is quoted from [01-sveltekit-modern-tooling.md](01-sveltekit-modern-tooling.md).

## Problem

The workspace runs oxlint and oxfmt and has no Svelte project. Nothing in it can lint, format or type check a `.svelte` file. The phases that follow scaffold SvelteKit projects whose `check`, `lint` and `format` targets need that tooling.

## Appetite

One phase. One change set at the workspace root. No project is created here.

## Solution

### Bring in the tooling

- "`rsvelte` covers lint, format and type check for Svelte files."
- "`tsrs` is a peer of `@rsvelte/cli`, so no TypeScript entry changes at the root and `apps/loop` keeps `tsc` 6."
- "`package.json` is never edited by hand. Dependencies enter through pnpm."
- "Versions are the latest at install time."

### Keep the workspace discipline

- "Lint and format are oxlint and oxfmt, the tools this workspace already runs."
- "Config stays JSON: Nx tracks an `extends` chain as task input only for JSON configs (ADR-00209)." `rsvelte format` reads `.oxfmtrc.json`.
- The three commands the targets will run: `rsvelte lint`, `rsvelte format`, `svelte-kit sync && rsvelte typecheck`.

### Hold the boundary

- "`@nx/vite/plugin` is not registered."
- `project.json` targets belong to the phase that creates each project. This phase writes none.
- This phase adds no plugin inference exclusion to `nx.json` (Governing Plan, Rulings).

### Done when

- `rsvelte` resolves from the workspace root.
- `apps/loop` "builds, lints and type checks as before."
- The root TypeScript entry is unchanged.

## Rabbit holes

- The `devtools` add-on: "The `devtools` add-on offers an `oxc` plugin. What it installs is unknown; it is declined."
- TypeScript 7 at the root. "`apps/loop` keeps `tsc` 6."
- Any Svelte project, `project.json`, `vite.config.ts` or `svelte.config.js`.
- ESLint and Prettier.
- Tests, test runners, and tooling the source does not name.

## No-gos

- Phase 2 owns `libs/ui`, its `project.json` and the `rsvelte lint` claim about the nearest `svelte.config.js`.
- Phases 2 and 4 own the `nx.json` inference exclusions.
- Do not edit `package.json` by hand.
- Do not register `@nx/vite/plugin`.
