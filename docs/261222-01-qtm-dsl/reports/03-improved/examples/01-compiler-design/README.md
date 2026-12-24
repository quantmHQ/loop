---
title: 'qtm — worked example: code-review'
description: 'The control grammar's unified example transcribed to one .qtm module and compiled with no caller params — charter, four just-in-time step prompts, launch metadata'
---

# Worked example: code-review

The source of this example is the control grammar's unified example and nothing else. Every name, guard, lever, and body in `code-review.qtm` is the grammar's own text, verbatim. The compiled tree under `compiled/` is what the compiler produces for that module with no caller params.

| file                               | artifact                                                        |
| ---------------------------------- | --------------------------------------------------------------- |
| `code-review.qtm`                  | the source module — 13 declarations, one namespace              |
| `compiled/code-review/charter.md`  | the charter prompt: the `<workflow>` control map                |
| `compiled/code-review/steps/*.md`  | four just-in-time step prompts — the bodies of non-inline steps |
| `compiled/code-review/launch.json` | launch metadata: kind, description, params                      |

## Transcription map

| grammar XML                                      | .qtm                                                                              |
| ------------------------------------------------ | --------------------------------------------------------------------------------- |
| `<workflow>`                                     | `workflow "code-review"` — one declaration; children become the `flow` list       |
| `<step name="ingest" order="1">body</step>`      | `step "ingest" { body = "..." }` — no order; list position is order               |
| `<step ... inline="true" halt="...">body</step>` | levers `inline = true`, `halt = "..."` on the declaration                         |
| `<condition order="2">` selecting form           | `condition "diff-kind"` with `when`/`default` branches                            |
| `<condition guard="...">` guarding form          | `condition "unreadable"` / `condition "findings"` with `guard` + `flow`           |
| `<cycle name="audit-files" ...>`                 | `cycle "audit-files"` — levers become attributes, children become the `flow` list |

Two boundary declarations the grammar does not state are stubs, marked in the source: `kind = "agent"` and a one-line `description`. The grammar's conditions are anonymous; flat declarations require names, so `diff-kind`, `unreadable`, and `findings` are labels for the symbol table, not content.

## Stage walk

| stage  | what happened                                                                                                                                            |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| load   | one module parsed; 13 module-level declarations: 1 workflow, 8 steps, 3 conditions, 1 cycle                                                              |
| link   | 12 references resolved — workflow flow 5, when branch 1, default branch 1, cycle flow 3, guarding conditions 2; no imports; flat table built             |
| check  | all invariants hold — no duplicates, condition forms well-shaped, no cycle nesting, every step carries a body; one warning: no `forbidden` slot declared |
| select | no params declared, no match conditions — identity                                                                                                       |
| emit   | one charter, four just-in-time prompts, launch metadata                                                                                                  |

## Round-trip against the grammar

The emitted `<workflow>` equals the grammar's example XML except for three named deltas:

| delta               | grammar                                               | compiled                                                           | reason                                                                                                                                                      |
| ------------------- | ----------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| dynamic-load bodies | body sits inside `<step>` and is discarded at runtime | `<step name order/>` self-closing; body lives in `steps/<name>.md` | the runtime loads dynamic instructions by name; carrying a discarded body in the charter is over-fetch — the corpus's eval charter emits self-closing steps |
| condition identity  | anonymous `<condition>`                               | names stay in the symbol table, not the XML                        | the target grammar has no name attribute on conditions                                                                                                      |
| order               | authored attribute                                    | assigned per container from list position                          | position cannot disagree with itself; the authored numbers happen to match exactly — the grammar's example is already consistently ordered                  |

Inline steps — `lint-docs`, `escalate-unreadable`, `record-finding`, `publish` — seal their bodies inside the emitted XML, exactly as the grammar specifies. The `halt` reasons ride along as attributes, verbatim.

## Blindness, preserved

The charter the flight reads contains the control map and the four inline bodies. The bodies of `ingest`, `index-targets`, `inspect-file`, and `draft-remediation` live in `steps/`, delivered when the control plane loads each step's instruction. The flight cannot see them ahead — in source they sit three declarations away, and in the prompt they sit in files the charter does not name as prose. Source locality and runtime visibility stay on separate axes.

## What this example does not exercise

The grammar's unified example is guard-only: it contains no `param`, no `match` condition, no `import`, no preset selection, and no multi-workflow module. Those surfaces — the fixes for the computed-include, duplication, and unsigned-boundary flaws — are specified with minimal fragments in the report's syntax sketch, and are not demonstrated here because the grammar's example provides no material for them.
