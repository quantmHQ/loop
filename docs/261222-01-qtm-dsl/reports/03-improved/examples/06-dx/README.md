# 06-dx worked example

The control grammar's unified example (`docs/261210-01-control-grammer/01-spec.md`), translated into the `.qtm` declaration language. Content is drawn only from that example; condition names are new because the language requires named declarations for identity, rename, and GUI nodes.

## Layout

| Path                   | What it is                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `review/flow.qtm`      | the workflow, both condition forms, the cycle, sealed inline steps, `run` references |
| `review/steps.qtm`     | the four dynamic step declarations — payloads compile to JIT pages                   |
| `compiled/charter.md`  | illustrative compiler output: the charter's workflow block                           |
| `compiled/steps/*.md`  | illustrative compiler output: JIT pages keyed by step name                           |
| `compiled/launch.json` | illustrative compiler output: launch metadata                                        |

`review/` is the module — a directory of `*.qtm` files, identical to a single `review.qtm` holding the same declarations.

## Mapping — grammar XML to `.qtm`

| Grammar                                          | `.qtm`                                                   | Notes                                   |
| ------------------------------------------------ | -------------------------------------------------------- | --------------------------------------- |
| `<step name="ingest" order="1">gather…</step>`   | `run "ingest"` + declaration in `steps.qtm`              | dynamic load; position replaces `order` |
| `<condition order="2">` + `<when>` + `<default>` | `condition "diff-kind" { when "…" { … } default { … } }` | select form                             |
| `<condition guard="…" order="4">`                | `condition "remediation" { guard = "…" … }`              | guard form                              |
| `<cycle … each until carry limit overflow>`      | `cycle "audit-files" { each = … }`                       | levers unchanged, each one statement    |
| `inline="true"`                                  | `inline = true`                                          | payload sealed into the flow            |
| `halt="…"`                                       | `halt = "…"`                                             | placement lever                         |
| discarded body of a dynamic step                 | the declaration's payload                                | promoted to the JIT page                |

## The round-trip claim

`compiled/charter.md` reproduces the grammar's own `<workflow>` block — same steps, same guards, same levers, same `order` sequence — with one deliberate delta: the four dynamic steps compile bodyless (`<step name="ingest" order="1"/>`), because their payloads live in the JIT pages. In the XML original those bodies were placeholder prose, discarded at runtime; in the language every payload has exactly one home. The bodyless form is precedented: the eval loop's own workflow block uses `<step name="validate" order="1"/>`.

## What the editor serves on this module

- Hover `run "ingest"` — step, defined at `review/steps.qtm:4`, payload first line.
- Rename `ingest` — the declaration, the `run` reference, and the JIT page key change together; the compiled output cannot drift.
- Go-to-definition from `flow.qtm` to `steps.qtm` across the module boundary; outline shows both files as one symbol table.
- Inlay hints after each entry show the compiler-assigned order — the numbers in `compiled/charter.md`, without a source `order` attribute.
- Diagnostics on mutation: delete `default` from `diff-kind` → E4; move the `remediation` condition inside `audit-files` plus another cycle → E5; rename the declaration to `ingst` → E1 on `run "ingest"`; empty a payload → E8.

## The blindness boundary

The flight receives `compiled/charter.md` — the full prompt-time branch map — and loads one JIT page per leap. It never sees `review/*.qtm`, the symbol table, or any authoring surface. Probes and cmds, when a module declares them, compile to extension-invisible siblings and never enter the charter or pages.
