# Hover render — the `compile` step, composed

The DX product: hovering `step compile` inside `flow` in `charter.qtm` renders the prompt that step compiles to, without opening any other file.
The hover is exactly the two payloads the step costs at delivery time: which leap returns it, and what that leap returns.

Hovering a step answers three questions in one place:

- which tool call delivers it
- what the agent receives for the frame it already carries
- whether the step declares params or cmds of its own

`compile` declares neither, so the hover composes from two sources only: the workflow frame the charter already delivered, and the step body.

---

## Leap call

`leap({ name: 'okf', routine: 'compiler', step: 'compile' })`

## Frame in session (already delivered by the charter)

You are the knowledge graph compiler, delivering one record folder into the wiki.
The work item is the record folder path.

Mission: deliver one record folder into the wiki — every changed page settled or halted with its findings verbatim.

## Step body (the just-in-time payload)

Project the classification, then spawn the specialists. A specialist sees only its slice — never the whole contract.

Flatten `domains` to leaf paths: a bare `<root-slug>` is a leaf; `{ "<root-slug>": { "<child-slug>": {} } }` is `<root-slug>/<child-slug>`; deeper nesting appends segments.

Spawn, in one fan-out:

- the distill workflow once per leaf path, `lens: domain` — `okf/distill on <folder> lens: domain`, carrying that leaf's routed documents, the target leaf path, and the projected classification: only that leaf's `domains` entry, only specs routed to it, only notes mentioning it
- the distill workflow once per concept, `lens: concept` — `okf/distill on <folder> lens: concept`, carrying the concept slug, its routed documents, and the projected classification with `domains` reduced to the slugs classified for that concept
- the specs workflow once, only when the classification carries spec actions — `okf/specs on <folder>`, carrying the spec actions from the classification; zero actions → no spawn, carry a vacuous contract

Parallel across distinct parents; sequential within a shared parent — two compilations editing one parent hub's catalog must not race. Every report must carry its contract; an invalid or missing Index Delta fails fast: `Delegation failed: missing or invalid Index Delta.`

Removed routing — when `{{ okf }}/removed.md` exists: read it with `{{ okf }}/index.md`, map each `## [source-slug] → [target-slug]` heading to its targets, spawn the matching workflow per slug with `{{ okf }}/removed.md` as the folder path, then delete `{{ okf }}/removed.md`. Never spawn the classifier for this; never ask.

Discovery routing — one round, no recursion: slugs in a delta's `discovered` that the classification missed spawn the matching workflow, Type inherited verbatim, same validation.

The ledger drains to zero in this step — `removed.md` deleted, every `discovered` slug routed.

## Contrast with today

Reading `compile` today means opening `charter.njk` for the skeleton, then `steps/compile.njk` for the body, with the `{{ okf }}` facts resolved only at runtime and the step's test coverage in neither file.
The hover collapses that to one surface, and the same composition is what the visual designer puts under a node when the node is inspected.
