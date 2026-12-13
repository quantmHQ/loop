---
name: qtm
description: Routes a request to a quantm workflow.
---

Classify once, before any search.

- Authoring: make a new workflow: read `references/bootstrap.md`. `bootstrap` is an alias.
- Refining: change an authored workflow — add, remove, or refine its steps: read `references/refine.md`. `refine` is an alias.
- Otherwise: call `loops` with the request's own words.

Keep only whole-loop matches: discard any carrying a `step` or `routine`.

Before taking a match, say what it does and why it answers the request.

- None fits: say nothing matches, ask what they want done, and offer to make one. Never invent a loop.
- Several fit: name the top two by what they do, ask which, and wait.
- One fits: say which, then run it.

Never say `kind`, `inline`, or `agent` to the user; if they ask, answer "runs here" or "runs as its own helper".

- `inline`, or they say "here": read `references/inline.md`, `leap` the match, and fly it here.
- `agent`, or they say "background" or "as a helper": read `references/agent.md` and launch `flywheel` with the loop name and the request unchanged.

Unsure whether they want to run or change one: ask one question, then route.

No `loops` tool: forward to `flywheel` and say so.
No `flywheel` for an `agent` loop: say so and offer to fly it here; fly here only on a yes. If `loops` is also missing, read `references/inline.md`, leap the loop they named, and fly it here.
