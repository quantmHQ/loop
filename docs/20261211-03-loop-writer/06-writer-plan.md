---
title: Writer Plan
description: Route every request to its runtime, fly inline loops in session, and author loops from any user's work
---

# Writer Plan

## Goal

The `qtm` skill routes every request to the right runtime, the inline reference flies a loop in the caller's session, and the bootstrap reference authors a loop for anyone. Three phases, each shippable on its own and each leaving the product working.

## Phase 1: Skill Skeleton and OS Startup

### Routing

The skill classifies once and never again:

- A request that names `bootstrap`, or asks for a new workflow: read `references/bootstrap.md`.
- Anything else: call `loops`, take the most appropriate match, and read its `kind`.
- `kind: inline`: read `references/inline.md` and fly the loop in this session.
- Otherwise (`agent`): read `references/agent.md` and launch `flywheel` with the user request verbatim and the loop name.
- No match: say so and ask. Never invent a loop.
- No `loops` tool: forward to `flywheel` and say that you did.

### OS Startup

The caller now names the loop, so the agent no longer searches on entry:

- Enter the named loop with `leap`. The charter loads.
- Search `loops` first only when no loop is named, which is a direct invocation of the agent.
- Keep the rule that no work begins before the charter is in hand.

### Files

- `apps/loop/src/prompts/skills/qtm/SKILL.md`: align to the routing above.
- `apps/loop/src/prompts/_os/flywheel.njk`: the startup step.
- `apps/loop/src/prompts/skills/qtm/references/agent.md`: only if the handoff wording changes.

### Verification

- Render the skill record and read the routing back.
- Live: a bootstrap request reads the bootstrap reference; a loop request with `kind: agent` launches `flywheel` with the loop name, and the agent's first leap is that loop, not a search.

## Phase 2: Inline Reference

### Behavior

`references/inline.md` runs in the caller's session:

- No identity to assume, no handoff, no sub-agents.
- Includes `grammar` and `pilot`.
- Leap the named loop, fly the charter in order, report the outcome, artifacts, and blockers.
- A missing loop is reported and stops; it is never invented.

### Files

- `apps/loop/src/prompts/skills/qtm/references/inline.md`

### Verification

- Write one inline loop by hand, mark its charter `kind: inline`, and fly it end to end in a session.

## Phase 3: Bootstrap Reference

### Behavior

The interview turns any user's description into a flyable loop.

- The unit is the artifact: one step, one page, one result. Split a sentence that names two results; merge steps that only polish the same one. A decision or a repeat is charter vocabulary, not a step.
- One real instance: ask for the last real case, then name input, output, and failure from it and reflect them back concretely. A step is understood when all three are one line.
- The diagram is the approval artifact: nodes are steps, edges are conditions and repeats, redrawn after every answer. Nothing is written before the user approves it.
- Writing: slug, realm target, charter fields, step pages, a `description` on every page, `kind: inline` only when the user asks for an in-session loop, never overwrite, prove with `loops` and `leap`.

### Files

- `apps/loop/src/prompts/skills/qtm/references/bootstrap.md`
- `docs/20261211-03-loop-writer/01-brief.md`: the kind decision, if the `inline` line is accepted.

### Verification

- Bootstrap one real loop end to end in a scratch project: approve the diagram, confirm the pages, then `loops` finds the loop and `leap` renders the charter and every step.

## Invariants

- The writer teaches no runtime: no flight rules, no kind semantics beyond one line.
- One question at a time, never a questionnaire.
- Nothing is written before the diagram is approved.
- No new MCP tools.
- `pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1` passes at the end of every phase.

## Out of Scope

- A mermaid block inside the written pages.
- Elicitation or structured forms.
- `_os` changes beyond the startup step.
- E2E tests.
