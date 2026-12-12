---
title: Charter and Step Shape — Plan
description: The four product-surface changes that give authored loops the shipped charters' shape
---

# Plan: Charter Shape

The authored artifacts take the shipped charters' shape. Four files change; everything else in each file is byte-identical.

## `apps/loop/src/prompts/workflows/bootstrap/steps/charter.njk`

Lands as:

```text
`charter.md` at the target, standing alone.

Frontmatter: `description: {{ description }}` verbatim; `kind: inline` for `inline`, no `kind` key for `agent`.

Sections, in this order:

- `identity` — who the worker is and its one job. One or two lines.
- `forbidden` — the boundaries. Never methods, never why.
- `mission` — the trigger, the input, the output.
- Extra sections only as execution needs: tone, placement, an output contract, a hand-off rule. A section that does not change execution does not exist.

Then the `<workflow>` block: the confirmed steps named exactly as their pages, `order` on every step, condition, and cycle.

The spec read at step 1 is the only authority on control shape; omit what this charter cannot reach.

The folder is `{{ name }}`; every `name` is one of {{ steps }}; every part carries `order`.
```

## `apps/loop/src/prompts/workflows/bootstrap/steps/step.njk`

Lands as:

```text
`steps/<name>.md` for one confirmed step, named exactly as the charter names it.

Frontmatter: a one-line `description` in the user's words.

`frame` when the step reads the work from another vantage point than the charter's. Absence is the normal case.

`objectives` for the success criteria; `objective` when there is exactly one. Neither when the body's completion is obvious from one sentence.

The body is prose or steps, never both. Prose for work that flows; steps for work that orders.

The spec read before this step is the only authority on control shape; repeat nothing it states. Grammar sits where the work branches, repeats, or stops early, with `order` on every condition and cycle. Grammar is not required; a linear step stays plain prose.

The loop folder is `{{ name }}`; the page name is a confirmed step name: {{ steps }}.
```

## `apps/loop/src/prompts/workflows/bootstrap/charter.njk`

`<pages>` carries:

```text
  A loop is `charter.md` and `steps/<name>.md`.
  The charter carries `identity`, `forbidden`, `mission`, execution extras, and the `<workflow>` block, in that order.
  The steps are a `<workflow>` block: every step, condition, and cycle carries `order`.
  A step page carries `frame` when the vantage changes, `objectives` or `objective` for done, and a body of prose or steps.
```

All other blocks — `<missing>`, params, `<forbidden>`, `<tone>`, `<params>`, the include, the `<workflow>` — byte-identical.

## `apps/loop/src/prompts/workflows/bootstrap/steps/lint.njk`

The checklist gains, under `- [ ] The charter`:

```text
  - [ ] It carries `identity`, `forbidden`, `mission`, and the `<workflow>` block, in that order.
  - [ ] Every section between `mission` and `<workflow>` serves execution.
```

Under `- [ ] Each step page`:

```text
  - [ ] It carries `objectives`, or `objective` when there is one; `frame` only when the vantage changes.
  - [ ] Its body is prose or steps, never both.
```

Existing rows and the send-back prose stay.

## Done

`pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1` — 4 targets pass.

No engine change. No interview change. No shipped workflow touched.
