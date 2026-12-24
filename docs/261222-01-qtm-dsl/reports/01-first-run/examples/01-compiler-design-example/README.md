---
title: 'qtm compiler worked example'
description: 'the control grammar's unified example compiled through the qtm pipeline — one module in two forms, three output artifacts'
---

# The worked example

The control grammar's unified example (`docs/261210-01-control-grammer/01-spec.md`), compiled by the design in `../01-compiler-design.md`.

## Layout

| Path                 | What it is                                                      |
| -------------------- | --------------------------------------------------------------- |
| `single/review.qtm`  | the source module, single-file form                             |
| `split/review/*.qtm` | the same module, directory form — three files, one symbol table |
| `out/charter.md`     | compiled charter prompt                                         |
| `out/steps/*.md`     | compiled JIT step prompts, one per step with `inline` absent    |
| `out/launch.json`    | compiled launch metadata                                        |

`single/` and `split/` compile to identical artifacts. Merge erases file layout; the symbol table is the module.

## Provenance

Every control construct, step body, guard, cycle lever, and halt reason is taken verbatim from the unified example. The unified example declares no launch attributes, so `kind`, `description`, `persona`, and `objective` are structural necessities with minimal text drawn from the example's own vocabulary. No other workflow's content is imported.

## The compile

`leap({ name: "review" })`, no params.

| Stage  | Here                                                                                                                                                      |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| parse  | both module forms produce identical ASTs                                                                                                                  |
| merge  | one workflow, three conditions, one cycle, eight steps — one flat table, no duplicate labels                                                              |
| link   | every `flow` entry resolves; no imports, no `cmds`, no `probes` declared                                                                                  |
| check  | `audit-files` closes over `inspect-file`, `escalate-if-unreadable`, `record-finding` — no cycle is reachable from it; every dynamic step carries `prompt` |
| select | no params and no matching conditions — nothing to prune                                                                                                   |
| lower  | charter with computed orders and sealed inline bodies; four JIT prompts; launch metadata                                                                  |

## What the charter round-trips

`out/charter.md`'s `<workflow>` block reproduces the unified example's XML with two compiler-authored differences: `order` values are computed from list positions rather than authored, and author comments do not survive compilation — compiled artifacts carry no author commentary. Inline bodies seal into the map; dynamic steps emit self-closing tags and their bodies land in `out/steps/`.

## What this example does not exercise

`param` and `match` (the unified example declares none — the report's mode-branching illustration covers them), `import`, `block` includes, `cmds`, `probes`, `spawn`. The report carries each; the example stays faithful to its single source.
