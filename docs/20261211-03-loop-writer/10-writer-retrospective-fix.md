---
title: Writer Retrospective and Fix
description: Separates the runtime OS from the bootstrap authoring workflow, and records the mistakes, the correct design, and the correction plan
---

# Bootstrap and Runtime OS

The runtime is the pilot's operating system. The authoring path is a workflow. They are two products, and they share one prompt tree. That sharing is the source of the mistakes below.

## Retrospective

### M1. Authoring rules sit in the runtime

State: `_os/pages.njk` holds authoring rules. The bootstrap entry includes it. No runtime consumer uses it.

Error: `_os` is the operating system. Its content must serve the pilot. Writer training in that directory breaks the contract.

Cost: every runtime install carries authoring text. A change to authoring rules touches the OS. A reader cannot separate runtime fragments from tooling fragments.

Risk if kept: authoring content keeps accumulating in `_os`, because `_os` looks like the shared fragment directory. Runtime prompts grow for no runtime reason.

Correction: authoring rules live in `workflows/bootstrap/`. `_os` holds runtime fragments only.

### M2. The authoring path does not use the workflow engine

State: `bootstrap.md` tells the model to read `references/bootstrap/steps/<name>.md` when a step begins. The rule repeats in the pages. The interview and the form are separate pages.

Error: a reference tree is not a workflow. The engine does not load it. The model must obey prose. Prose has no cursor, no order enforcement, and no single load per step. The interview and form must be inline steps.

Cost: loading is unreliable. The model can read ahead, read a page twice, or skip a page. The same text stays available after its step ends, so a finished step can run again.

Risk if kept: the process is non-deterministic. Two runs of the same interview take different paths. A step repeats without a reason.

Correction: `workflows/bootstrap/charter.njk` and its steps. The engine owns the cursor. Interview and form are inline steps.

### M3. The writing step teaches the flight grammar, not the composition grammar

State: the bootstrap entry includes `_os/grammar.njk`. That file describes how to fly a charter: load a step, follow a guard, run a cycle.

Error: reading control grammar and writing control grammar are different jobs. The read grammar does not state the composition rules. `01-spec.md` does: nesting limits, the two condition forms, closure authority, and what an instance may omit.

Cost: invalid charters. A writer can produce a cycle inside a cycle, a condition with both `guard` and `when`, or an `until` with no closure authority. The charter reads well and cannot fly correctly.

Risk if fixed by adding the read grammar only: the writer knows how to follow control, not how to choose it. The output stays shape-blind.

Correction: `_os/grammar.njk` stays the read side, included in the bootstrap charter so the loop can read itself. The write side lives in the charter and step steps of the writing workflow.

### M4. Fragments are organized by file, not by concern

State: `pilot.njk` holds flight, weapons, glossary, and comms. `flywheel.njk` holds identity, mission, handoff, and the workflow.

Error: a bundle forces a consumer to take all of it or none of it. The bootstrap charter needs grammar only. Inline needs grammar, flight, weapons, comms, and glossary. Neither row can be expressed.

Cost: repetition. Consumers carry content they do not use. A change to comms affects every consumer of the bundle.

Risk if fixed carelessly: a consumer silently loses a fragment during the split. Inline can lose comms. The flywheel agent can lose the glossary. Nothing fails loudly.

Correction: split into `identity`, `grammar`, `flight`, `weapons`, `handoff`, `comms`, and `glossary`. Test each consumer's row.

### M5. The writing workflow has no single name or home

State: `workflows/write/` exists with an empty charter and an empty steps directory. The design names `workflows/bootstrap/`.

Error: an empty workflow is not a workflow. Two names for one concept create ambiguity in `loops` and in routing.

Cost: the writing loop cannot ship. A request for `write` or `bootstrap` can resolve differently.

Risk if both are kept: `loops` lists two entries. The alias resolves to one of them by accident.

Correction: one workflow, `bootstrap`. Remove `workflows/write/`.

### M6. The design documents describe a rejected design

State: `02-proposal.md` and `03-plan.md` say bootstrap gets grammar and pages from `_os`, and keep `pages.njk` in `_os`.

Error: the product direction is that bootstrap is a workflow and that authoring material lives with it.

Cost: a reader implements the old design again. The documents and the product disagree.

Risk if kept: future work follows the documents, and the boundary regresses.

Correction: update both documents in the same change as the code.

## Root causes

- `_os` is treated as a shared fragment bucket instead of the runtime.
- Just-in-time loading is written as prose instead of using the engine.
- "Grammar" names two artifacts: flight and composition.
- New needs are met by extending a bundle instead of splitting it by concern.
- The writing loop has no single name.

## Correct design

```text
prompts/
  _os/
    identity.njk
    grammar.njk
    flight.njk
    weapons.njk
    handoff.njk
    comms.njk
    glossary.njk
  workflows/
    bootstrap/
      charter.njk
      steps/
        charter.njk
        step.njk
        lint.njk
  skills/
    qtm/
      SKILL.md
      references/
        inline.md
        agent.md
```

| Consumer | Fragments |
| --- | --- |
| flywheel agent | identity, grammar, flight, weapons, handoff, comms, glossary |
| inline | grammar, flight, weapons, comms, glossary |
| bootstrap charter | grammar |

`identity.njk` holds all flywheel-only content: the welcome, the forbidden block, the mission, and its workflow. It is the only flywheel-only fragment.

The bootstrap charter holds:

- identity
- the forbidden block
- tone, adapted from `instruct`: a boundary, not a curriculum; no method narration; no teaching
- the rendered read grammar
- the page shape, taken from `pages.njk`
- the branch on params
- the inline interview and form steps
- the write step, which leaps `bootstrap` with params
- the writing workflow

The branch:

- No approved picture in params: run the interview and form steps inline, iterate until approval, then leap `bootstrap` with the picture, the slug, the target, and the assumptions.
- Approved picture in params: run the writing workflow.

The writing workflow:

```xml
<workflow>
  <step name="charter">write the charter page</step>
  <cycle each="every step in the approved picture">
    <step name="step">write the step page</step>
  </cycle>
  <step name="lint">render, check, and pass or send back</step>
</workflow>
```

The writing steps hold:

- `charter`: the charter page content and the write-side control rules.
- `step`: one page per step, the write-side control rules, and where control belongs.
- `lint`: render every page, check that the charter stands alone, check that no page sits outside the picture, and either pass or send the work back under a limit.

## Plan

### Phase 0: Baseline

Record the working prompt as the reference. Keep only requested prompt changes.

### Phase 1: Split the runtime fragments

Create `identity.njk`, `flight.njk`, `weapons.njk`, `handoff.njk`, `comms.njk`, and `glossary.njk` from `_os/flywheel.njk` and `_os/pilot.njk`. Keep `_os/grammar.njk`. Remove `_os/pages.njk` after its content moves. Remove `_os/flywheel.njk` and `_os/pilot.njk` after the rewire.

### Phase 2: Rewire the runtime consumers

Flywheel agent templates take identity, grammar, flight, weapons, handoff, comms, and glossary. `inline.md` takes grammar, flight, weapons, comms, and glossary.

### Phase 3: Build the bootstrap workflow

Create `workflows/bootstrap/charter.njk` with the content above. Add the inline interview and form steps. Add the write step that leaps `bootstrap` with params. Add the writing workflow and its branch. Create `steps/charter.njk`, `steps/step.njk`, and `steps/lint.njk`. Put the write-side control rules in `charter.njk` and `step.njk`.

### Phase 4: Routing and cleanup

Point `skills/qtm/SKILL.md` at the `bootstrap` workflow. Remove `references/bootstrap.md` and `references/bootstrap/`. Remove `workflows/write/`.

### Phase 5: Documents

Update `02-proposal.md` and `03-plan.md` to the new matrix and workflow.

### Phase 6: Tests

- Each consumer renders exactly its matrix row.
- `_os` contains no authoring rule and no page shape.
- The bootstrap workflow renders its charter and all three writing steps.
- The bootstrap charter renders the branch, the inline interview steps, and the write step.
- The write-side control rules render in the writing steps, and nowhere in inline or flywheel.
- The bootstrap path teaches no runtime tool, except the leap it uses to enter the writing loop.

### Phase 7: Verification

- `pnpm exec oxfmt apps/loop/src`
- `pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1`
- A temp-dir install writes the skill and the bootstrap workflow to the expected paths.
- One live run: interview, approval, leap, charter page, every step page, lint, report.

## Pitfalls in the correction

### P1. Recursion without a gate

The write step leaps `bootstrap`. If the picture param is missing, the second entry runs the interview again, and the loop never ends.

Guard: the charter branches on the presence of the approved picture. The write step passes it. Test the second entry with the param.

### P2. Picture loss across the leap

The second entry gets a fresh context. Anything left in the interview conversation is gone.

Guard: the params carry the picture, the slug, the target, and the assumptions. The charter names each param it needs. The leap passes each one.

### P3. Cycle target ambiguity

The writing workflow has a step named `step`, and the cycle iterates over the authored loop's steps.

Guard: write the `each` statement in charter language, for example `every step in the approved picture`. Never write `each="step"` alone.

### P4. Lint spin

If lint loops back with no limit, a page that never passes runs forever.

Guard: `limit` plus `overflow`. On overflow, halt and report the failing page.

### P5. Shape-blind writing

If the write-side rules are missing, the writer produces invalid control.

Guard: the write-side rules render in the charter and step steps. The lint step checks nesting, condition forms, and closure authority.

### P6. Silent fragment loss

A consumer can lose a fragment during the split, and nothing fails.

Guard: a matrix test per consumer.

### P7. Authoring creeps back into `_os`

The boundary is easy to cross again.

Guard: a test that `_os` contains no authoring rule.

### P8. The workflow does not ship

`record` walks skills only. Workflows are copied as build assets.

Guard: check the build asset entry and a temp-dir install.

### P9. Two workflows for one idea

If `write` and `bootstrap` both exist, `loops` lists both.

Guard: one directory. Remove the other.

### P10. Documents drift again

Guard: update the documents in the same change as the code.
