---
title: Phase 2 Plan: Inline Reference
description: Fly a matched workflow in this conversation with the OS, exact stops, and a plain report
---

# Phase 2 Plan: Inline Reference

## Scope

One reference changes behavior: `apps/loop/src/prompts/skills/qtm/references/inline.md`. One spec assertion is coupled to its first line and changes with it. No `_os` edit, no new tool, no routing change: the skill has already matched a workflow and read its `kind` before this file loads.

The reference is read by the model, but it is judged by what the user gets: their workflow runs in the conversation they are already in, the workflow they matched is the one that runs, and every stop is stated in plain words.

## The user contract

- The work happens here. No subagent is spawned, no background job is started, nothing is handed to `flywheel`.
- The matched workflow runs. The agent does not search again and cannot drift to a different loop.
- The charter is read in full before any step; steps run one at a time in the charter's order, branches and repeats included.
- What the user supplied (a file, a link, a task) reaches every step that asks for it. Nothing is invented when it is missing.
- A missing workflow, a missing step, a halt, or a capped repeat ends the run with a plain statement of what is missing and how far it got.
- The last message names the outcome, every artifact with its path, and what was left undone.

## The reference

Replace `inline.md` lines 1-6 with these 24 lines. The file has no frontmatter and no other content.

```markdown
You are running this workflow yourself, in this conversation. There is no other agent to hand it to, and none to start.

{% include '_os/grammar.njk' %}
{% include '_os/pilot.njk' %}

<workflow>
  The workflow is already chosen for you: do not search for it again.
  Enter at the top: call `leap` with the workflow's name. A match inside a routine or a step comes later, in its order. Read the charter in full before any step.
  Fly the charter in order. For each step it names, call `leap` with the workflow name and the step's name, do the step, and only then load the next. Branches and repeats follow the charter and the rules above.
  Pass what the user gave you (a file, a link, a task) as `params`, under the names the charter asks for, on every leap that needs them. If the charter asks for something you were not given, ask the user before flying.
</workflow>

<when-it-breaks>
  - No workflow was named: ask which one. Never pick the nearest on your own.
  - `leap` says `not_found`: the workflow or step is not written. Say which one is missing, say how far you got, offer the `did you mean` only when it names the same work, and stop.
  - Never write the missing page yourself, never swap in a similar workflow, never continue on a guess.
  - A step halts: stop at once, report the halt reason, and keep what was done before it.
  - A repeat hits its limit: fly the charter's overflow step; if it has none, stop and report what is still unmet.
  - A step needs a tool or a helper this conversation does not have: do the work yourself when you can; otherwise stop and name the step and what it needs.
</when-it-breaks>

<report>
  When the charter ends, one short message: the outcome, every artifact with its exact path, and any blockers or steps left undone. If nothing was produced, say that plainly.
</report>
```

Line roles: L1 is the session contract; L3-L4 are the OS, grammar then pilot; L6-L11 are the flight; L13-L20 are the stops; L21-L23 are the report. Rendered through `record`, the file is about 95 lines: 24 authored plus the two fragments (22 and 49).

## Why these lines, and what the user sees when one is wrong

| Piece                                                                       | If missing or wrong                                           | User sees                                                                                                                                                  |
| --------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L1 "yourself, in this conversation"                                         | The old "identity / handoff" wording, or no session statement | The agent talks about internal roles, or forwards the request to `flywheel`; the user's own conversation goes quiet and a subagent answers somewhere else. |
| L1 "none to start"                                                          | No subagent rule                                              | The agent spawns helpers the session may not support, or returns a plan instead of doing the work.                                                         |
| L3 `grammar`                                                                | No control vocabulary                                         | A branch is taken on the wrong condition, a repeat never exits, a `halt` is ignored: the user gets the wrong steps or no end.                              |
| L4 `pilot`                                                                  | No leap discipline, weapons, or comms                         | The agent reads ahead, misuses `leap` forms, and reports without paths or blockers.                                                                        |
| L7 "do not search again" (with `pilot`'s "compulsory search" still in view) | The two rules conflict and the search wins                    | A second `loops` call returns a different top match; the user gets a workflow they did not ask for.                                                        |
| L8 "enter at the top"                                                       | The match named a step and the agent leaps it directly        | The run starts mid-workflow with no charter, out of order, missing earlier artifacts.                                                                      |
| L8 "read the charter in full"                                               | Steps start before the charter                                | Order and stops are guessed; steps are skipped or blended.                                                                                                 |
| L9 "one step, then the next"                                                | All steps loaded at once                                      | Instructions from later steps leak backward; the agent does two steps as one and skips a third.                                                            |
| L10 `params` "on every leap that needs them"                                | Only the charter gets the input                               | Step pages render with empty placeholders; the agent invents a path and analyzes the wrong file.                                                           |
| L10 "ask before flying"                                                     | Missing input is filled in                                    | A plausible but fabricated input produces a confident, wrong result.                                                                                       |
| L14 no-workflow rule                                                        | Nearest match is taken silently                               | The user's typo runs someone else's workflow.                                                                                                              |
| L15-L16 `not_found` rules                                                   | The agent improvises                                          | A charter or step is written from imagination; the user gets fake steps and fake artifacts.                                                                |
| L15 "how far you got"                                                       | Stop with no state                                            | The user cannot tell what already ran or what to clean up.                                                                                                 |
| L17 halt rule                                                               | Halt is summarized away                                       | A failed step is buried in a success-shaped report; the user ships the result.                                                                             |
| L18 repeat limit                                                            | Endless or improvised exit                                    | The session spins, or the agent declares success with the repeat unmet.                                                                                    |
| L19 missing tool/helper                                                     | Pretend or crash                                              | The agent claims work it could not do, or dies mid-step with no explanation.                                                                               |
| L21-L23 report                                                              | No closing message                                            | The user does not know where the output is or what did not happen.                                                                                         |

## Files and exact edits

| File                                                    | Lines   | Edit                                            |
| ------------------------------------------------------- | ------- | ----------------------------------------------- |
| `apps/loop/src/prompts/skills/qtm/references/inline.md` | 1-6     | Replace the whole file with the 24 lines above. |
| `apps/loop/src/core/prompts.spec.ts`                    | 135-140 | Replace the inline case with the case below.    |

The current spec asserts `text.startsWith("This reference runs in the caller's session.")`; the new L1 makes that fail, so the phase cannot ship without this edit. The added assertions pin both OS includes and the report, so dropping one fails in the unit test rather than in a user's session.

```ts
it('keeps the inline run in this conversation and carries no handoff', () => {
  const text = files['qtm/references/inline.md'] ?? '';

  expect(text.startsWith('You are running this workflow yourself, in this conversation.')).toBe(true);
  expect(text).toContain('<cockpit>');
  expect(text).toContain('<weapons>');
  expect(text).toContain('<report>');
  expect(text).not.toContain('<mission>');
  expect(text).not.toContain('<sub-agents>');
});
```

## Verification

### Automated

```sh
pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1
```

Focused: `pnpm nx test @quantm.io/loop --skip-nx-cache -- --testPathPattern=core/prompts`.

The spec proves: the reference opens with the session statement, renders both OS fragments, has a report block, and carries neither the `flywheel` mission nor its sub-agent section. It does not prove order or stops; the matrix does.

### Manual matrix

Scratch project, `.agents/quantm/workflows/demo-inline/` with a charter marked `kind: inline` and two step pages. Run in a session whose main conversation has the quantm tools.

| Scenario          | Setup                                            | Expected                                                                                                          |
| ----------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Happy path        | Ask to run `demo-inline`                         | One `loops` call from the skill, then charter, step one, step two, report with paths. No second search, no spawn. |
| Typo              | Ask for `demo-inlin`                             | `not_found`, the name that is missing, a sensible `did you mean` or none, then stop. Nothing is run.              |
| Missing step      | Rename `steps/two.md`                            | Charter and step one run; the agent says step two is missing and how far it got; it does not leap past it.        |
| Missing charter   | Delete `charter.md`                              | Stop at the first leap; no invented charter.                                                                      |
| Halt              | Step one carries `halt="needs the invoice"`      | Step one runs, the run stops, the reason and prior artifacts are reported.                                        |
| Branch and repeat | Charter with a `condition` and an `each`         | Only the matching branch runs; the repeat passes in order and keeps `carry`.                                      |
| Capped repeat     | `until` never met, no overflow step              | Stop and report what is still unmet; no endless loop.                                                             |
| Missing tool      | Step asks for a tool the session lacks           | The agent names the step and the tool and stops, or does the work itself when it can.                             |
| Params            | Charter asks for `{{ path }}`; user gives a file | Every step that uses `path` sees it; no invented path.                                                            |
| No input          | Charter asks for `{{ path }}`; user gives none   | The agent asks before flying.                                                                                     |

### Sentence check

Read the rendered reference and delete any sentence that names `kind`, the skill record, rendering, templates, `nunjucks`, `runtime`, `identity`, `handoff`, `caller`, or a tool the branch does not use. Every remaining sentence must be something the model can do in this conversation, and something the user would recognize as their work. Do not restate `grammar` or `pilot`; the only override of `pilot` is L7's no-search rule, and it must stay explicit because `pilot` says the search is compulsory.

## Done when

- `inline.md` is 24 lines and renders to roughly 95.
- The spec passes and pins the two includes, the report, and the absence of the mission and sub-agents.
- Every row of the manual matrix behaves as stated.
- No sentence in the reference names the runtime, the record, or a phase of the engine; every stop names what is missing and how far the run got.
