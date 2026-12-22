# Rendered step — `leap({ name: 'okf', routine: 'compiler', step: 'compile' })`

The text below the marker is the exact delivery: the step body alone, `{{ okf }}` interpolated with this repository's OKF root.
No frame repeats here — the charter already delivered it; the step render is the just-in-time payload.

---

Project the classification, then spawn the specialists. A specialist sees only its slice — never the whole contract.

Flatten `domains` to leaf paths: a bare `<root-slug>` is a leaf; `{ "<root-slug>": { "<child-slug>": {} } }` is `<root-slug>/<child-slug>`; deeper nesting appends segments.

Spawn, in one fan-out:

- the distill workflow once per leaf path, `lens: domain` — `okf/distill on <folder> lens: domain`, carrying that leaf's routed documents, the target leaf path, and the projected classification: only that leaf's `domains` entry, only specs routed to it, only notes mentioning it
- the distill workflow once per concept, `lens: concept` — `okf/distill on <folder> lens: concept`, carrying the concept slug, its routed documents, and the projected classification with `domains` reduced to the slugs classified for that concept
- the specs workflow once, only when the classification carries spec actions — `okf/specs on <folder>`, carrying the spec actions from the classification; zero actions → no spawn, carry a vacuous contract

Parallel across distinct parents; sequential within a shared parent — two compilations editing one parent hub's catalog must not race. Every report must carry its contract; an invalid or missing Index Delta fails fast: `Delegation failed: missing or invalid Index Delta.`

Removed routing — when `/Users/ysf/Work/quantm/quantm/.okfs/removed.md` exists: read it with `/Users/ysf/Work/quantm/quantm/.okfs/index.md`, map each `## [source-slug] → [target-slug]` heading to its targets, spawn the matching workflow per slug with `/Users/ysf/Work/quantm/quantm/.okfs/removed.md` as the folder path, then delete `/Users/ysf/Work/quantm/quantm/.okfs/removed.md`. Never spawn the classifier for this; never ask.

Discovery routing — one round, no recursion: slugs in a delta's `discovered` that the classification missed spawn the matching workflow, Type inherited verbatim, same validation.

The ledger drains to zero in this step — `removed.md` deleted, every `discovered` slug routed.
