---
type: Concept
title: Control Grammar
description: The flywheel's control-flow vocabulary — step, cycle, condition — as authored in charters; checkable guard statements, nesting rules, closure and termination semantics.
donts: Not about any specific workflow instance, and not about the engine code that parses charters.
timestamp: 2026-12-15
---

# Control Grammar

> The flywheel's control-flow vocabulary — `step`, `cycle`, `condition` — as authored in charters; checkable guard statements, nesting rules, closure and termination semantics.

## Problem

An agentic workflow is a state machine: work repeats, branches, and passes state across rounds and between nested agents. LLMs handle the prose, even plain markdown, without trouble; the difficulty is not expression but reasoning. Reasoning happens on the workflow document, never on code state. As loops multiply and agents nest, prose that hides its control flow leaves no reasoning surface. The workflow stops being maintainable long before it stops being expressible.

## Pattern Description

Three constructs: `step` for sequence, `cycle` for guarded repetition, `condition` for declared selection. Steering attributes hold checkable statements in charter language, never expressions; there is no evaluator. A workflow's structure is verifiable by reading it, not by running it. `condition` branches and `cycle` bodies may hold `step`, `condition`, or `cycle`, except `cycle` MUST NOT nest within another `cycle`, directly or through a `condition`. Repetition spanning documents is written one arc per document, joined by handoff payloads. The grammar omits nothing; an instance omits what its flow cannot hit.

### Steps

Levers: `name` (identity and dynamic instruction key; kebab-case), `order` (sequence position), `inline` (optional `"true"`), `halt` (optional charter-language reason).

With `inline` omitted, the control plane loads instructions dynamically for `step.name` and discards the `<step>` body at execution time; missing instructions fail loudly. A dynamic step is self-closing: `name` and `order` only, its instruction living in its page. With `inline="true"`, no dynamic lookup occurs and the body is the complete instruction, sealing trivial steps against over-fetching. `halt="..."` runs the step, then halts the workflow immediately with the declared reason; no subsequent steps, cycle rounds, or outer flows run.

### Cycles

| Lever      | Contract                                                                           | Failure it forecloses             |
| ---------- | ---------------------------------------------------------------------------------- | --------------------------------- |
| `each`     | bounded set in charter language; one item per round, control plane owns the cursor | skipped or double-processed items |
| `until`    | closure statement plus closure authority; optional when `each` is present          | early exit; spin                  |
| `carry`    | state across the session or round boundary                                         | lost state across sessions        |
| `resume`   | re-entry point and delta rule for rounds after the first                           | blind redo                        |
| `limit`    | maximum rounds                                                                     | runaway                           |
| `overflow` | fires at limit: halt, escalate, degrade                                            | runaway                           |

Round lifecycle: without `each`, round 1 runs internal elements from the top and round end evaluates `until`. Met exits to the next step; unmet under `limit` re-enters per `resume`, or at the first internal element when `resume` is absent. Unmet at `limit` fires `overflow`.

With `each`, the control plane binds one item per round. `until` omitted closes the cycle on exhaustion of `each`, the control plane acting as closure authority. Both present closes on whichever hits first; exceeding `limit` fires `overflow`. A `halt` inside a cycle terminates the workflow immediately; `until` is not evaluated. `until` names its closure authority.

### Conditions

Two forms, two behaviors, never mixed. The guarding form, `<condition guard="..." order="...">`, holds `step`, `cycle`, or `condition` children directly and MUST NOT contain `<when>` or `<default>`. One checkable guard names every path; the branch runs when it holds, and the flow continues past when no match. The selecting form, `<condition order="...">` with no `guard`, holds `<when guard="...">` children plus `<default>` and MUST NOT hold bare `step` or `cycle` directly. Guards evaluate in declared order; the first true guard runs its branch, `default` runs when none is true, exactly one branch runs.

```xml
<condition order="2">
  <when guard="no work remains"><step name="close" order="1" inline="true" halt="set empty; nothing to process"/></when>
  <default><step name="process" order="1"/></default>
</condition>
<cycle name="sweep" order="3" each="every item in the set" until="a blocking fault is found" limit="20" overflow="escalate to human"/>
```

## Charter Shape

The vocabulary is written into a named shape. Before its `<workflow>` block, the charter carries three named sections.

- `identity`: who the worker is and its one job.
- `forbidden`: the boundaries, never methods, never why.
- `mission`: the trigger, the input, the output.

Extras follow only as execution needs; a section that does not change execution does not exist. The sections are instruction text; nothing parses them at runtime. A step page states what counts as done. It carries `objectives` for the success criteria, or `objective` when there is exactly one; neither appears when completion is obvious from one sentence. `frame` appears only when the page reads the work from another vantage than the charter's; absence is the normal case. The body is prose or steps, never both: prose for work that flows, steps for work that orders. Grammar stays optional; it sits only where the work branches, repeats, or stops early, and a linear step stays plain prose.

The lint is binary on presence and order: sections present and ordered, extras serving execution, the criterion present, the body singular. Whether a section is any good, or whether a `frame` was needed, is judgment and stays judgment.

## Anti-patterns

- **Nested cycles**: a `cycle` inside another `cycle` (directly or through a `condition`) leaves rounds with two owners and no single closure rule. Keep one repetition arc per workflow. ([ADR-20261210-01](../../docs/20261210-01-control-grammer/index.md))
- **Worker-declared closure**: a cycle worker deciding it is done exits early and unaccountably; closure is not the worker's to declare. ([ADR-20261210-01](../../docs/20261210-01-control-grammer/index.md))
- **Mixed condition forms**: `<when>`/`<default>` inside a guarding condition, or bare `step`/`cycle` directly inside a selecting condition, mixes two behaviors the grammar holds apart. ([ADR-20261210-01](../../docs/20261210-01-control-grammer/index.md))
- **Body fallback**: counting on a `<step>` body when dynamic instructions fail. Set `inline="true"` when the body is the instruction. ([ADR-20261210-01](../../docs/20261210-01-control-grammer/index.md))
- **Templated shape**: the shape is named, not templated. Pasting one skeleton into every page manufactures sections that serve nothing. A step whose completion is obvious from one sentence carries no `objectives`. ([ADR-20261212-04](../../docs/20261212-04-charter-shape/index.md))

## Variations

No cross-domain variations yet.

## Used In

- [workflows](../domains/workflows.md) — authored loop pages name the charter shape the vocabulary is written into.

## Evolution

| Date       | ADR                                                                | Key Decision                                                                                                                                                                                                                            | Change              |
| ---------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| 2026-12-10 | [ADR-20261210-01](../../docs/20261210-01-control-grammer/index.md) | Introduced the charter control-flow vocabulary (`step` sequence, `cycle` guarded repetition, `condition` selection) with checkable guard statements and cycle nesting capped at one level                                               | Concept introduced  |
| 2026-12-12 | [ADR-20261212-04](../../docs/20261212-04-charter-shape/index.md)   | Authored charters take a named shape: `identity`, `forbidden`, `mission`, execution extras, then the `<workflow>` block; step pages state done and write prose or steps. The lint stays binary on presence and order, grammar optional | Charter shape added |

## Related
