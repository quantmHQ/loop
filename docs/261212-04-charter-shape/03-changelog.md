---
title: Charter and Step Shape — Changelog
description: The writer names the charter sections and the step shape, and the lint checks presence and order
---

# Charter and Step Shape — Changelog

## Summary

The bootstrap writer now names structure, not content order. An authored charter carries `identity`, `forbidden`, `mission`, execution extras, and the `<workflow>` block, in that order. A step page carries `objectives` or `objective`, an optional `frame`, and a body of prose or steps. Grammar stays optional. The lint checks presence and order of the sections.

## Charter page

`workflows/bootstrap/steps/charter.njk` replaces the content-order body line with the sectioned net state:

- `identity` — who the worker is and its one job, one or two lines.
- `forbidden` — the boundaries; never methods, never why.
- `mission` — the trigger, the input, the output.
- Extra sections only as execution needs — tone, placement, an output contract, a hand-off rule. A section that does not change execution does not exist.
- Then the `<workflow>` block: confirmed names, `order` everywhere.

Frontmatter, the spec line, and the folder line are unchanged.

## Step page

`workflows/bootstrap/steps/step.njk` replaces the four-part body line with the shaped net state:

- `frame` — present only when the step reads the work from another vantage point; absence is the normal case.
- `objectives` for the success criteria, `objective` when there is exactly one; neither when completion is obvious from one sentence.
- Body: prose or steps, never both.
- Grammar — `condition`, `cycle`, `halt` — sits only where the work branches, repeats, or stops early. Grammar is not required; a linear step stays plain prose.

## Writer charter

`workflows/bootstrap/charter.njk` — the `<pages>` block states the shape in three lines: the loop's two page kinds, the charter's five parts in order, the step page's `frame`/`objectives`/prose-or-steps. The description rule, the stand-alone rule, the placement rule, and the user's-words rule are unchanged.

## Lint

`workflows/bootstrap/steps/lint.njk` — four rows:

- Under `The charter`: the four sections and the `<workflow>` block in that order; every section between `mission` and `<workflow>` serves execution.
- Under `Each step page`: `objectives` or `objective`, with `frame` only on a vantage change; body prose or steps, never both.

Placement, answers, `<workflow>` and `order`, stand-alone, and spec rows are unchanged.

## Verification

```sh
pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1
```

Four targets pass; 16 suites, 133 tests.
