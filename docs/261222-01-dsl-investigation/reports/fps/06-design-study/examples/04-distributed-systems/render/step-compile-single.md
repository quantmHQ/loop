Served by: `leap({ name: 'okf', routine: 'compiler', step: 'compile' })` — a direct step leap, found via `loops` ("spawn specialists for a classification"), or loaded mid-flight after the charter.

<load step="compile" loop="okf/compiler" order="2" of="9">
One step of the compiler loop: Deliver one record folder into the wiki. Every changed page must be settled or halted with its findings verbatim.
Deliver this step completely before loading anything further. Loaded standalone: run it, report, stop.
</load>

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
