---
title: 'install-first changelog'
description: 'workflows resolve from installed homes only; --install copies the bundled tree as-is; cmds and probes follow the installed roots; the dev sync materializes the repo copy'
---

# install-first changelog

## Summary

Stage 01 lands: the package's workflows become the install source, never a runtime root. Before this change `scan()` served `workflows/` entries straight from the bundled root — pages living wherever npm cached the package, at hashed absolute paths, uneditable and unowned. After it, workflow lookup is exactly the two installed homes, `{project}/.agents/quantm/workflows` and `~/.agents/quantm/workflows`, project winning, and `--install {harness}` is what puts them there. Unreleased; the app `CHANGELOG.md` records it at the next release cut.

## Resolution

`apps/loop/src/tools/loop/entries.ts` exports `installed(dirs)` — the roots minus the bundled seed — and `scan()` walks only the installed roots. The seed's entire scan contribution was `workflows/` (`_os` is skipped by the `_` prefix; `agents` and `skills` by name), so one filter retires the whole bundled surface. `roots()` itself keeps the seed: the nunjucks environment still renders from it, which is what lets an installed `.njk` page reach `_os` partials — rendering and scanning are different pipes, and only scanning is install-first.

`apps/loop/src/tools/loop/leap.ts` wraps the `cmds` and `probes` chains in the same filter: `cmds.toml` and `probes.yaml` ship beside the workflows that need them, so they resolve from the installed homes too. Until `--install` runs, `loops` returns nothing, `leap` answers `not_found`, and cmds and probes answer `no_commands` and `no_probes` — the design's stated end state, now asserted by tests instead of tolerated by accident.

## The copy

`apps/loop/src/install/plan.ts` gains `workflows()` — the bundled `workflows/` tree walked into a `{relative → text}` map, the `record()` pattern, as-is: no rendering, every extension, `_cmds/` included when it exists. `workflowsCopy()` plans one harness-less action of a new kind `'workflows'`, the `configure` shape: global scope targets `~/.agents/quantm/workflows`, `--project` targets `{cwd}/.agents/quantm/workflows`. State rolls up exactly like a skill folder — `same` only when every file matches, any differing file makes it a conflict, `--force` overrides — so an edited installed workflow is never silently clobbered, and every write lands through `put()` with its `.bak` backup. `run.ts` applies the files; the preview names a `Workflows (scope)` group and the summary line prints a `✓/✗/=` Workflows row like any harness's — a scope-level failure reports itself and exits 1; a failure exits 1 like any other action.

## The dev sync

`apps/loop/src/dx/opencode.ts` now materializes the workflows copy too. The sync writes the installer's project-scope paths so a path change cannot fork the installer and the sync; `.agents/quantm/workflows` joins that set with the sync's own semantics — always overwrites, no `.bak`, no conflict check, git is the undo — plus the symlink guard, now per file. This repository's own `.agents/quantm/workflows` was empty; without this the repo's sessions lose `loops` and `leap` the moment the bundled root stops serving them.

## Out of scope

Updates are re-install; there is no `--update`, no versioning, no override policy — the package is 0.0.x and the shipped workflows are alpha. A marketplace, `_cmds/` content, and baking tokens into installed pages are later stages of this ADR.

## Verification

- `pnpm exec nx test loop` — 17 suites, 160 tests, green, uncached. New assertions pin the rule: `scan([BUNDLE])` yields no workflow entries; the bundled-only `leap` answers `no_probes` and `no_commands`; the workflows action plans once, targets the right scope root, and rolls up `new`/`same`/`conflict`; `loops`, `entries`, and `leap` suites fly against installed-home fixtures instead of the seed.
- `pnpm exec nx run-many -t build` — green.
- `pnpm nx lint loop` — green.

## Open

The compiled okfs domain pages (`control-plane`, the `workflows` scope table) still name the bundled root as a runtime root — refresh them through the okf compiler in a follow-up flight.
