# The UI library: @quantm.io/ui scaffolded, themed, and consumed from source

## What changed

The workspace gains its SvelteKit library. `sv create --template library` (sv 1.12.1, unpinned `npx`) scaffolded `libs/ui` as `@quantm.io/ui`, wired into the root pnpm workspace. The library carries the theme as plain CSS, declares the five Nx targets, and exports one component per the re-scope ruling.

| Where                                    | Content                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `libs/ui/**`                             | the sv 1.12.1 scaffold, settled per below; `project.json` with `build`, `serve`, `check`, `lint`, `format` as `nx:run-commands` with `cwd: {projectRoot}`; `src/lib/theme.css` — the whole 561-line `theme.scss` lift in plain CSS with nesting; `src/lib/components/hello.svelte` + barrel — the re-scoped component cargo; `src/lib/style.d.ts` |
| [`nx.json`](../../nx.json)               | one entry: `"exclude": ["libs/ui/**/*"]` under `@nx/js/typescript` — the shown misfire (a disabled `typecheck` echo), scoped to this project alone                                                                                                                                                                                                |
| [`pnpm-lock.yaml`](../../pnpm-lock.yaml) | `@fontsource/lexend@5.3.1`, the svelte-family devDependencies, and the workspace wiring — all through pnpm                                                                                                                                                                                                                                        |
| `.agents/skills/website/**`              | the website skill rebuilt as in-place cargo: `project.md` points components at `@quantm.io/ui/components`; new `references/styling.md` and `references/components.md` adapted from rexun's styles and components skills; the `SKILL.md` index gains both                                                                                          |

The build is real: `nx build @quantm.io/ui` runs `vite build && svelte-kit sync && svelte-package && publint` and produces `dist/src/**` + `dist/types/**` (@sveltejs/package v4 layout), declared in `project.json` outputs. The workspace consumes source: the `@quantm/source` condition arm sits first in every exports entry, so the app gets `src/` with no build in between, while published consumers get `dist/`.

## What it cost

| Paid by      | Cost                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| the lockfile | `sv create`'s install plus four pnpm runs (workspace wiring, the font, the version bumps, the removals)            |
| every build  | `vite build` of the demo app plus `svelte-package` + `publint` — about 2.4 s, cached by Nx on the declared outputs |

## Decisions

Every manifest delta from `sv` output is a settlement, steered by the human or ordered by the bench:

- `name`: `ui` → `@quantm.io/ui` via `pnpm pkg set` — tool-carried, never by hand; sv writes no scoped names.
- `exports`: `.`, `./package.json`, `./styles`, `./components`. Arms: `@quantm/source` → source (first, so it wins when active), `types` → `dist/types/…`, `svelte`/`default` → `dist/src/…`. `sideEffects: ["**/*.css"]` keeps the styles import alive under tree-shaking — rexun's exact mechanism.
- `scripts` block removed — every command lives in `project.json` targets; nothing runs through npm scripts (rexun's practice).
- `typescript` removed from the project — the root owns the arrangement: `typescript ~6.0.3` (the API, `apps/loop`'s `tsc 6`) plus `tsrs ^7.1.0` (the TypeScript 7 checker `rsvelte typecheck` runs).
- `svelte-check` removed — its only consumer was the deleted script; `check` runs `svelte-kit sync && rsvelte typecheck`, which reads the project's own `tsconfig.json` at `cwd` (no `rsvelte.config` needed anywhere).
- devDependencies bumped to registry-latest through `pnpm add`: adapter-auto `^8.0.1`→`^10.0.0`, `@sveltejs/kit` `^3.2.0`→`^3.7.0`, `@sveltejs/package` `^3.0.2`→`^4.0.1`, `@sveltejs/vite-plugin-svelte` `^7.3.1`→`^7.4.0`, `svelte` `^5.57.3`→`^5.63.0`, `svelte-check` `^4.7.8`→`^4.8.2` (then removed), `vite` `^8.3.8`→`^8.4.6`. `@fontsource/lexend ^5.3.1` entered through pnpm with the font lift.
- The re-scope (the human's Option 2 ruling): Phase 2 carries one component — `hello.svelte`, authored to the adapted conventions (kebab-case file, two-script pattern, `<style lang="postcss">`, semantic tokens only, element selector for the unique tag) — and the website skill rebuild, beyond the original brief's letter ("no components beyond what `sv` writes"; "Phase 3 owns the section components"), by explicit ruling.
- The website skill is **in-place cargo** — like the repo's `standards` and `typescript` skills: a real committed directory, edited in place, shipped via git. Nothing regenerates it; `sync.ts`'s link step manages only `instruct`, `krisp` and `qtm`.
- The scaffold's standalone-repo artifacts (`libs/ui/pnpm-workspace.yaml`, `libs/ui/pnpm-lock.yaml`) were removed — the library is a root-workspace package.
- The lint-config claim, settled: `rsvelte lint` runs configured by the workspace root `.oxlintrc.json` plus per-file `tsconfig.json` discovery; no `svelte.config.js` exists anywhere (sv 1.12.1 inlines the kit config in `vite.config.ts`, as rexun's website does). "`libs/ui` has none above it" holds trivially; "reads the nearest `svelte.config.js` per file" is unsupported by this run — a nearest-config miss is the normal state.

## The record's open items

| Item in the record                                              | Answer | Evidence                                                                                                                                                                                                                                                                                                                     |
| --------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| does `nx run-many -t check,lint,format` pass on `@quantm.io/ui` | yes    | bench three rounds, cache bypassed: 3/3 each time; builder's gates live with `--skip-nx-cache`                                                                                                                                                                                                                               |
| does `nx show project @quantm.io/ui` show a plugin misfire      | no     | bench: five declared targets + `nx-release-publish` (standing `@nx/js` inference, identical on the control); the one misfire — `@nx/js/typescript`'s disabled `typecheck` — removed by the single exclusion, shown by scratch-worktree replay                                                                                |
| does `apps/loop` build, lint and type check as before           | yes    | bench, cache bypassed: 4/4, repeated per round                                                                                                                                                                                                                                                                               |
| does the theme port hold parity                                 | yes    | bench (Migration auditor, two rounds fresh): property ledgers equal — base 113/113, dark 18/18, light 15/15; selector ledgers equal, 38 rules; all six theme-switching blocks carried; the only byte-level differences are the 17 SCSS `//` comment conversions                                                              |
| does a fresh Svelte app import the library cold                 | yes    | bench (Build engineer, round 3): a fresh SvelteKit app in the rexun repo, `pnpm add file:…/libs/ui`, imports `@quantm.io/ui/styles` (the production CSS chunk carries the tokens and the Lexend `@font-face`, 18 font assets) and `import { Hello } from '@quantm.io/ui'` — both resolve and build with zero library changes |
| does `nx build @quantm.io/ui` run a real build                  | yes    | bench: raw chain end-to-end, `publint` "All good!", `dist/` reproduced byte-identically                                                                                                                                                                                                                                      |

## Facts for the phases that follow

- The theme travels `./styles` — `@quantm/source` → `src/lib/theme.css`, `default` → `dist/src/theme.css` — never through the entry import. The entry (`src/lib/index.ts`) is the components barrel; the app's root layout opts in with `import '@quantm.io/ui/styles'` (rexun's and the old site's shared pattern).
- The `.` arm has no `default`: plain-Node resolution is refused by design, which makes Phase 4's `vite.config.ts` conditions restatement (`@quantm/source` appended) load-bearing.
- `theme.css` uses native CSS nesting; the consumer's PostCSS contract (`postcss-nested`, rexun's per-app `postcss.config.js` pattern) is Phase 4's to wire.
- The imports map `#lib` is dormant sv-verbatim — the demo app's wiring, unused by the package surface.
- The dependency graph is real: `build` produces declared outputs, so `^build` edges and `nx affected -t build` order genuinely.
- Component conventions live in the website skill's `references/components.md` and `references/styling.md` — adapted from rexun, with the quantm token vocabulary.

## Risks

- The 561-line `theme.scss` this port lifts exists only as an uncommitted modification at `1196ea5` in `quantm/web` — the port's source of truth is committed nowhere. The web repo should land it or re-pin.
- `@sveltejs/package@4.0.1` declares engines `^24.22.0` while this host runs Node 24.16.0 — advisory; `svelte-package` runs clean. A node bump closes it.
- `@fontsource/lexend` 6.0.0 has existed since 2025-12-25; pnpm resolved 5.3.1 from the latest dist-tag at add time — the recorded surface, carried as a bench observation.

## Opportunities

- Storybook is not installed; the components reference documents rexun's stories convention for when it lands.
- `rsvelte typecheck` found the TS7 checker by walking up to the root `tsrs` — the arrangement works without per-project entries, which Phase 4's app can rely on.

## Verification

Run by the bench across three rounds, 2026-12-26, on the worktree off base `f12bafc`, pnpm 12.29.0 — every check below was run by the judges, none trusted from the builder's reports; the builder's own gate runs were live with `--skip-nx-cache`:

| #   | Check                                                                             | Result                                                                                             |
| --- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1   | `nx run-many -t check,lint,format -p @quantm.io/ui`, cache bypassed               | 3/3, every round                                                                                   |
| 2   | `nx build @quantm.io/ui`, cache bypassed                                          | raw chain, `publint` "All good!", `dist/` byte-identical across runs                               |
| 3   | `nx run-many -t build,lint,typecheck -p @quantm.io/loop`, cache bypassed          | 4/4, every round                                                                                   |
| 4   | export resolution from a consumer-style location, all arms                        | `@quantm/source` → source, `types`/`svelte`/`default` → dist; no-conditions → refused (deliberate) |
| 5   | the human's criterion: fresh rexun SvelteKit app, styles + named component import | both proven, zero library changes                                                                  |
| 6   | token parity, source vs port, two fresh ledger runs                               | equal on every ledger; the port is a machine copy, one hash across `src` and `dist`                |
| 7   | `pnpm install --frozen-lockfile`                                                  | passes supply-chain policies                                                                       |
| 8   | scaffold provenance: manifest vs `sv` output                                      | every delta mapped to a settlement above                                                           |

## Corrections (R14, R15)

Two planner rulings landed on the library lineage after Phase 4, recorded in `02-implementation-plan-plan.resolutions.md`:

- **R14 — type resolution.** The `types` conditions of `.`, `./styles` and `./components` now resolve to source files (`src/lib/index.ts`, `src/lib/style.d.ts`, `src/lib/components/index.ts`). `dist/` is gitignored and never travels through git, so a types arm pointing at it is TS2882 in any fresh checkout — node 5's app hit exactly that on `@quantm.io/ui/styles`. `./styles` and `.` were named by the ruling; `./components` carries the identical defect and was amended the same way. `files` gained `src/lib`, so the published package carries what the map references and `publint` stays green inside the build. Grounding: the old `packages/shared` solved this by putting every code entry's `types` at `.ts` source and giving `./styles` no types arm at all — TypeScript never resolved it there (SCSS did, through a custom importer); the new TS-side styles import needs the arm, and it lands at source per rexun's `./src/style.d.ts` pattern. No app-side ambient declaration.
- **R15 — the open-props scale.** `theme.css` gained a Scale section declaring every name the node 5 styles reference: `--size-1` through `--size-12`, `--size-content-2`, `--size-content-3`, `--radius-2`, `--color-1` — with the values open-props gives those names, read from `open-props@1.7.13` (the version pinned in `quantm/web`'s `yarn.lock` at `1196ea5`, read from the installed package; `--color-1` is open-props' oklch form, `oklch(95% 0.06 var(--color-hue, 0))`). No open-props dependency enters either project. The existing Phase 2 names and values are unchanged; the app-side references stay as written; the scale is a floor the theming system may re-map. Recorded discrepancy for the bench: the ruling's parenthetical ("`--size-2: 0.25rem` through `--size-12: 1.75rem`", rexun's scale) does not match open-props' actual values (`--size-2: 0.5rem` through `--size-12: 10rem`); the operative directive — "the values are the ones open-props gives those names, read from the package" — was followed.

Gates after the corrections, live with `--skip-nx-cache`: `check,lint,format` 3/3 on `@quantm.io/ui`; `nx build` 1/1 with `publint` green; `apps/loop` 4/4. All three specifiers resolve on the source condition and every types-arm target exists in the source tree.

## References

- [01-sveltekit-modern-tooling.md](01-sveltekit-modern-tooling.md) — the governing proposal
- [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 2 — the governing plan
- [02-implementation-plan-plan.02.brief.md](02-implementation-plan-plan.02.brief.md) — the node brief
- [03-sveltekit-modern-tooling-changelog.md](03-sveltekit-modern-tooling-changelog.md) — the Phase 1 record this builds on
- rexun `libs/design/package.json`, `apps/website` setup, and the `styles`/`components` skills — the adapted patterns
