---
title: 'code-review — the flat symbol table'
description: 'Every declaration in review-mode.qtm, one row per symbol, with declaration and composition sites — the surface LSP hover, go-to-definition, rename, and diagnostics consume'
---

# The flat symbol table — review-mode.qtm

One row per symbol in the module. Declaration sites are unique by construction: no shadowing, no re-declaration, so go-to-definition and rename are unambiguous. Composition sites are references in the control map.

| Symbol              | Kind      | Declared | Composed                  | Levers                                         |
| ------------------- | --------- | -------- | ------------------------- | ---------------------------------------------- |
| code-review         | workflow  | line 5   | —                         | kind inline; persona; objective; forbidden (3) |
| mode                | param     | line 16  | match on the order-2 when | enum docs \| code; default code                |
| ingest              | step      | line 80  | line 23 (map position 1)  | JIT page                                       |
| (selecting)         | condition | line 25  | line 25 (map position 2)  | when match mode=docs; default                  |
| lint-docs           | step      | line 27  | line 27 (order-2 when)    | inline; halt                                   |
| index-targets       | step      | line 86  | line 36 (order-2 default) | JIT page                                       |
| audit-files         | cycle     | line 40  | line 40 (map position 3)  | each; until; carry; limit 20; overflow         |
| inspect-file        | step      | line 92  | line 47 (cycle child 1)   | JIT page                                       |
| (unparseable)       | condition | line 49  | line 49 (cycle child 2)   | guard                                          |
| escalate-unreadable | step      | line 50  | line 50 (guard child)     | inline; halt                                   |
| record-finding      | step      | line 59  | line 59 (cycle child 3)   | inline                                         |
| (carry)             | condition | line 67  | line 67 (map position 4)  | guard                                          |
| draft-remediation   | step      | line 98  | line 68 (carry child)     | JIT page                                       |
| publish             | step      | line 71  | line 71 (map position 5)  | inline                                         |

The four JIT-page steps — ingest, index-targets, inspect-file, draft-remediation — hold their prompts at module level (lines 80–101). The four inline steps — lint-docs, escalate-unreadable, record-finding, publish — hold theirs at their composition sites. Both forms register identically in this table; the flat table does not care where a declaration syntactically sits.

Two views of one module: this table is the module view — every declaration, every mode, what LSP and the eval branch inventory read. The compiled charters are the launch view — the specialized map a flight actually sees. The compiler is the only edge between them.

What the table gives the tooling:

| Operation                            | Answer the table provides                                                                                                              |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| hover on ingest (line 23)            | step; JIT page; prompt "gather the diff and target specification"                                                                      |
| go-to-definition on ingest (line 23) | line 80                                                                                                                                |
| rename inspect-file → audit-file     | lines 47 and 92 change; the JIT page key changes; no other symbol can collide — uniqueness is invariant 2                              |
| rename with an importer              | not this module — but an importer listing inspect-file in its import symbols fails loudly at compile, which is what makes renames safe |
| diagnostics                          | the invariant table in the report, each mapped to a squiggle site in this file                                                         |
