---
title: 'worked example — review.qtm'
description: 'The control grammar's unified example as one .qtm module, with element-by-element traceability, boundary derivations, and the invariants the compiler checks on it'
---

# Worked example — `review.qtm`

`review.qtm` is the control grammar's unified example as one module. Every control element and every prompt byte traces to the spec's example; nothing from the example is dropped, nothing is invented into the map. The grammar's XML comments ride along as `#` comments at each element.

## Traceability

| Unified example element                                                       | `review.qtm`                                         | Notes                                             |
| ----------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------- |
| `<workflow>`                                                                  | `workflow "review" { ... }`                          | name and boundary derived — see below             |
| `<step name="ingest" order="1">` + body                                       | `step "ingest"`                                      | default delivery — JIT step page                  |
| `<condition order="2">` selecting form                                        | `condition "route"`                                  | `when` + `default`, no `guard`                    |
| `<when guard="the diff only touches documentation">`                          | `when "the diff only touches documentation" { ... }` | guard prose verbatim                              |
| `<step name="lint-docs" order="1" inline="true" halt="...">` + body           | `step "lint-docs"`                                   | `inline = true`, `halt` verbatim, prompt verbatim |
| `<default>` → `<step name="index-targets" order="1">` + body                  | `default { step "index-targets" ... }`               | prompt verbatim                                   |
| `<cycle name="audit-files" order="3" each until carry limit="20" overflow>`   | `cycle "audit-files"`                                | all five levers verbatim; `limit = 20` as integer |
| `<step name="inspect-file" order="1">` + body                                 | `step "inspect-file"`                                | prompt verbatim                                   |
| `<condition guard="..." order="2">` guarding form                             | `condition "unreadable"`                             | `guard` + direct child step                       |
| `<step name="escalate-unreadable" order="1" inline="true" halt="...">` + body | `step "escalate-unreadable"`                         | `inline = true`, `halt` verbatim, prompt verbatim |
| `<step name="record-finding" order="3" inline="true">` + body                 | `step "record-finding"`                              | `inline = true`, prompt verbatim                  |
| `<condition guard="findings exist in the carry" order="4">`                   | `condition "findings-exist"`                         | `guard` + direct child step                       |
| `<step name="draft-remediation" order="1">` + body                            | `step "draft-remediation"`                           | prompt verbatim                                   |
| `<step name="publish" order="5" inline="true">` + body                        | `step "publish"`                                     | `inline = true`, prompt verbatim                  |

The XML attributes `name`, `each`, `until`, `carry`, `limit`, `overflow`, `inline`, `halt`, `guard` carry over as same-named declarations, attributes, or block labels. `order` is the one attribute with no source form — source position replaces it, and the compiler synthesizes it back for the compiled map.

## Boundary derivations

The grammar's example is a bare `<workflow>` with no identity. The language requires a boundary, so the example adds the minimum, each derived from the example's own content:

| Addition                                                    | Value    | Derivation                                                                             |
| ----------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------- |
| workflow name                                               | `review` | the map audits a diff, records findings, remediates, publishes — a review loop         |
| `kind`                                                      | `inline` | the example launches no subagent and spawns nothing; it is flown by the session itself |
| `description`                                               | one line | the map's own arc, compressed                                                          |
| `condition` names (`route`, `unreadable`, `findings-exist`) | labels   | conditions are named in the language; each name is drawn from its guard's subject      |
| `persona`, `forbidden`, `objective`                         | absent   | the unified example carries no charter prose, so none is invented                      |

`param`, `match`, `block`, `import`, `cmds`, `spawn` are absent because the unified example has no modes, no shared prose, no cross-module targets, and no commands. This is the minimal module — the language adds nothing the source does not motivate.

## Order synthesis

Source position is sequence position; the compiler synthesizes `order` per container:

| Element               | Synthesized order | Container                  |
| --------------------- | ----------------- | -------------------------- |
| `ingest`              | 1                 | workflow                   |
| `route`               | 2                 | workflow                   |
| `audit-files`         | 3                 | workflow                   |
| `findings-exist`      | 4                 | workflow                   |
| `publish`             | 5                 | workflow                   |
| `lint-docs`           | 1                 | `route` → `when` branch    |
| `index-targets`       | 1                 | `route` → `default` branch |
| `inspect-file`        | 1                 | `audit-files`              |
| `unreadable`          | 2                 | `audit-files`              |
| `record-finding`      | 3                 | `audit-files`              |
| `escalate-unreadable` | 1                 | `unreadable`               |
| `draft-remediation`   | 1                 | `findings-exist`           |

Each container numbers its own children from 1, matching the unified example's numbering exactly.

## Invariants the compiler checks on this file

- One workflow; its name matches the module (`review.qtm` → `review`).
- Every step carries exactly one prompt.
- `condition "route"` is a well-formed selecting condition: no `guard`, at least one `when`, `default` present.
- `condition "unreadable"` and `condition "findings-exist"` are well-formed guarding conditions: `guard` present, direct element children, no `when`/`default`.
- No cycle nests inside `audit-files` — the inner element is a condition holding steps.
- All prose levers (`each`, `until`, `carry`, `overflow`, `halt`, `guard`, `when` text) are non-empty single statements; `limit` is a positive integer.

The file compiles to: a charter prompt carrying the workflow map with `lint-docs`, `escalate-unreadable`, `record-finding`, and `publish` sealed inline; JIT step prompts for `ingest`, `index-targets`, `inspect-file`, and `draft-remediation`; launch metadata with `kind`, the description, and no params.

## Module equivalence

`review.qtm` and a `review/` directory holding the same declarations in any `.qtm` file split compile identically — for instance, `map.qtm` with the workflow and `escalation.qtm` with the two halt steps hoisted to the module pool and referenced. The split is editorial only. This example ships as one file because the unified example is one flow.
