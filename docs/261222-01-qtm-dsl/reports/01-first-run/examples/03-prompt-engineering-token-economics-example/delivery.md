---
title: 'code-review — the worked example, delivered'
description: 'The unified example as one .qtm module and its three compiled artifacts with every line item priced: the charter, the JIT prompts, the launch metadata, and two flight profiles.'
---

# The worked example, delivered

`code-review.qtm` is the control grammar's unified example as one module. This file shows what the compiler emits and what each line item costs at delivery. Token counts are approximations — the exact compiled form is the compiler's scope; the ledger's purpose is the price structure.

## Charter prompt

The map keeps the grammar's shape with compiler-generated orders (the compatibility recommendation; rendering is compiler scope). JIT steps appear as empty elements — their bodies are not in the charter. Sealed steps carry their bodies.

```xml
<workflow>
  <step name="ingest" order="1"/>
  <condition order="2">
    <when guard="the diff only touches documentation">
      <step name="lint-docs" order="1" inline="true" halt="documentation-only change verified; no code audit required">
        Run the markdown link checker on changed files and emit the report.
      </step>
    </when>
    <default>
      <step name="index-targets" order="1"/>
    </default>
  </condition>
  <cycle name="audit-files" order="3"
         each="every code file in the diff"
         until="a blocking defect is confirmed"
         carry="accumulated findings across files"
         limit="20"
         overflow="escalate remaining unreviewed files to human reviewer">
    <step name="inspect-file" order="1"/>
    <condition guard="the current file cannot be parsed or lacks required context" order="2">
      <step name="escalate-unreadable" order="1" inline="true" halt="blocked on unreadable or ungrounded file">
        Emit the file path and missing premise untouched.
      </step>
    </condition>
    <step name="record-finding" order="3" inline="true">
      Append any confirmed defects for the current file to the carry; otherwise record clean.
    </step>
  </cycle>
  <condition guard="findings exist in the carry" order="4">
    <step name="draft-remediation" order="1"/>
  </condition>
  <step name="publish" order="5" inline="true">
    Emit the final review summary and verdict from the carry.
  </step>
</workflow>
```

Charter regions (persona, forbidden, objective): none — the source declares none. A production module imports the engine's identity and flight-discipline blocks and declares a `forbidden` block. The empty charter here is faithful to the source, not a recommendation.

## The ledger

| Line item                                                               | Tokens | Paid                                                   |
| ----------------------------------------------------------------------- | ------ | ------------------------------------------------------ |
| Map: names, kinds, generated orders, element markers                    | ~45    | every turn, from entry                                 |
| Map: guards (3)                                                         | ~30    | every turn; read at the branch's turn                  |
| Map: cycle levers (each, until, carry, limit, overflow)                 | ~31    | every turn; the round discipline stays fresh per round |
| Map: halt reasons (2)                                                   | ~19    | every turn                                             |
| Sealed bodies (lint-docs, escalate-unreadable, record-finding, publish) | ~58    | every turn, every path                                 |
| Charter total                                                           | ~180   | × F, the flight's turns after entry                    |

With `F` the flight's turn count, the charter costs `180 × F` token-turns. Under prompt caching the per-turn marginal is cache-read price — cheaper, never zero, and the eval's context-slope metric is what measures it.

## JIT step prompts

One artifact per non-sealed step. Loaded at the step's turn; paid only on paths that reach it; costs `B × (F − p)` plus one leap.

| Step              | Tokens | Reached when                |
| ----------------- | ------ | --------------------------- |
| ingest            | ~8     | always                      |
| index-targets     | ~8     | the docs guard fails        |
| inspect-file      | ~10    | the cycle is entered        |
| draft-remediation | ~7     | findings exist in the carry |

The cycle's rounds re-run `inspect-file` from context — the JIT prompt is paid once. A re-leap of a step already in context is the eval's recency-friction signal, not a designed cost.

## Launch metadata

```json
{
  "kind": "agent",
  "description": "audit a diff against the charter rules and publish the verdict",
  "params": {}
}
```

Flight cost: zero. The description is the BM25 routing surface — a loop that cannot be found is dead regardless of quality; the 17 words buy findability only.

## Two flights, priced

Docs-only diff — halts at lint-docs:

- Path: `ingest` → `diff-kind` (guard true) → `lint-docs` → halt. `F ≈ 3`.
- Charter: 180 × 3 ≈ 540 token-turns. JIT: 8 (`ingest`).
- Carried and unused: the sealed code-path machinery — record-finding (~18), publish (~13), escalate-unreadable (~11), cycle levers (~31) ≈ 73 tokens. The visible price of sealing; cheap here only because the halt cuts the flight short.

Code diff, 3 files, findings on file 2, no halt, no overflow:

- Path: `ingest` → `diff-kind` (default) → `index-targets` → `audit-files` × 3 rounds → `findings-exist` (guard true) → `draft-remediation` → `publish`. `F ≈ 12`.
- Charter: 180 × 12 ≈ 2,160 token-turns. JIT: 8 + 8 + 10 + 7 = 33.
- The map shows the round once; sealed bodies ride once. The cycle's per-round cost is the flight's own work, not prompt weight — the round discipline (`each`, `until`, `carry`) is already in the charter, read fresh each round it is needed.

## The compiler's report on this module

- 13 declarations: 1 workflow, 8 steps, 3 conditions, 1 cycle.
- 12 references resolved: flow 5, cycle body 3, when 1, default 1, guarding conditions 2.
- Every declaration referenced exactly once: no dead line items (W1 clear).
- `audit-files` reaches no cycle (E5 clear). `diff-kind` carries one `when` plus one `default` (E6 clear). All 8 bodies present (E10 clear).
- No params declared: no match arms, no leap-time selection. The module compiles identically with or without params — the static pass and the leap pass agree.

## Translation decisions

1. `kind = "agent"` — forced: the source declares no launch mode. This loop produces a verdict over a multi-round cycle; `inline` would put the cycle's carry and the audit's context slope in the caller's session. `agent` gives the flight a fresh child context; the caller pays only the handoff.
2. `unreadable-file` — forced: the source's guarding condition is unnamed, and the flat symbol table requires a name. Named for its role in the round.
3. The source's `inline` choices are preserved exactly. All four sealed bodies are one-liners — `leap overhead ≥ body × position`, the trade the grammar priced correctly in practice.
4. No params, no blocks, no imports — the source has none. The param and block machinery of the report stays unexercised here by fidelity, not by omission.
