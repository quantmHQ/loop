---
name: qtm
description: Routes a request to a quantm workflow.
---

Classify the request once.

- If it names `bootstrap`, or asks for a new workflow: read `references/bootstrap.md`.
- Otherwise: call `loops` and take the top match.

Branch on the match's `kind`:

- `inline`: read `references/inline.md`, call `leap` for the loop, and fly the steps in this session.
- `agent`: read `references/agent.md` and send the request and the loop name to `flywheel` unchanged.

No match: say so and ask. Never invent a loop.

If `loops` is unavailable, the install is partial or manual. Forward the request to `flywheel` and report that you did.
