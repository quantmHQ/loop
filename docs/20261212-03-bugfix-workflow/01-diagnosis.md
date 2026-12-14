---
title: Bugfix Workflow Diagnosis
description: The shipped bugfix workflow declares five steps, serves three, and is invisible to loops
---

# Bugfix Workflow Diagnosis

## Symptom

`leap({ name: "bugfix" })` resolves and returns a charter whose own text is broken. Two of the five declared steps have no page, so a leap into `reproduce` or `fianlize` returns `not_found`. `loops({ query: "bugfix" })` returns `[]`: the workflow is not discoverable by the skill router. The tree copies to `dist/prompts` unchanged and publishes as-is.

## Traced path

`workflows/bugfix/charter.njk:11-18` declares five steps. `workflows/bugfix/steps/` serves three.

| Declared step | Order | Page                                     | Result      |
| ------------- | ----- | ---------------------------------------- | ----------- |
| `record`      | 1     | `steps/record.njk`                       | resolves    |
| `trace`       | 2     | `steps/trace.njk`                        | resolves    |
| `reproduce`   | 3     | none                                     | `not_found` |
| `diagnose`    | 4     | `steps/diagnose.njk`                     | resolves    |
| `fianlize`    | 5     | none — `steps/write.njk` matches no name | `not_found` |

- `charter.njk:14-16` opens `<condition guard="can be reproduced" order="3">` and closes it with `<condition>`. The tag never closes.
- `charter.njk:15` gives the child step `order="3"`, the same value as its condition at line 14.
- `charter.njk:1` starts with prose. No frontmatter, so no `description` and no `kind`.
- `tools/loop/loops.ts:16-20` builds its search source from frontmatter alone. With none, the workflow never enters the ranking and never appears in a match.
- `workflows/bugfix/format.njk:1` names `raise` as a consumer. `format.njk:3-7` sets five bold leads where `doc-style` requires headings. The file carries no frontmatter, so `{ name: "bugfix", routine: "format" }` is unlisted too.
- `steps/record.njk:6` claims under `adrs/src/<nnnnn>-<slug>/`. The records root is `config.adrs.path`, claimed with `docs { next }`, which returns the folder name verbatim.
- Every step page wraps its body in `<step name=… order=…>`: `record.njk:1`, `trace.njk:1`, `diagnose.njk:1`, `write.njk:1`. The runtime loads a step page as one instruction; the inner steps never execute, and the outer ones shadow the charter's order.
- No file in the workflow names `okfs` or `docs`. `trace.njk:4` says "open every file it names", so prior knowledge is reachable only by reading the records or bundle folders directly.
- `core/prompts.spec.ts` has no case for `workflows/bugfix/*`. The single `bugfix` string at line 298 is a routine-path fixture for the bootstrap target, not this workflow.

The declared flow today:

```mermaid
flowchart TD
  R[record] --> T[trace]
  T --> C{"can be reproduced"}
  C -->|yes| P["reproduce<br/>no page → not_found"]
  P --> D[diagnose]
  C -->|no| D
  D --> F["fianlize<br/>no page → not_found"]
  F -.-> W["write.njk<br/>orphaned, never named"]
```

## Root cause

The workflow is instruction text that no call exercises. Its step list is prose inside the charter and its pages are files; nothing compares the two sets. `leap` resolves a declared step only when that step is leapt, so a missing page is a runtime miss, never a load error. `loops` reads frontmatter, so a page without a description is invisible to discovery. The workflow is readable, shippable, and untested.

The pages were moved as bytes from a template tree that spoke an older vocabulary. Three consequences follow from the move, not from the design:

- The address is `adrs/src` because the records root had a different name and a different claim path when `record.njk` was written.
- `raise` is a consumer because a routine by that name existed in the source tree. No current workflow or tool resolves it.
- The unclosed `<condition>` and the duplicate `order` survive because the runtime never parses the XML. It renders text; the model reads the text. A malformed instruction teaches a malformed flow instead of failing.

Nothing in the tree lints the prompt files the loop ships. The bootstrap writer lints the loops it authors; it never lints itself or its siblings.

## Fix direction

Rewrite the six pages against the current runtime and tools, and give the workflow the frontmatter that makes it discoverable. The target flow:

```mermaid
flowchart TD
  E[evidence<br/>stacktrace · error · report] --> R["record<br/>claim the record home"]
  R --> T["trace<br/>walk to file and line<br/>okfs + docs enrichment"]
  T --> C{"the evidence reproduces<br/>on this machine"}
  C -->|yes| P["reproduce<br/>run it, record what came back"]
  C -->|no| D
  P --> D["diagnose<br/>cause, fix direction, scale call"]
  D --> W["write<br/>load bugfix/format<br/>write at the claimed path<br/>return the contract"]
  W --> O[diagnosis in the record folder]
```

- `charter.njk`: frontmatter `description`; the five steps above, the child at `order="1"` inside the condition, `</condition>` closed.
- `steps/reproduce.njk`: new page for the conditional step. The reproduction is stated, or its absence is stated.
- `steps/record.njk`: claim through `docs { next }`; a record named by the evidence is found with `docs { search }` and taken as-is.
- `steps/trace.njk`: walk to file and line; enrich through `okfs { search }` and `docs { search }`, read hits with `okfs { show }` and `docs { show }`. No path into a bundle or records folder.
- `steps/diagnose.njk`, `steps/write.njk`: net-state prose, no nested `<step>` wrappers. `write` loads `{ name: "bugfix", routine: "format" }`, writes at the claimed path, returns the delivery contract.
- `format.njk`: `##` headings, frontmatter `description`, no `raise`.

Scale: seven prompt files, one README row, one test group in `prompts.spec.ts`, two docs. No engine change.

## Outside-scope findings

- No lint runs over `prompts/workflows/**` itself. The workflow's defects passed every existing check.
- `kind` defaults to `agent` for the workflow, which is the right behavior, but by default, not by statement.
- The charter includes no `_os` fragment, so the bugfix worker runs without the interpreter or identity rows its sibling workflows include.
- `steps/write.njk` was orphaned before the copy: the charter names the step `fianlize`, so the page never had a caller.
- The `loops` description is the only discovery surface. A workflow with one is ranked; a workflow without one does not exist to the router, however many pages it ships.
