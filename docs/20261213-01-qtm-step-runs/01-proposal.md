---
title: Step Entry and Loop Addresses
description: "Refactor the qtm skill to run individual steps correctly"
---

# Step Entry and Loop Addresses

## Problem

Three specific events, all observed in one session of using our own skill:

- **The skill was asked for the lint step.** `qtm lint with bootstrap` leapt the lint page alone. The checklist arrived with no charter — no engine premise, no world the step operates in. The worker held a page pointing at facts nobody held.
- **A step page mentioned a step that had not flown.** `ladder.md` referenced `sanity` — a page that loads later in the loop. The worker would have invented its content; it was caught by hand, not by the skill.
- **A step request could not be routed.** "Lint lean code" has no target to resolve to: `bootstrap` and `refine` are global process names, not addresses — there is no name / routine / step composition for the skill to land on.

All three are the same failure the engine exists to prevent — the worker holding wrong or missing context — arriving through our own invocation path.

## Appetite

One working session. The skill instructions and a path move — if either slice needs an engine internals change, it is out of appetite.

## Solution

**The skill's job ends at identify and load.** It classifies by searching the loops against the request's own words — the goal is not to teach syntax; the user can invoke any which way, and judgment maps it to an address. Step requests and loop requests load differently:

```mermaid
flowchart TD
    user_request["user request"]
    classify["classify"]
    step_q["step?"]
    load_charter["load the charter"]
    load_step["load the step"]
    run_one["run one step"]
    kind_q["kind?"]
    inline["load inline.md"]
    fly["fly the loop"]
    dispatch["dispatch flywheel"]

    user_request --> classify
    classify --> step_q
    step_q -->|yes| load_charter
    load_charter --> load_step
    load_step --> run_one
    step_q -->|no| kind_q
    kind_q -->|inline| inline
    inline --> fly
    kind_q -->|else| dispatch
```

- **Step lane** — load the charter, load the step, run one step. Done. A step never loads alone: the charter brings the engine premise, the world the step operates in, and re-teaches where the step's own page is thin.
- **Loop lane** — `kind` decides. `inline` loads `inline.md` and flies here. Else — including `kind` absent, which is `agent` — dispatch to flywheel with exactly two things: **loop, request**. Nothing else.
- **Addresses** — `bootstrap` moves to `core/workflow`: one path change, engine-silent. `workflows/core/workflow/charter.njk` resolves to `core / workflow`; `workflows/core/workflow/steps/lint.njk` to `core / workflow / lint`. The `kind` fork keeps working untouched. Legacy words still route — "bootstrap" is absorbed by judgment, not taught as syntax.

## Rabbit holes

- **A phrase-matching engine.** Mapping any phrasing to an address ("lint it", "fix the lint workflow", "debug lean") invites synonym tables and intent classifiers that must track every way a user says "lint" — forever. Avoided: `loops` search plus LLM judgment do the mapping; the skill carries no phrase list.
- **"Just load the page."** Loading a whole charter for one step run looks wasteful — the shortcut is loading the step page alone. Avoided: the page alone is the failure being fixed. A step page references nothing it does not carry; the charter is what makes those references resolve.
- **A migration under a rename.** `bootstrap → core/workflow` reads like a restructure: retire `kind`, split routine charters, redistribute shared pages. Avoided: resolution is path-driven — `entries.ts` walks the tree and inverts whatever it finds — so the move is `git mv` plus reference updates, verified engine-silent.
- **A compatibility layer for legacy words.** Existing muscle memory says "bootstrap" and "refine"; a rename invites an alias registry maintained forever. Avoided: judgment absorbs legacy words at the skill; no registry exists to maintain.

## No-gos

- No engine internals changes — the rename is a path move.
- No step promotion — lint stays a step; steps stay just-in-time.
- No new loops — `bugfix` and `debug` join `lean` in a later pitch.
- No authoring-lane changes — `core/workflow`'s interview and writing steps fly as they do today.
