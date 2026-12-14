---
title: Charter and Step Shape
description: 'Authored loops fly without boundaries or success criteria because the writer names content, never structure'
---

# Charter and Step Shape

## Problem

The bootstrap writer states its artifacts as content in an order, never as sections. The charter is "the trigger, the input, a `<workflow>` block, then the output"; a step page is "what goes in, what to do in order, what comes out, when it fails".

The cost lands on the worker who flies the authored loop:

- No `identity` — it starts without a name and its one job.
- No `forbidden` — the boundaries are whatever the prose implies.
- No `mission` — the trigger, input, and output are scattered through prose instead of standing as the work item's contract.
- No success criterion — a step says what to do; nothing says what counts as done.
- No vantage — every step inherits the charter's point of view, even when its work reads the world differently.

The shipped charters already have the answer. `okf/lint` reads as identity prose, `<frame>`, `<forbidden>`, `<objectives>`, `<workflow>`. A worker crossing from an authored loop to a shipped one meets a second, unnamed anatomy. And the lint cannot check structure no instruction names.

## Appetite

Small. Three writer pages, four lint rows, one pass. No engine change, no interview change, no shipped workflow touched.

## Solution

The authored artifacts take the shipped charters' shape.

### The charter

```xml
<identity>who the worker is, and its one job</identity>
<forbidden>the boundaries</forbidden>
<mission>the trigger, the input, the output</mission>
<!-- extras only as execution needs -->
<workflow>
  <step name="…" order="…">…</step>
</workflow>
```

`identity` is one or two lines. `forbidden` is boundaries — never methods, never why. `mission` is the work item's contract. Extras sit between `mission` and `<workflow>`, each changing execution, or they don't exist. The `<workflow>` block keeps today's rules: confirmed names, `order` everywhere, the spec as the only composition authority.

### The step page

`frame` only when the step reads the work from another vantage than the charter's — absence is the normal case. `objectives` states what counts as done, `objective` when there is exactly one. The body is prose or steps, never both. Grammar — `condition`, `cycle`, `halt` — sits only where the work branches, repeats, or stops early; choosing grammar over prose is not required, and a linear step stays plain.

### How it holds

The writer's pages carry the shape as net state — the charter page names the four sections and the order, the step page names `frame`, `objectives`/`objective`, and prose-or-steps. The lint checks presence and order: the four charter sections before `<workflow>`, extras serving execution, the criterion present, the body singular. Presence and order are checkable; whether a `frame` was needed is judgment, and stays judgment.

## Rabbit holes

- Grading section quality. "Is this `forbidden` any good?" is judgment; the lint stays binary on presence and order.
- A skeleton the writer pastes into every page. The shape is named, not templated — a step with one obvious sentence carries no `objectives`.
- Grammar creep. Requiring the control vocabulary would push prose work into XML; optionality is stated, not implied.
- Extending the shape to `bugfix`, `lab`, and `okf` pages in the same pass.

## No-gos

- No runtime parsing of these elements — instruction text only.
- No interview change; the six answers stand.
- No edits to shipped workflows.
- No lint over the shipped tree; that stays open from the bugfix diagnosis.
