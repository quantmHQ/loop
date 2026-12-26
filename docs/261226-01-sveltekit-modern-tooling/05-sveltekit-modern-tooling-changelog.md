# The UI library: the illustrations ported and the typed registry exported

## What changed

The library gains the site's illustration cargo and its registry. Nine Svelte components port from `quantm/web` at `1196ea5` — the hero image and the four feature pairs — as static imports behind one typed registry, exported through the existing `.` entry.

| Where                              | Content                                                                                                                                                                                                                     |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `libs/ui/src/lib/illustrations/**` | the nine ported components (`hero-image`, and the `merge-queue` / `changeset` / `immutable-infra` / `progressive-rollouts` `--image` / `--icon` pairs), kebab-case names, two-script pattern, house-formatted — 4,116 lines |
| `libs/ui/src/lib/illustrations.ts` | the typed registry: `Illustration`, `FeatureIllustration`, `Illustrations`, `illustrations` — `hero` plus the four old feature keys, every member required                                                                  |
| `libs/ui/src/lib/index.ts`         | one line: the registry star-export rides the existing `.` entry                                                                                                                                                             |

No dependency enters. `theme.css`, `package.json`, `project.json`, `nx.json` and the lockfile are byte-identical to Phase 2 — nothing outside `libs/ui` changed.

## The format pass

The port landed byte-exact from `1196ea5` — line counts 773/525/1744/1339/1131 against the sources, plus the uniform two-script split (+2 lines each). It was re-delivered through the house format pass: attribute collapsing and import re-sort only, 5,660 → 4,116 component lines; no element, text or attribute changed. Fidelity was confirmed at token and markup-event granularity — 1,363 markup events, zero diffs — by the review bench across both rounds. The cost of skipping the pass up front was one red round: the format gate failed on the byte-exact delivery and closed on the formatted one, with idempotence proven (the cargo's sha identical across further format passes — the writer is a no-op on format-clean cargo).

## Decisions

- The re-scope (R13, under the human's steer): the library's `components/` holds building blocks — rexun's model, where `apps/website/src/lib/ui` carries the primitives and page sections live app-side. In scope: the nine illustration components and the typed registry. Deferred out of every phase: the four sections, `Logo`, `SwitchTheme` and its store, their styles, and every token declaration — they return with the theming system, later work, not this plan.
- R9, R10 and the revised R11 are moot: their consumers left with the re-scope. The four ruled packages (`lucide-svelte`, `svelte-persisted-store`, `@icons-pack/svelte-simple-icons`, `postcss-nested`) have no remaining consumer, so no dependency enters.
- The old runtime mechanism is not carried: `import.meta.glob` in `onMount` with its `@ts-expect-error` suppressions is replaced by the static registry; the keys are verbatim from `+page.ts`'s components map at `1196ea5`.
- The registry is exhaustive by construction — every member required, no `any`, no cast — so a missing illustration is a type error on the `check` target.

## The record's open items

| Item in the record                      | Answer | Evidence                                                                                                                                                                             |
| --------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Section fidelity                        | yes    | bench (Porting engineer, two rounds): element tree 9/9 identical; markup identity normalized-blank-lines-only byte-identical pre-format; 1,363 markup events, zero diffs post-format |
| a missing illustration is a type error  | yes    | bench (Type-system designer, two rounds): the probe (registry minus `ChangesetImage`) exits 1 — `TS2741` names the missing key; baseline and byte-exact restore exit 0               |
| dependency direction and export surface | yes    | bench (Dependency auditor, two rounds): import graph clean over all 19 files, zero forbidden imports, entry unchanged, nothing outside `libs/ui`                                     |
| the quality gates                       | yes    | bench: `check,lint,format` 3/3 live `--skip-nx-cache`; `apps/loop` `build,lint,typecheck` 4/4                                                                                        |

## Facts for the phases that follow

- The registry carries five interface members: the four old feature keys (`mergequeue`, `changesets`, `immutableinfra`, `progressiverollouts`) plus `hero` — the brief's "four keys" reads as the four old feature keys.
- The `.` arm has no `default` (Phase 2's design): Phase 4's `vite.config.ts` conditions restatement remains load-bearing.
- Phase 5 per R13: no section assembly; the load contract and the blog stand; no open-props import.
- Phase 6 stands minus `social_click` / `banner_click` — the events' carriers were the sections, now superseded.

## Risks

- The illustration sources stand at `1196ea5` in `quantm/web`; the `svgs/` directory is clean in that tree while the lifted-file set is not. The port was grounded through `git show` per R12, and the five large files were ported by redirecting the `git show` output to the target before the script-block edit.

## Verification

Run by the bench across two rounds, 2026-12-26, on the worktree off base `1251409`, pnpm 12.29.0 — every check below was run by the judges, none trusted from the builder's reports; the builder's own gate runs in the fixed report were live with `--skip-nx-cache`:

| #   | Check                                                                    | Result                                                                                                              |
| --- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| 1   | `nx run-many -t check,lint,format -p @quantm.io/ui`, cache bypassed      | 3/3, both rounds                                                                                                    |
| 2   | `nx run-many -t build,lint,typecheck -p @quantm.io/loop`, cache bypassed | 4/4, both rounds                                                                                                    |
| 3   | format idempotence                                                       | proven by the builder's run and re-proven by the judge's: the cargo's sha is identical across further format passes |
| 4   | the missing-entry probe                                                  | exit 1, `TS2741` naming the missing key; byte-exact restore exits 0                                                 |
| 5   | markup fidelity through the format pass                                  | 1,363 markup events, zero diffs                                                                                     |

## References

- [01-sveltekit-modern-tooling.md](01-sveltekit-modern-tooling.md) — the governing proposal
- [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 3 — the governing plan
- [02-implementation-plan-plan.03.brief.md](02-implementation-plan-plan.03.brief.md) — the node brief
- [04-sveltekit-modern-tooling-changelog.md](04-sveltekit-modern-tooling-changelog.md) — the Phase 2 record this builds on
