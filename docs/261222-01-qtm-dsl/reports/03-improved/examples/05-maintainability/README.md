# Worked example — maintainability lens

`diff-review.qtm` is the control grammar's unified example (`261210-01-control-grammer/01-spec.md`), translated into `qtm` as one module. `compiled/` holds the artifacts the compiler emits from it.

## Layout

| Path                       | Role                                                                                         |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| `diff-review.qtm`          | the module: one workflow, one block per charter section, one declaration per control element |
| `compiled/charter.md`      | the charter prompt: persona, `<forbidden>`, objective, `<workflow>` map                      |
| `compiled/steps/<name>.md` | just-in-time prompts, one per step without `inline`                                          |
| `compiled/launch.json`     | MCP launch metadata: kind, description, params                                               |

## What is verbatim from the grammar's example

- Step names: `ingest`, `lint-docs`, `index-targets`, `inspect-file`, `escalate-unreadable`, `record-finding`, `draft-remediation`, `publish`.
- All guard statements, cycle levers (`each`, `until`, `carry`, `limit`, `overflow`), both `halt` reasons, all `inline` flags, and all step bodies.
- The control shape: workflow body order 1–5; the selecting condition with `when` + `default`; the cycle containing a guarding condition; the final guarding condition.
- The emitted `<workflow>` element in `compiled/charter.md` round-trips the grammar's example — same elements, same attributes, same orders.

## What the translation adds

The grammar's example is anonymous; `qtm` declarations are named, so the translation names what the grammar left unnamed:

| Addition                                   | Value                                    | Why                                                                                                          |
| ------------------------------------------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| workflow name                              | `diff-review`                            | launch identity; module file name matches                                                                    |
| `kind`, `description`                      | `agent`, one line                        | the launch contract the grammar's example leaves implicit                                                    |
| condition names                            | `triage`, `unreadable-file`, `remediate` | flat symbol table requires identity; grammar conditions are anonymous                                        |
| `persona`, `forbidden`, `objective` blocks | three short bodies                       | the compilation model requires the three sections; content is derived from the example's steps, not imported |
| missing step bodies in the map             | default steps emit empty map elements    | per emission rule 2 — instruction travels to `steps/<name>.md`, not the map                                  |

## What reading it answers at edit time

- One file holds the map and every prompt — no `steps/` tour, no stringly-typed join.
- Every reference (`step ingest`, `condition triage`) resolves to a declaration in the same file; hover, go-to-definition, and rename are table lookups.
- Renaming any declaration updates its references; the compiler rejects any it missed.
- The eval side joins by name: a probe would write `covers: [lint-docs.halt, audit-files.overflow]` instead of order addresses `3.stop-skip`, `4.overflow` — insertion-safe.
