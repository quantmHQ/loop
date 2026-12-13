---
title: Charter and Step Shape — Changelog
description: The writing loop forks on `kind` — create and refine — authored pages follow the new page discipline, and qtm routes refining to its own interview
---

# Charter and Step Shape — Changelog

## Summary

The bootstrap writing loop flies two workflows on `kind`: `create` writes a new loop's pages, `refine` applies typed corrections — adds, removes, refines — to an authored loop. Authored pages follow the new page discipline. qtm routes refining to its own interview.

## The two workflows

`workflows/bootstrap/charter.njk` renders on `params.kind`. A leap without `kind` renders re-leap instructions. `create` confirms the picture, scope, routine, name, description, step names, and assumptions. `refine` confirms the target loop, the refined picture, and the corrections; its cycle touches only the pages the corrections name, and the removed step's page is deleted with `order` renumbered around the gap.

## Validate

`validate` confirms the answers from the conversation — one question at a time, best guess attached; nothing is written until every answer is confirmed.

## Page discipline

Authored pages follow the new rules:

- Step pages carry no frontmatter.
- A dynamic step is self-closing: `name` and `order` only, its instruction lives in its page.
- A step with `inline="true"` carries an instructional and complete body.
- Names are kebab case.
- A verification step's list is a markdown checklist.
- Every other list is wrapped in xml tags named for what the list represents.

## Lint

- Frontmatter `description` is one plain sentence — not a tutorial about internals.
- Refine: the refinement landed, every correction visible, nothing else moved; a removed step is gone, no page, no node.
- Create: no page is outside the picture.

## qtm

`references/refine.md` — the interview for changing an authored loop. `SKILL.md` routes: authoring → `bootstrap.md`, refining → `refine.md`. `bootstrap.md` routes an existing loop's name to refine, and its leap carries `kind: 'create'`.

## Verification

```sh
pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1
```
