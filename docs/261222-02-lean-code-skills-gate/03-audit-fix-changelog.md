# audit fix changelog

## Summary

The audit's fix direction landed with one ruling replaced: invalid data in `cmds` and `probes` warns and keeps, never drops. `core/` now imports only `node:`, third-party packages, and `core/`, which removes both namespace cycles that ran through `core/prompts.ts`. One answer changed on the wire: a non-string probe request is returned instead of skipped.

## What changed

`leap({ probes })` is the only answer that differs. A probe whose request is not a string is returned as `probe: <json>` beside a `[probes]` stderr warning; before, the entry was left out. `count: 3` in a probes file now answers `count: 3` on its own line ([leap.ts:139](../../apps/loop/src/tools/loop/leap.ts#L139), [leap.spec.ts:407](../../apps/loop/src/tools/loop/leap.spec.ts#L407)).

`leap({ cmds })` returns the same lines, the same `[cmds]` warnings, and keeps the same root precedence. Its internals are reorganized:

| Concept              | Before                                                                                                 | After                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Table narrowing      | Four hand-rolled checks in `leap.ts`, one each in `config.ts`, `install/sources.ts`, `install/edit.ts` | `record` in [datafile.ts:15](../../apps/loop/src/core/datafile.ts#L15): narrow-or-`undefined`, arrays excluded                                                    |
| Leap dispatch        | A four-schema re-parse of input the server already validated, with an unreachable error branch         | `'cmds' in input` and `'probes' in input` on the parsed value ([leap.ts:212](../../apps/loop/src/tools/loop/leap.ts#L212))                                        |
| Workflow-ref types   | `Cmds` and `Probes` interfaces plus an inline parameter type                                           | `z.infer` from `schemas.ts`: `Workflow`, `CmdsForm`, `ProbesForm`, `Level` ([leap.ts:21](../../apps/loop/src/tools/loop/leap.ts#L21))                             |
| Root walk            | One loop in `cmds`, one in `probes`                                                                    | `walk` with a `keep` callback naming the table a root must hold ([leap.ts:58](../../apps/loop/src/tools/loop/leap.ts#L58))                                        |
| Table-shaped command | Assembled inline in `cmds`                                                                             | `line` ([leap.ts:78](../../apps/loop/src/tools/loop/leap.ts#L78))                                                                                                 |
| Cmds facts           | An inline `{ adrs, okf }` shape declared in `leap.ts` and `config.ts`                                  | `Facts` in [config.ts:153](../../apps/loop/src/config.ts#L153)                                                                                                    |
| Warn closures        | Two per-call closures in `leap.ts`, a local `Warn` type in `config.ts`                                 | One factory, `tagged` ([leap.ts:52](../../apps/loop/src/tools/loop/leap.ts#L52)); `Warn` exported from [datafile.ts:12](../../apps/loop/src/core/datafile.ts#L12) |
| Miss hint            | `scan(dirs)` ran a second time on every page miss                                                      | `nearest` takes the entries already scanned ([leap.ts:180](../../apps/loop/src/tools/loop/leap.ts#L180))                                                          |

The narrowed reads outside `leap.ts` keep their fallbacks: `table` in [config.ts:49](../../apps/loop/src/config.ts#L49) and [sources.ts:20](../../apps/loop/src/install/sources.ts#L20) compose `?? {}`; `entry` in [edit.ts:18](../../apps/loop/src/install/edit.ts#L18) returns `undefined`.

### Layering

| Import                                      | Before                                                 | After                                                                                                                                                                                                            |
| ------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/prompts.ts` → `tools/loop/entries.js` | Imported `roots` for default parameters no caller used | Default parameters deleted from `env` and `record`; no import                                                                                                                                                    |
| `core/prompts.ts` → `install/args.js`       | `Client = Harness \| 'antigravity'`                    | `Client` names the four flywheel templates in core ([prompts.ts:33](../../apps/loop/src/core/prompts.ts#L33)); `Harness = Exclude<Client, 'antigravity'>` in [args.ts:3](../../apps/loop/src/install/args.ts#L3) |

The namespace cycles `core ⇒ tools/loop ⇒ core` and `core ⇒ install ⇒ core` no longer exist. `Harness` still resolves to `'opencode' | 'claude' | 'cursor'`; its five consumers in `install/` are not edited.

## Cost

- `leap.ts` is 253 lines, down from 278, not the ~150 the audit estimated. The table-entry assembly moved out as `line` instead of shrinking.
- A cmds call reads through four functions: `cmds` → `walk` → `read`, and `cmds` → `line`.
- Reads are unchanged: `walk` stops at the first winning root as both loops did, and a page miss scans the entries once instead of twice.

## Decisions

- Ruling: invalid data warns and keeps. [ADR-261215-02](../261215-02-cmds-tools-dir/index.md) stands and the owner confirmed it for this change. The first ruling of [02 — skills audit](02-skills-audit.md) — warn-and-drop across both resolvers, moving three cmds edges — is superseded. `cmds` keeps its existing behavior; `probes` adopts the same stance.
- Ruling: every copy of the guard is retrofitted. The audit counted six hand-rolled guards across three files; `entry` in `install/edit.ts` is a seventh and now delegates to `record`.
- `Facts` lives in `config.ts`, the module that produces it, so `leap.ts` imports downward and `config.ts` imports nothing from `tools/`.
- The ref types are derived inside `leap.ts`; `schemas.ts` is not edited, as the audit's radius held.
- The not_found tail carries no guard. `noUncheckedIndexedAccess` is off under the repo's TypeScript 6.0.3 configuration, so `candidates[0]` is typed non-optional; the guard and its comment were deleted with nothing replacing them.
- Tests: the audit expected none new. `record` is new logic with a branch, so it has one test ([datafile.spec.ts:7](../../apps/loop/src/core/datafile.spec.ts#L7)); the probes change flipped one ([leap.spec.ts:407](../../apps/loop/src/tools/loop/leap.spec.ts#L407)).

## Risks

- `nx lint` fails on one error outside this change: [report.spec.ts:12](../../apps/loop/src/install/report.spec.ts#L12), `no-control-regex` on a regex that strips ANSI color codes. `--fix` does not repair it, and the base commit fails the same way.
- The knowledge base still describes the old probes behavior: [control-plane.md:73](../../.okfs/domains/control-plane.md#L73) reads "a non-string request warns and skips its entry". It needs an okf compiler refresh.
- No lint rule guards the layering. An import from `core/` into another directory compiles and tests green.

## Opportunities

Observed and not implemented — outside the audit's fix direction and the layering:

| Finding                                                                                                                            | Where                                                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Entry points import sideways into `tools/` and `install/` (`BUNDLE`, `roots`, `read`, `version`); no cycle today                   | `install/plan.ts`, `install/run.ts`, `dx/sync.ts`                                                                    |
| Two BM25 rankers; only the core one has a spec                                                                                     | `core/ranker.ts`, `tools/okf/ranker.ts`                                                                              |
| `idx`, `search`, `show` are copy-adapted between docs and okf; `exists` has diverged                                               | `tools/docs/`, `tools/okf/`                                                                                          |
| Project-root discovery on the same `.agents/quantm` marker exists twice                                                            | [config.ts:52](../../apps/loop/src/config.ts#L52), [entries.ts:35](../../apps/loop/src/tools/loop/entries.ts#L35)    |
| The spec parses every input with `LEAP_SCHEMA` before calling the tool, so a reintroduced tool-side parse would be invisible to it | [leap.spec.ts:41](../../apps/loop/src/tools/loop/leap.spec.ts#L41)                                                   |
| An inline `{ dirs: string[] }` parameter type — the audit's inline-type class, outside its radius                                  | [loops.ts:27](../../apps/loop/src/tools/loop/loops.ts#L27)                                                           |
| A `.ts` extension on a relative import; every other relative import uses `.js`                                                     | [ranker.ts:1](../../apps/loop/src/tools/okf/ranker.ts#L1)                                                            |
| `filename` joins into `_cmds/` without a confinement check                                                                         | [leap.ts:89](../../apps/loop/src/tools/loop/leap.ts#L89)                                                             |
| Two `record` exports in core: the guard and the skill-record builder                                                               | [datafile.ts:15](../../apps/loop/src/core/datafile.ts#L15), [prompts.ts:10](../../apps/loop/src/core/prompts.ts#L10) |

## Verification

- `pnpm exec nx test loop` — 20 suites, 197 tests, green with the cache skipped.
- `pnpm exec nx run-many -t build` — green.
- `tsc -p apps/loop/tsconfig.app.json --noEmit` — clean; `oxfmt --check` — clean on the changed files.
- The `record` test fails when the array exclusion is removed from the guard.
- `grep -rnE "from '\.\./(tools|install|dx)" apps/loop/src/core` — no matches.

## References

- [ADR-261215-02 — cmds-tools-dir](../261215-02-cmds-tools-dir/index.md): the never-drop rule and the cmds table shape.
- [01 — lean/code skills gate retrospective](01-lean-code-skills-gate-retrospective.md): the open policy question this change closes.
- [02 — skills audit](02-skills-audit.md): the ledger and the fix direction this change implements.
