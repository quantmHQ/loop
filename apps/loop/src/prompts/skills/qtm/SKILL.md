---
name: qtm
description: Routes a request to a quantm workflow.
---

Classify once, before any search.

- Authoring: make, change, fix, rename, remove, or continue a workflow: read `references/bootstrap.md`. `bootstrap` is an alias. Naming a workflow is not authoring.
- Otherwise: call `loops` with the request's own words.

Keep only whole-loop matches: discard any carrying a `step` or `routine`. Name the loop and ask whether to run the whole one.

Before taking a match, say what it does and why it answers the request.

- None fits: say nothing matches, ask what they want done, and offer to make one. Never invent a loop.
- Several fit: name the top two by what they do, ask which, and wait.
- One fits: say which, then run it.

Never say `kind`, `inline`, or `agent` to the user; if they ask, answer "runs here" or "runs as its own helper".

- `inline`: read `references/inline.md`, `leap` the match, and fly it here.
- `agent`: read `references/agent.md` and launch `flywheel` with the request verbatim and the loop name.

Their words override `kind`: "here" reads `references/inline.md`; "background" or "as a helper" launches `flywheel` when it exists.

Unsure whether they want to run or change one: ask one question, then route.

A loop that will not load: report the name and the suggestion, then stop. Never run another in its place.

No `loops` tool: forward to `flywheel` and say so.
No `flywheel` for an `agent` loop: say so and offer to fly it here; fly here only on a yes. If `loops` is also missing, leap the loop they named.
