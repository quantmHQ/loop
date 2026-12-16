---
title: 'cmds tables changelog'
description: 'stages 03/04 landed — table-shaped cmds entries with engine-resolved `_cmds/` paths and config paths; args as hints; the mechanical lint ships beside okf/lint and runs against the bundle'
---

# cmds tables changelog

## Summary

Stages 03 and 04 land: `cmds.toml` step tables accept a table shape beside the shipped string — `command`, `filename`, `args` — and the resolver returns real paths: the `_cmds/` file beside the winning cmds.toml, and `{okf}`/`{adrs}` from the config paths the engine already passes to pages. Args travel as hints; the flying LLM resolves them. The okf/lint mechanical lint stops being a promise: the script ships in `_cmds/`, `net-state` binds it, and `loopback` folds every edit back to source. Unreleased; the app `CHANGELOG.md` records it at the next release cut.

## The table shape

`apps/loop/src/tools/loop/leap.ts` — `cmds()` gains a `context` param wired to the same `paths(config)` object `main.ts` passes the pages. String entries return untouched. Table entries assemble `command` + the absolute path of `_cmds/<filename>` + `args`, joined with single spaces; `filename` is an engine fact (the winning root owns it, no cross-root search), `{okf}`/`{adrs}` are config facts (the same source the pages receive), and every other `{braced}` word travels verbatim as a hint. The resolver never drops: a missing `_cmds/` file or a primitive where a command was meant warns loudly on stderr and the line still returns, miss visible; `no_commands` answers only an empty table. `command` alone is a whole shell line (`"nx typecheck project"`).

## The lint port

`mechanical.py` (renamed from `mechincal.py`): `--wiki` (default `adrs/wiki`, the home layout preserved) threads through page walking, `--changed`'s git pathspec, and two checks that misfired on a moved wiki; ADR links accept `docs/<adr>/index.md` beside `src/<slug>/index.md`; `@rexun/` generalizes to the scoped-package shape; `--root` defaults to `git rev-parse --show-toplevel` — the old 3-dirnames-up default was correct only in the script's original `adrs/tools/` home and silently linted zero pages from `_cmds/`. The `okf/lint` binding:

```toml
[net-state.lint]
command = "python3"
filename = "mechanical.py"
args = ["--wiki", "{okf}", "--changed"]
```

First real run: `10 pages · 1 clean · 9 failing · 276 failures · 17 warnings` — the bundle's pre-existing state, finally visible to a tool instead of an agent's judgment.

## The dev loop

`pnpm nx loopback @quantm.io/loop` (`apps/loop/src/dx/loopback.ts`) folds the installed tree back into the seed — always-overwrite, per-file symlink guard, and now creating target directories: the first real fold failed with ENOENT creating `_cmds/` on the src side, and the missing `mkdirSync` went in. Edit the owned artifact, fold, commit; stage 01's forward sync carries the seed back out. `__pycache__/` and `*.py[cod]` join `.gitignore` — script runs regenerate bytecode in `_cmds/`, loopback still copies it as an ignored file (as-is semantics kept).

## Deltas from the design, recorded

- The binding's first cut bound step `mechanical` — not a charter step; rebound to `net-state`, the design example's own step, so real lint flights pull the command.
- `{okf}`/`{adrs}` are a post-landing amendment (`04-cmds-config-paths-design.md`): config paths are the `filename` class of fact — engine-held, not judgment — so the resolver resolves them instead of leaving the path to a hint.
- The mechanical lint never ran inside a flight before this stage: the pages referenced it by name, the script lived in neither the seed nor an installed home. It was a hand-run tool from a repo whose layout (`adrs/wiki`, `@rexun/` packages) this bundle only approximates.

## Verification

- `pnpm exec nx test loop` — 17 suites, 164 tests, green uncached; the `leap cmds` block covers both shapes in one step, the absolute `_cmds/` path, `{okf}`/`{adrs}` resolution, hint pass-through, missing-file warn-and-return.
- `tsc -p apps/loop/tsconfig.app.json --noEmit` clean; `pnpm exec nx run-many -t build` green.
- `python3 _cmds/test_mechanical.py` — 4/4 (docs links pass and bare ADR caught, scoped package counted, `--changed` honors `--wiki`, root defaults to the git toplevel).
- Fresh-install E2E: install copies `_cmds/` as-is and `cmds` returns the absolute installed path; `{okf}` substitution is unit-pinned — a restarted harness serves it live.

## Parked

The okfs `domains/workflows` page still documents the string shape only — an okf-compiler refresh, outside this stage's charter.
