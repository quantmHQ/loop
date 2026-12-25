---
title: 'qtm DSL — compiler extract'
description: 'Compiler-related material extracted from 01-consolidated.md'
---

# qtm DSL — compiler extract

Extracted from [01-consolidated.md](01-consolidated.md).

## Boundaries

- `Boundary`: emits charter prompt, JIT step prompts, and launch metadata; no runtime or evaluator.
- `Boundary`: `guard`, `until`, `each`, `carry`, `resume`, `overflow`, and `halt` remain charter statements interpreted by the flight/control plane.
- `Boundary`: future step bodies stay JIT; source may contain them, delivery does not inline them.
- `Boundary`: `cmds` and `probes` keep their existing resolver/visibility contracts.
- `Choice`: compile-time selection is exact string equality over declared params. No expression language, no template slots, no interpolation in prose.

## Compilation contract

The base is [04-distributed-systems.md](03-improved/04-distributed-systems.md): atomic module ownership, pure compile over `(module, params)`, variant identity, a closed emission surface, and static invariants for every join.

- Root precedence selects the whole module. The first root containing the module path owns `.qtm` source and sibling data (`cmds.toml`/`cmds.yaml`, `probes.toml`/`probes.yaml`, `_cmds/`, `_probes/`). Mixed root resolution is invalid.
- A failed match prunes the branch before delivery. A held match splices its children and removes the wrapper.
- `target` resolves to a workflow symbol at compile time.

## Delivery

Compilation emits exactly three artifact classes.

| Artifact        | Contains                                                  | Cost                               |
| --------------- | --------------------------------------------------------- | ---------------------------------- |
| Charter prompt  | Control map, reserved/declared blocks, inline step bodies | Rent: present for the whole flight |
| JIT step prompt | Body of a non-inline step                                 | Once: loaded at that step          |
| Launch metadata | Workflow `kind`, `description`, params                    | Free: never enters flight context  |

- Position is order. The compiler assigns dense per-container order numbers during emission; source contains no `order` attribute.
- Match-pruned branches emit nothing.
- `cmds` and `probes` remain sibling data files and are not emitted into charter or step prompts.

## Compile-time validation

| Rule                                                                                     | Severity |
| ---------------------------------------------------------------------------------------- | -------- |
| Declaration name unique within module across kinds                                       | Error    |
| Reference resolves to expected kind                                                      | Error    |
| Import target resolves; import graph acyclic; selected symbol exists                     | Error    |
| Step has a body; workflow/cycle flow is non-empty                                        | Error    |
| Condition uses one form; selecting condition has `default`                               | Error    |
| `match` key names a declared param; value is in param domain                             | Error    |
| Caller supplies required params; caller params are declared and in domain                | Error    |
| `until` present when `each` absent; `limit` requires `overflow`; `halt` reason non-empty | Error    |
| No cycle nested in a cycle, directly or through references                               | Error    |
| `spawn.target` resolves to a workflow                                                    | Error    |
| Cmds step key names a declared step                                                      | Error    |
| Dead declaration never referenced                                                        | Warning  |
| `_cmds` filename referenced by cmds data is missing                                      | Warning  |

## Diagnostic catalog

Format: `severity[code]: construct "symbol" — fact — remedy`.

| Code                  | Severity | Trigger                                                                          | Remedy                                                                                     |
| --------------------- | -------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `duplicate-name`      | Error    | Same module-level name declared twice (including selected imports)               | Rename one declaration or drop the import                                                  |
| `undefined-reference` | Error    | Bare reference or import selection does not resolve                              | Declare the symbol, fix the name, or import the module that defines it                     |
| `wrong-kind`          | Error    | Reference resolves to a symbol of the wrong kind for its position                | Use a symbol of the expected kind or fix the reference site                                |
| `import-cycle`        | Error    | Import graph contains a cycle                                                    | Remove the cycle; share declarations through an acyclic module                             |
| `unresolved-import`   | Error    | Import path does not resolve to a `.qtm` module                                  | Fix the relative path                                                                      |
| `missing-body`        | Error    | Step has no payload                                                              | Add prompt prose; use `inline = true` only when the body should be sealed into the charter |
| `empty-flow`          | Error    | Workflow or cycle declares no flow entries                                       | Add at least one step/cycle/condition/spawn entry                                          |
| `condition-form`      | Error    | Condition mixes `guard` and `match` arms, or mixes guarding/selecting shapes     | Split into separate conditions; keep one phase per condition                               |
| `missing-default`     | Error    | Selecting condition has no `default` arm                                         | Add `default` or use a one-armed guarding/matching condition                               |
| `match-unknown-param` | Error    | `match` key names no declared workflow param                                     | Add the param or fix the key                                                               |
| `match-invalid-value` | Error    | `match` value is outside the param domain                                        | Use a declared value or widen the param domain                                             |
| `unknown-param`       | Error    | Caller supplies a param not declared by the workflow                             | Remove the param or declare it                                                             |
| `missing-param`       | Error    | Caller omits a required param (no default)                                       | Supply the param or declare a default                                                      |
| `unmatched-param`     | Error    | A legal param assignment selects no match arm/workflow and no default absorbs it | Add the missing arm/workflow case or add a default                                         |
| `cycle-nesting`       | Error    | A cycle is reachable inside another cycle, directly or through references        | Extract the inner repetition into a separate flow joined by handoff/state                  |
| `cycle-bounds`        | Error    | `each` absent without `until`, or `limit`/`overflow` pairing is incomplete       | Declare `until`, or declare `limit` with `overflow`                                        |
| `halt-empty`          | Error    | `halt` is present without a non-empty reason                                     | Provide the termination reason                                                             |
| `spawn-target`        | Error    | `spawn.target` does not resolve to a workflow                                    | Fix the target reference                                                                   |
| `cmds-step-key`       | Error    | `cmds.toml`/`cmds.yaml` step key names no declared step                          | Rename the key to a declared step or remove the stale entry                                |
| `unused-declaration`  | Warning  | Declaration is never referenced in the module/import closure                     | Place it, export/select it intentionally, or delete it                                     |
| `missing-cmds-file`   | Warning  | Cmds `filename` does not resolve under `_cmds/`                                  | Add the file or fix the filename; resolver keeps the entry                                 |

## Compiled result (example)

Compiled result for the `review.qtm` example in [01-consolidated.md](01-consolidated.md):

- charter prompt with control map, three blocks, and the inline `lint-docs` body;
- JIT step prompts for `ingest`, `index-targets`, `inspect-file`, and `publish`;
- launch metadata with `kind`, `description`, and `mode` param schema.
