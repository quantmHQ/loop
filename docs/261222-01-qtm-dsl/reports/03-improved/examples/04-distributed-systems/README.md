---
title: 'worked example — review.qtm'
description: 'The control grammar's unified example re-expressed as a qtm module: construct mapping, compiled surfaces, and the module rules it exercises'
---

# Worked example — review.qtm

The module is the control grammar's unified example (`docs/261210-01-control-grammer/01-spec.md`, § Unified Example), re-expressed in the DSL designed in `docs/261222-01-qtm-dsl/reports/04-distributed-systems.md`. No workflow semantics were added, removed, or reordered. The example's own XML comments carry over as `#` comments, adapted where the DSL changes the mechanism they describe.

## Mapping

| Control grammar                                              | DSL                                                                                | Compiled surface                                                                   |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `<workflow>`                                                 | `workflow "review" { }`                                                            | charter prompt, one per workflow                                                   |
| `<step name="ingest" order="1">body</step>`                  | `step "ingest" { order = 1 … body }`                                               | body compiles to a JIT step prompt; the workflow block carries name and order only |
| `inline="true"`                                              | `inline = true`                                                                    | body seals into the workflow block at its position                                 |
| `halt="reason"`                                              | `halt = "reason"`                                                                  | prompt-time: terminates the workflow after this step completes                     |
| `<condition guard="…" order="…">` with direct children       | `condition "unreadable" { guard = … order = … … }`                                 | guarding form, unchanged semantics                                                 |
| `<condition order="…">` with `<when>`/`<default>`            | `condition "diff-kind" { order = … when "docs-only" { guard = … } default { … } }` | selecting form; branches evaluate in declared order                                |
| `<cycle name="audit-files" each/until/carry/limit/overflow>` | `cycle "audit-files" { … }`                                                        | all five levers carried verbatim                                                   |
| (no equivalent)                                              | `kind`, `description`                                                              | launch metadata — this example's only additions                                    |

Conditions and `when` branches carry names in the DSL; the grammar leaves them anonymous. Names are the symbol-table and coverage-anchor requirement — the eval design's `covers:` field anchors on order addresses (`3`, `4.overflow`) today, which renumbering breaks.

## Compiled surfaces

The compiler emits three surfaces from this module (caller params: none declared, so one variant):

- Charter prompt — persona, objective and forbidden (none authored here), blocks (none referenced), and the `<workflow>` map: step names and orders, condition guards, cycle levers, with the sealed bodies of `lint-docs`, `escalate-unreadable`, `record-finding`, and `publish` inline at their positions.
- JIT step prompts — one per non-inline step: `ingest`, `index-targets`, `inspect-file`, `draft-remediation`. The flight leaps for each in turn; loading a future one early is peek.
- Launch metadata — `kind: "agent"`, the description, an empty params schema.

## Module rules exercised

- Single-file form. The directory form — `review/` holding `workflow.qtm`, `conditions.qtm`, `cycle.qtm` — merges to the identical symbol table; the module path, not the file, is the identity.
- Declaration-form steps only (each step appears once). The reference form — a bodyless `step "fly" { order = 1 }` pointing at a declaration elsewhere — is shown in the report's eval-loop fragment.
- Per-container order spaces: `1..5` in the workflow, `1..3` inside the cycle, `1` inside each `when`/`default`/guarding condition.
- Cycle-not-in-cycle holds: `unreadable` is a condition inside the cycle, never a cycle.

## Not exercised by this example

`param`, `match` (compile-time variant selection), `import`, `block`, `spawn`, and `resume-at`/`resume` do not appear in the grammar's unified example, so they do not appear here. Their fragments live in the report.
