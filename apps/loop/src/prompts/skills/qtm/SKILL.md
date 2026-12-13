---
name: qtm
description: Routes a request to a quantm workflow.
---

Quantm is exposed through its mcp tools: `loops` and `leap`. They are assumed. Without them, exit and say so.

The request arrives in any phrasing. Judgment maps it to a loop, a routine, a step, or the writer. `bootstrap` and `refine` are legacy names; judgment absorbs them.

Route:

- Create a workflow: read `references/workflow.md`, then `leap` `core / workflow` with the confirmed answers.
- Refine a workflow: read `references/refine.md`, then `leap` `core / workflow` with `kind: refine` and the corrections.
- Run something: search `loops` with the request's own words.
  - Nothing fits: say so, ask what they want done, offer to make one. Never invent a loop.
  - Several fit: name the top two by what they do, ask which, wait.
  - One fits: state the match in one line, then load it.

Loading a run:

- A step: read `references/step.md`.
- A whole loop: the charter declares `kind`.
  - `inline`: read `references/inline.md`, `leap` the match, fly the loop here.
  - `agent` — absent `kind` is `agent`: read `references/agent.md`, launch `flywheel` with the loop name and the request unchanged.

A taken match is taken: state it and work. Re-parsing the request after the match is drift.
