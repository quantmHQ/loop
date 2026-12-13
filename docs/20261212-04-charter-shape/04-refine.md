---
title: Charter and Step Shape — Refine
description: The writing loop flies two workflows on `kind` — create writes a new loop's pages, refine lands typed corrections on an authored loop
---

# Charter and Step Shape — Refine

The writing loop forks on `kind`: `create` writes a new loop's pages, `refine` lands typed corrections on an authored loop.

## `apps/loop/src/prompts/skills/qtm/references/refine.md`

Lands as:

```md
# Refine

You are refining an authored loop: adding, removing, or refining its steps. The loop exists; you change it on approval.

## Read

Load the loop: its charter and every step page. Understand it before anything else.

## Show

Show the picture, then open the interview:

> "How do you want to modify the workflow?"

## Interview

One question per message, at most one question mark, your best guess attached. Their words only; mirror any they say. If they do not know, offer two plain options, or propose a default and write `(assumed)` in the node label.

They add a step:

> "What should the step do, in your words?" — then: "Where does it sit — right after `sanity`, or somewhere else? I'd guess right after."
> Name it from their words: "So `verify-payment`?"

They refine a step:

> "What is wrong today — what should the step do differently?" — then: "Does the change move the step — its order, its inputs — or only its insides? I'd guess only its insides."

They remove a step:

> "Which step goes?" — then: "What happens to its work — dropped, or does a neighboring step absorb it? I'd guess dropped."

Keep asking until the step's page could stand alone: what goes in, what to do, what comes out, when it stops or asks.

A repeat inside the step needs its exit. A choice needs both sides: if yes, and if no.

Redraw the whole picture after every answer, and ask:

> Does this match, or is there more to refine?

## Approve

Iterate until they approve. A correction is not a yes. A maybe is not a yes.

## Launch

Confirm with the user, one at a time:

- **The target**: the loop's name and routine, and its folder under `.agents/quantm/workflows/` or `~/.agents/quantm/workflows/`.
- **The corrections**: every add, remove, and refine, read back.

Also carry the refined picture as drawn, and the assumptions: every detail marked assumed, plus anything they left open.

Then read `references/inline.md`, and call `leap` on the quantm mcp server with `name: bootstrap` and `params: { kind: 'refine' }`. The first step confirms the corrections from this conversation; the writing loop takes it from there. Do not write a page yourself.
```

## qtm `SKILL.md`

The authoring line splits in two:

```text
- Authoring: make a new workflow: read `references/bootstrap.md`. `bootstrap` is an alias.
- Refining: change an authored workflow — add, remove, or refine its steps: read `references/refine.md`. `refine` is an alias.
```

`references/bootstrap.md` — the existing-name line becomes routing:

```text
If a loop with that name already exists, that is refine: read `references/refine.md`. If you write in this project and a loop with the same name exists in theirs, say it will hide that one.
```

and the leap line carries the kind:

```text
Call `leap` on the quantm mcp server with `name: bootstrap` and `params: { kind: 'create' }`. The first step confirms the answers from this conversation; the writing loop takes it from there. Do not write a page yourself.
```

The compiled copies under `.agents/skills/qtm/` land the same three changes.

## Done

`pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1` — 4 targets pass, and one refine flight against `lean/code`.

No engine change. No shipped workflow touched. The interview gains no new questions: the corrections are the interview.
