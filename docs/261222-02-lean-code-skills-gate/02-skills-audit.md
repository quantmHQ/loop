# leap.ts: skills audit and fix direction

## Symptom

`apps/loop/src/tools/loop/leap.ts` was produced with the [typescript](../../.agents/skills/typescript) and [standards](../../.agents/skills/standards) skills loaded and violates both, plus SRP, KISS, and DRY: an inline object type in a signature, casts where guards would narrow, one function carrying seven responsibilities, the workflow-ref shape declared three times, a record guard hand-rolled six times repo-wide, roughly 25 lines of dead re-parse, and four different invalid-data policies in one concept. The first corrective plan violated the same naming policy in its own draft (`isRecord`); the failure class is not write-only.

## Traced path

Surface to origin — every stop is greppable evidence, not judgment.

### Skill violations

| Violation                                                     | Rule                           | Evidence                                                                                                                                                                       |
| ------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Inline object type in `seek`'s signature                      | typescript: no inline types    | [leap.ts:31](../../apps/loop/src/tools/loop/leap.ts#L31)                                                                                                                       |
| Unnamed facts shape, second copy of the config's return       | typescript: no inline types    | [leap.ts:16](../../apps/loop/src/tools/loop/leap.ts#L16), [config.ts:155](../../apps/loop/src/config.ts#L155)                                                                  |
| One concept, three names (`facts`, `context`, unnamed inline) | typescript: no double jeopardy | [leap.ts:202](../../apps/loop/src/tools/loop/leap.ts#L202), [leap.ts:49](../../apps/loop/src/tools/loop/leap.ts#L49), [leap.ts:16](../../apps/loop/src/tools/loop/leap.ts#L16) |
| `command` renamed to `lead` mid-destructure, under a cast     | typescript: one precise word   | [leap.ts:71](../../apps/loop/src/tools/loop/leap.ts#L71)                                                                                                                       |
| Plural-noun ref interfaces for single objects                 | typescript: naming             | [leap.ts:19](../../apps/loop/src/tools/loop/leap.ts#L19), [leap.ts:25](../../apps/loop/src/tools/loop/leap.ts#L25)                                                             |
| `cmds(data.cmds, ...)` noun stutter at dispatch               | typescript: no double jeopardy | [leap.ts:227](../../apps/loop/src/tools/loop/leap.ts#L227), [leap.ts:231](../../apps/loop/src/tools/loop/leap.ts#L231)                                                         |

### SRP

| Construct | Lines | Jobs                                                                                                                                                   |
| --------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cmds`    | 75    | root-walk, warn channel, record validation, string-vs-table dispatch, `_cmds` existence probe, `{okf}`/`{adrs}` substitution, failure-policy selection |
| `leap`    | 80    | re-parse, error formatting, four-way dispatch, index build, render, miss hint                                                                          |
| `probes`  | 24    | root-walk, validation, formatting                                                                                                                      |

### DRY

| Concept                                        | Copies                 | Locations                                                                                                                                                                                                                                                                                                                                                |
| ---------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workflow-ref shape                             | 3                      | [leap.ts:19](../../apps/loop/src/tools/loop/leap.ts#L19), [leap.ts:25](../../apps/loop/src/tools/loop/leap.ts#L25), [leap.ts:31](../../apps/loop/src/tools/loop/leap.ts#L31) — [schemas.ts:45](../../apps/loop/src/tools/loop/schemas.ts#L45) owns the contract                                                                                          |
| Record guard                                   | 4 in-file, 6 repo-wide | [leap.ts:60](../../apps/loop/src/tools/loop/leap.ts#L60), [leap.ts:65](../../apps/loop/src/tools/loop/leap.ts#L65), [leap.ts:70](../../apps/loop/src/tools/loop/leap.ts#L70), [leap.ts:130](../../apps/loop/src/tools/loop/leap.ts#L130), [config.ts:50](../../apps/loop/src/config.ts#L50), [sources.ts:19](../../apps/loop/src/install/sources.ts#L19) |
| Root-walk, read, format, join, `no_*` fallback | 2                      | [leap.ts:53](../../apps/loop/src/tools/loop/leap.ts#L53) (`cmds`) vs [leap.ts:125](../../apps/loop/src/tools/loop/leap.ts#L125) (`probes`)                                                                                                                                                                                                               |
| `[tag]` warn closure                           | 2 in-file, 3 repo-wide | [leap.ts:51](../../apps/loop/src/tools/loop/leap.ts#L51), [leap.ts:123](../../apps/loop/src/tools/loop/leap.ts#L123), [config.ts:124](../../apps/loop/src/config.ts#L124) — [datafile.ts:12](../../apps/loop/src/core/datafile.ts#L12) exports `Warn` and [config.ts:44](../../apps/loop/src/config.ts#L44) re-invents it                                |
| Key-presence checks                            | 6 for 4 keys           | [leap.ts:204](../../apps/loop/src/tools/loop/leap.ts#L204), again at [leap.ts:226](../../apps/loop/src/tools/loop/leap.ts#L226)                                                                                                                                                                                                                          |
| Facts shape                                    | 2                      | [leap.ts:16](../../apps/loop/src/tools/loop/leap.ts#L16), [config.ts:155](../../apps/loop/src/config.ts#L155)                                                                                                                                                                                                                                            |
| `scan(dirs)` per miss                          | 2                      | [leap.ts:236](../../apps/loop/src/tools/loop/leap.ts#L236) builds the index; `nearest` at [leap.ts:176](../../apps/loop/src/tools/loop/leap.ts#L176) rescans                                                                                                                                                                                             |
| `installed(dirs)`                              | 2                      | [leap.ts:227](../../apps/loop/src/tools/loop/leap.ts#L227), [leap.ts:231](../../apps/loop/src/tools/loop/leap.ts#L231)                                                                                                                                                                                                                                   |

### KISS

| Finding                                                                                                                         | Evidence                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dead double-validation: the four-schema ternary, its error branch, and `parsed.data` can only succeed — the server parses first | [main.ts:70](../../apps/loop/src/main.ts#L70) registers `inputSchema: LEAP_SCHEMA`; [docs.ts:29](../../apps/loop/src/tools/docs/docs.ts#L29) is the house pattern consuming `input` directly; the dead block is [leap.ts:203](../../apps/loop/src/tools/loop/leap.ts#L203)–222            |
| Nested ternary schema pick                                                                                                      | [leap.ts:204](../../apps/loop/src/tools/loop/leap.ts#L204)–210                                                                                                                                                                                                                            |
| Type-checker guard carried by a two-line apology comment                                                                        | [leap.ts:255](../../apps/loop/src/tools/loop/leap.ts#L255)–261                                                                                                                                                                                                                            |
| `Record<string, unknown>` facts param forcing four runtime `typeof` checks, plus a dead `= {}` default                          | [leap.ts:49](../../apps/loop/src/tools/loop/leap.ts#L49), [leap.ts:97](../../apps/loop/src/tools/loop/leap.ts#L97)–98                                                                                                                                                                     |
| Casts where a guard would narrow                                                                                                | [leap.ts:61](../../apps/loop/src/tools/loop/leap.ts#L61), [leap.ts:71](../../apps/loop/src/tools/loop/leap.ts#L71)                                                                                                                                                                        |
| Four invalid-data policies in one concept                                                                                       | [leap.ts:81](../../apps/loop/src/tools/loop/leap.ts#L81) warn+emit, [leap.ts:92](../../apps/loop/src/tools/loop/leap.ts#L92) warn+coerce, [leap.ts:110](../../apps/loop/src/tools/loop/leap.ts#L110) warn+stringify, [leap.ts:135](../../apps/loop/src/tools/loop/leap.ts#L135) warn+drop |
| Redundant annotation restating inference                                                                                        | [leap.ts:240](../../apps/loop/src/tools/loop/leap.ts#L240)                                                                                                                                                                                                                                |
| Single-use `scan` intermediate                                                                                                  | [leap.ts:236](../../apps/loop/src/tools/loop/leap.ts#L236)                                                                                                                                                                                                                                |
| Mutation chain for a two-replacement substitution                                                                               | [leap.ts:94](../../apps/loop/src/tools/loop/leap.ts#L94)–100                                                                                                                                                                                                                              |

### What holds

Naming is compliant throughout — one word, lowercase, zero camelCase, UPPER_SNAKE constants. `seek` carries one job. `distance`, `score`, `nearest`, and `missing` are tight and module-local. The `missing()` message sniff stays: its docblock states the contract ([leap.ts:188](../../apps/loop/src/tools/loop/leap.ts#L188)). Docblock style matches the repo's.

## Root cause

The file re-validates invariants its contracts already guarantee: the server parses input against `LEAP_SCHEMA` before the callback runs ([main.ts:70](../../apps/loop/src/main.ts#L70)), [schemas.ts](../../apps/loop/src/tools/loop/schemas.ts) owns the wire shapes the interfaces restate, and the config owns the facts shape the inline literal restates ([config.ts:155](../../apps/loop/src/config.ts#L155)). [docs.ts:29](../../apps/loop/src/tools/docs/docs.ts#L29) shows the house pattern — consume the parsed input directly. Defense placed where the contract already holds breeds the rest: the hand-rolled copies, the four policies, the workaround comments. Any new key, shape, or policy re-enters through another hand-rolled copy instead of the owning contract — that is the property that made every trigger fatal.

## Fix direction

Three rulings are settled; each carries its ground.

1. One invalid-data policy, warn-and-drop, across `cmds` and `probes`. Ground: the owner ruled for one unified pattern across files on similar structures. Live usage supports it — every cmds file in the tree passes only strings ([okf/lint/cmds.toml](../../.agents/quantm/workflows/okf/lint/cmds.toml), [core/eval/cmds.toml](../../.agents/quantm/workflows/core/eval/cmds.toml)); numeric args do not exist, quoting is the author's remedy, and the warn is the feedback.
2. One record guard, shared, retrofitted at every copy. Ground: the owner ruled SRP, DRY, KISS; six copies exist across three files.
3. The guard is `record` — narrow-or-`undefined`, the house pattern for absence ([entries.ts:26](../../apps/loop/src/tools/loop/entries.ts#L26) `stat`, [datafile.ts:23](../../apps/loop/src/core/datafile.ts#L23) `read`). CamelCase predicates (`isRecord`) are out of policy. Callers compose their own fallback: `?? {}` in config and sources, `continue` in the walk.

Per file:

- [core/datafile.ts](../../apps/loop/src/core/datafile.ts) — export `record` beside the loader whose `Loaded.data` every call site narrows.
- [leap.ts](../../apps/loop/src/tools/loop/leap.ts) — dispatch on the pre-parsed input (delete the block at [leap.ts:203](../../apps/loop/src/tools/loop/leap.ts#L203)–222); derive the ref types from [schemas.ts](../../apps/loop/src/tools/loop/schemas.ts) with `z.infer`; one shared root-walk under `cmds` and `probes`; `interface Facts` replacing the weakened param; property access over destructure renames; one module-level warn factory on datafile's `Warn`; warn-and-drop at every cmds edge; the scanned entries passed into `nearest`; the not_found tail restructured to kill the guard and its comment.
- [config.ts](../../apps/loop/src/config.ts), [sources.ts](../../apps/loop/src/install/sources.ts) — `table` delegates narrowing to `record`.

Behavior changes: exactly three cmds edges move to warn-and-drop — missing `_cmds` file, non-string arg, entry that is neither string nor table. The wire contract, root precedence, and the not_found/did-you-mean pair are unchanged.

Verification: [leap.spec.ts](../../apps/loop/src/tools/loop/leap.spec.ts), [schemas.spec.ts](../../apps/loop/src/tools/loop/schemas.spec.ts), and [entries.spec.ts](../../apps/loop/src/tools/loop/entries.spec.ts) already cover the dispatch and policy paths; no new tests.

Scale call: 278 → ~150 lines; radius is four files (`core/datafile.ts`, `leap.ts`, `config.ts`, `sources.ts`); [schemas.ts](../../apps/loop/src/tools/loop/schemas.ts) and [entries.ts](../../apps/loop/src/tools/loop/entries.ts) untouched. Not yet implemented — this record carries the ruling, not the diff.

## Outside-scope findings

- [leap.spec.ts:41](../../apps/loop/src/tools/loop/leap.spec.ts#L41) parses with `LEAP_SCHEMA` before invoking the tool, mirroring the server's defense — the dead re-parse is invisible to the tests.

## References

- [typescript skill](../../.agents/skills/typescript)
- [standards skill](../../.agents/skills/standards)
