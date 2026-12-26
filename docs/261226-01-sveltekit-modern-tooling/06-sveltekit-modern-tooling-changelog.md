# The site skeleton: @quantm.io/www scaffolded, consuming the library from source

## What changed

The workspace gains its first SvelteKit app. `sv create --template minimal --types ts --no-add-ons` (sv 1.12.1) scaffolds `apps/www` as package `@quantm.io/www`; the app consumes `@quantm.io/ui` through a pnpm workspace edge and resolves it as live source in every environment. The shell lifts verbatim from the old site.

| Where                                                        | Content                                                                                                                                                                                                         |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/www/**`                                                | the minimal app scaffold: kit config in the `sveltekit({...})` options of `vite.config.ts`, adapter-auto, no `svelte.config.js`, no add-ons                                                                     |
| `apps/www/package.json`                                      | `@quantm.io/www` (pnpm pkg set), `dependencies["@quantm.io/ui"] = "workspace:*"` (pnpm add), script-free (pnpm pkg delete), devDependencies at latest-at-install specs (pnpm update --latest), no `imports` map |
| `apps/www/src/app.html`                                      | lifted verbatim from `quantm/web` at `1196ea5`: two icon links, viewport meta, `%sveltekit.head%`, body wrapper, no script                                                                                      |
| `apps/www/static/favicon.png`, `apps/www/static/favicon.svg` | lifted byte-identical from `quantm/web/apps/www/static/`                                                                                                                                                        |
| `apps/www/src/routes/+page.svelte`                           | renders `Hello` from `@quantm.io/ui` — the edge proof                                                                                                                                                           |
| `apps/www/vite.config.ts`                                    | `environments.client.resolve.conditions` and `environments.ssr.resolve.conditions`: Vite's defaults restated (`browser` vs `node`), `@quantm/source` appended                                                   |
| `apps/www/tsconfig.json`                                     | extends `["../../tsconfig.base.json", "$app/tsconfig"]` — `customConditions: ["@quantm/source"]` flows from the base                                                                                            |
| `apps/www/project.json`                                      | the five targets `build`, `serve`, `check`, `lint`, `format` as `nx:run-commands` with `cwd: {projectRoot}`; `$schema` per the repo form                                                                        |
| `nx.json`                                                    | `@nx/js/typescript` exclusion extended with `apps/www/**/*`                                                                                                                                                     |
| `tsconfig.json` (root)                                       | solution reference `./apps/www`, written by `nx sync`                                                                                                                                                           |
| `pnpm-lock.yaml`                                             | the app's install, the workspace edge, the latest-deps resolution                                                                                                                                               |

## The source edge

The app and the library connect through two contracts.

- The pnpm edge: `pnpm add --filter @quantm.io/www "@quantm.io/ui@workspace:*"` writes the manifest entry; pnpm links `apps/www/node_modules/@quantm.io/ui` to `libs/ui`. Nx reads the entry and builds the project-graph edge — a change under `libs/ui` makes `nx affected` treat the app as touched.
- The resolution contract: `libs/ui/package.json` puts `@quantm/source` first on every export arm. The app restates Vite's per-environment conditions and appends `@quantm/source`, so `client` and `ssr` both resolve to `libs/ui/src/lib/**`. Typecheck resolves the same way: the app tsconfig extends the base, whose `customConditions` carries `@quantm/source`.

The brief's quoted `pnpm add --filter @quantm.io/www @quantm.io/ui` returns 404 under pnpm 12: bare names resolve from the registry. The `workspace:` protocol is the form that writes the entry. The bench confirmed the landed entry is pnpm's own authorship — a hand-edited entry would fail `pnpm install --frozen-lockfile`.

## Decisions

- The edge form: `workspace:*` replaces the quoted bare form — the quoted command cannot resolve a workspace-only package under pnpm 12 defaults.
- The package name: sv writes the directory basename; `pnpm pkg set name=@quantm.io/www` sets the scoped name. pnpm wrote it, no hand edit.
- The sync collision: after the app tsconfig extended the base, `@nx/js:typescript-sync` blocked the `apps/loop` typecheck gate — the root solution was missing a reference. The recon amendment grounded rexun's root-solution half (a solution file references every project, SvelteKit apps included); `nx sync` wrote the reference. The brief freezes `tsconfig.base.json` only; the solution file was never frozen.
- The script-free manifest: the scaffold's six template scripts leaked four `nx:run-script` targets beside the declared five (`dev`, `preview`, `prepare`, `check:watch`) — core Nx 24 inference, which no plugin exclusion can reach. `pnpm pkg delete scripts` removes them, per the Phase 2 precedent (`libs/ui` and `apps/loop` carry empty scripts).
- The adapter-auto spec: round 1 flagged `^10.0.0` as an undisclosed write and the fix restored the template pin `^8.0.1`. The closing steer revealed the human had set `^10.0.0` and asked for latest deps. `pnpm update --latest` now carries every devDependency at its latest-resolved spec: `@sveltejs/adapter-auto ^10.0.0`, `@sveltejs/kit ^3.7.0`, `@sveltejs/vite-plugin-svelte ^7.4.0`, `svelte ^5.63.0`, `svelte-check ^4.8.2`, `typescript ^7.1.2`, `vite ^8.4.6`. The update reached across the workspace link and bumped `libs/ui`'s `@fontsource/lexend`; that write was reverted — the library is frozen.
- The placeholder barrel: the scaffold's comment-only `src/lib/index.ts` failed `rsvelte lint`'s `no-empty-file` rule. Deleted — no consumer existed. Phase 5 recreates it when it has one.
- The layout strip: the template's `+layout.svelte` carried a favicon import and head icon link; the lifted `app.html` carries the two icon links. Both mechanisms together would ship duplicate, wrong-brand icons. The template's `src/lib/assets/favicon.svg` went with the import. The layout now renders children only.
- The `#lib` imports map: dead config on the deleted barrel — removed with `pnpm pkg delete imports`. The app's lib alias is SvelteKit's `$lib`.
- `static/robots.txt`: template output, kept.
- `apps/www/project.json` indentation: rewritten to 2-space by the `rsvelte format` target during the gate run.
- The lint scope: `rsvelte lint src`, mirroring `libs/ui` — the bare form was a scope-only divergence from both neighbors.

## The gate

| Criterion                            | Result                                                                                                                                                                                                                                                              |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `nx graph` shows the dependency      | `@quantm.io/www → @quantm.io/ui`, static edge, from the manifest entry                                                                                                                                                                                              |
| affected inclusion                   | a change under `libs/ui` includes `@quantm.io/www` in `nx affected -t build` (`--explain` corroborates via the library's inputs)                                                                                                                                    |
| source resolution, both environments | all three specifiers — `@quantm.io/ui`, `./components`, `./styles` — resolve to `libs/ui/src/lib/**` in `client` and `ssr`; `@quantm/source` wins with `libs/ui/dist` present and unchosen; built output inlines the component server-side and hydrates client-side |
| live edge                            | an edit to `hello.svelte` reaches the running dev server in 115 ms, in place, no build, no full reload; SSR auto-reloads on the same file                                                                                                                           |
| shell fidelity                       | served HTML matches the old shell's elements, attributes and order; the only script is SvelteKit's dev bootstrap; favicons sha256-identical to `1196ea5`                                                                                                            |
| the quality gates                    | `nx run-many -t check,lint,format` 7/7; `apps/loop` `build,lint,typecheck` 4/4                                                                                                                                                                                      |
| the target surface                   | `nx show project @quantm.io/www` lists exactly `build`, `serve`, `check`, `lint`, `format`                                                                                                                                                                          |
| the build                            | `nx build @quantm.io/www` passes on the default adapter                                                                                                                                                                                                             |

## Facts for the phases that follow

- The `.` and `./components` export arms carry no `default`. Plain-Node consumers fail loudly. Phase 5 consumes through the app, whose conditions carry `@quantm/source`.
- `theme.css` is postcss-nested plain CSS. The app's vite pipeline carries no postcss contract yet — Phase 5 wires the theme import together with it.
- adapter-auto detects no platform in this workspace: `vite build` completes writing `.svelte-kit/output`, and no `build/` directory appears. Where the site is hosted remains open; every phase so far uses the default adapter.
- `svelte-kit sync` no longer runs on install: the scaffold's `prepare` script was removed with the template scripts. Sync rides the `check` target — a fresh install alone does not materialize `$app/tsconfig`.
- The app's typescript devDependency sits at `^7.1.2`; the root's `~6.0.3` for `apps/loop` is untouched, and the loop gates stay green.

## Risks

- `vite preview` has nothing to serve: adapter-auto writes no `build/` here, and the preview path belongs to the open hosting decision.
- The app types the library from source. If a consumer ever resolves through the `types` or `svelte` arms (both point at `dist/`), it fails until the library is built — the arms carry no `default` and fail loudly by design.
- The typescript devDependency crossed a major (6 → 7) with the latest-deps steer. The `check` target passes with it; the root and `apps/loop` remain on 6.

## Verification

Run by the bench across two rounds, 2026-12-26, on the worktree off base `4b6a83d`, pnpm 12.29.0 — every round-1 and round-2 check below was run by the judges, none trusted from the builder's reports; the builder's own gate runs in the fixed report were live with `--skip-nx-cache`.

After the closing steer set the dependencies to latest, the builder re-ran the gates on the final bytes: workspace in sync; `check,lint,format` 7/7; `apps/loop` `build,lint,typecheck` 4/4; `nx build @quantm.io/www` green; the `hello.svelte` probe round-tripped through the running dev server — edit visible, revert restored, `libs/ui` left clean.

| #   | Check                                                                    | Result                                                                                                                         |
| --- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `nx run-many -t check,lint,format`, cache bypassed                       | 7/7, both rounds                                                                                                               |
| 2   | `nx run-many -t build,lint,typecheck -p @quantm.io/loop`, cache bypassed | 4/4, both rounds                                                                                                               |
| 3   | the graph edge and the affected inclusion                                | green, both rounds; counterfactual replay on the fixed state confirmed the five-target surface                                 |
| 4   | source resolution, both environments, all three specifiers               | green — sourcemaps cite `libs/ui/src/lib/**`; `@quantm/source` wins with `dist` present                                        |
| 5   | the live edge                                                            | 115 ms in-place update, SSR auto-reload, no build, no full reload; re-proven on the final bytes by the builder's closing probe |
| 6   | shell fidelity                                                           | elements, attributes and order identical to `1196ea5`; favicons sha256-identical                                               |
| 7   | `nx show project @quantm.io/www`                                         | exactly five targets, script-free manifest                                                                                     |

## References

- [01-sveltekit-modern-tooling.md](01-sveltekit-modern-tooling.md) — the governing proposal
- [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 4 — the governing plan
- [02-implementation-plan-plan.04.brief.md](02-implementation-plan-plan.04.brief.md) — the node brief
- [05-sveltekit-modern-tooling-changelog.md](05-sveltekit-modern-tooling-changelog.md) — the Phase 3 record this builds on
