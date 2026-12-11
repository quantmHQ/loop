---
title: Loop Writer
description: Author workflows for both runtimes from one interview and one operating system
---

# Brief: Loop Writer

## Problem

A user wants a loop and does not know quantm. They know their work: what comes in, what they do, what goes out. The writer turns that into a charter and steps the engine can fly, without teaching the engine back to them.

Two runtimes read what it writes. `agent` launches `flywheel`; `inline` flies the loop in the caller's session. Authoring is the same for both, so the writer must not fork by kind, and the operating system must exist once or the runtimes drift.

The work is two-pronged: the `qtm` skill has no inline path, and building one surfaced that the operating system is tied to the flywheel agent while three consumers now need it.

## Appetite

Medium. One reference and one router branch. No new MCP tools.

## The Skill

The skill classifies bootstrap and hands everything else to `flywheel`. An `inline` loop cannot run: the caller's session never receives the OS, and the skill has no branch that would load it.

The workflow it must become:

```mermaid
flowchart TD
    Q["qtm {request}"] --> B{"bootstrap or create a workflow?"}
    B -->|"yes"| BS["bootstrap reference"]
    B -->|"no"| S["loops: find the loop, read kind"]
    S --> K{"kind"}
    K -->|"inline"| C["load the OS"]
    C --> I["leap the charter, fly the steps in this session"]
    K -->|"agent"| A["launch flywheel with the loop and request verbatim"]
```

- Classify first, once. The loop is never re-classified from inside.
- The skill teaches no tools beyond the branch.
- `agent` forwards the request unchanged.
- `inline` loads the OS before leaping. The charter is never read without it.

## The OS

The OS is the cockpit and the leap discipline, `agents/defs/flywheel/body.njk`.

It is required in three places:

- the flywheel agent's system text, where it lives today;
- the inline reference, because an inline loop runs in the caller's session;
- the interview, because bootstrap designs loops with the same vocabulary.

Three renderings of one text. Repeating it is not good software.

## The Writer

### Understanding

The writer extracts the loop's shape from the user's words: trigger, input, steps, branches, repeats, output, stops.

A step is understood when its input, output, and failure can each be stated in one line. Until then, ask one concrete question in the user's world, never in quantm's vocabulary.

### Interview

One question at a time, each with a proposed default. Open once and wide: what comes in, what you do, what goes out, unorganized. Then probe only where the answer changes the shape: a bad run, a decision, a repeat, a stop.

Never ask about quantm, never ask two things at once, never run a questionnaire.

### Diagram

Mermaid is the spec and the approval artifact. Redraw after every answer, with the user's own words as nodes and their conditions as edges. Iterate until they approve it. Nothing is written before that.

### Write

Charter and steps under `.agents/quantm/workflows/<slug>/` in the user's realm, or in this project's realm on request. `description` on every page. Control vocabulary only where the work branches or repeats. Validate the slug, never overwrite an existing loop: load it, redraw it, update only on an explicit yes.

Then prove it: the search finds it, and the charter and every step render.

## Assumptions

- A user can describe their workflow in their own words when asked one question at a time.
- A mermaid diagram is easier to correct than prose, and is enough to approve a loop.

## Rabbit Holes

- The interview as a questionnaire. A form of prompts is not an interview; each answer must change the next question.
- Kind in the authoring reference. Runtime semantics in the writer is lane mixing; `agent` is the default and the router owns the rest.
- The server driving the interview. Elicitation costs a turn per question and cannot adapt; the server stays thin.
- Frontmatter on steps. Charter only.

## No-Gos

- No bootstrap workflow template.
- No per-kind fork of the reference.
- No MCP elicitation or `inputRequired` in the writer.
- No e2e tests; unit specs and a stdio smoke test.

## Findings

- `src/agents/defs/flywheel/body.njk` holds the cockpit and the leap discipline; `src/agents/flywheel.ts` renders it per harness.
- `src/tools/loop/kind.ts` reads `kind` from frontmatter, `agent` unless an exact `inline`; `loops` surfaces it.
- `src/skills/qtm/SKILL.md` classifies bootstrap before anything else.

## Recommendations

- Start with the interview: it is the product, and the rest is only as good as what it extracts.
- Prove it by writing one real loop end to end, from first question to rendered steps.
