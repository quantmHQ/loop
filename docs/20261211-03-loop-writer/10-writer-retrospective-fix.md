---
title: Writer Retrospective and Fix
description: Separates the runtime OS from the bootstrap authoring path, and records the product defects, the target design, the plan, and the pitfalls
---

# Bootstrap and Runtime OS

The prompt tree serves two products. The runtime flies loops. The authoring path writes them. `_os` is the runtime. Bootstrap is the authoring path.

## Product defects

### D1. Authoring rules in the runtime fragment set

- Location: `_os/pages.njk`, included by the authoring path.
- Runtime consumers: none.
- Fault: `_os` is the runtime. The content serves the writer.
- Failure: the runtime install carries writer training. An authoring change touches the OS. Runtime and tooling fragments are indistinguishable.
- Fix: move the content to the authoring path. Keep `_os` runtime-only.

### D2. The interview entry is a reference tree

- Location: `references/bootstrap.md` plus `references/bootstrap/steps/*.md`.
- Mechanism: the page tells the model to read the next file.
- Fault: the engine loads workflow steps. Prose does not enforce order, a cursor, or a single load.
- Failure: a step is read ahead, read twice, or skipped. A completed step runs again.
- Fix: one `bootstrap.md` page for interview, draw, and approve. The writing steps become steps of `workflows/bootstrap/`.

### D3. The writing steps use the read grammar

- Location: `_os/grammar.njk`, included by the authoring path.
- Content: how to fly a charter.
- Missing content: how to compose one, from `01-spec.md`: nesting, condition forms, closure authority, completeness.
- Failure: a charter with a cycle inside a cycle, a mixed condition form, or an `until` without authority.
- Fix: the read grammar stays for the runtime. The write grammar goes in the `charter` and `step` steps.

### D4. Fragment bundles

- Location: `_os/pilot.njk` (flight, weapons, glossary, comms), `_os/flywheel.njk` (identity, mission, handoff, workflow).
- Fault: a consumer takes the whole bundle.
- Failure: unused content in every consumer. One change has a wide effect.
- Fix: `identity`, `grammar`, `flight`, `weapons`, `handoff`, `comms`, `glossary`, with a matrix test per consumer.

### D5. Two names for the writing loop

- Location: `workflows/write/` (empty) and the design name `workflows/bootstrap/`.
- Fault: one concept, two homes.
- Failure: `loops` lists both. Routing is ambiguous.
- Fix: `workflows/bootstrap/`. Remove `workflows/write/`.

### D6. Documents describe the old design

- Location: `02-proposal.md`, `03-plan.md`.
- Content: the authoring path gets grammar and pages from `_os`.
- Failure: the next reader rebuilds the old design.
- Fix: update the documents in the same change as the code.

## Target design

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
        bootstrap.md      interview and form, inline; on approval leap bootstrap
        inline.md
        agent.md
```

| Consumer                   | Fragments                                                    |
| -------------------------- | ------------------------------------------------------------ |
| flywheel agent             | identity, grammar, flight, weapons, handoff, comms, glossary |
| inline                     | grammar, flight, weapons, comms, glossary                    |
| bootstrap workflow charter | grammar                                                      |

`identity.njk` holds the flywheel-only content: welcome, forbidden block, mission, workflow.

`references/bootstrap.md` holds the interview:

- Open with one real case: the last time they did it, start to finish.
- Ask one question at a time until every part is understood.
- A part is understood when one line each covers what goes in, what comes out, and what happens when it goes wrong or someone has to be asked.
- Draw the picture after every answer.
- Iterate until the user approves.
- Leap `bootstrap` with the picture, the slug, the target, and the assumptions.

`bootstrap.md` writes nothing.

`workflows/bootstrap/charter.njk` holds:

- identity
- the forbidden block
- tone, adapted from `instruct`: a boundary, not a curriculum; no method narration; no teaching
- the rendered read grammar
- the page shape from `pages.njk`
- the writing workflow

```xml
<workflow>
  <step name="charter">write the charter page</step>
  <cycle each="every step in the approved picture">
    <step name="step">write the step page</step>
  </cycle>
  <step name="lint">render, check, and pass or send back</step>
</workflow>
```

`steps/charter.njk` writes the charter page and carries the write-side control rules.

`steps/step.njk` writes one page per step and carries the write-side control rules and the placement of control.

`steps/lint.njk` renders every page, checks that the charter stands alone, checks that no page sits outside the picture, and passes or sends the work back under a limit.

## Plan

### Phase 1: Split the runtime fragments

Create `identity.njk`, `flight.njk`, `weapons.njk`, `handoff.njk`, `comms.njk`, and `glossary.njk` from `_os/flywheel.njk` and `_os/pilot.njk`. Keep `_os/grammar.njk`. Move `_os/pages.njk` content to the authoring path. Remove `_os/flywheel.njk` and `_os/pilot.njk` after the rewire.

### Phase 2: Rewire the runtime consumers

Flywheel agent templates take identity, grammar, flight, weapons, handoff, comms, and glossary. `inline.md` takes grammar, flight, weapons, comms, and glossary.

### Phase 3: Collapse the interview entry

Restore `references/bootstrap.md` as one page: interview, draw, approve. Remove `references/bootstrap/steps/`. Move write and prove content to the writing workflow.

### Phase 4: Build the writing workflow

Create `workflows/bootstrap/charter.njk` with the content above. Create `steps/charter.njk`, `steps/step.njk`, and `steps/lint.njk`. Put the write-side control rules in `charter.njk` and `step.njk`.

### Phase 5: Routing and cleanup

Keep `skills/qtm/SKILL.md` routed to `references/bootstrap.md` for authoring. Remove `workflows/write/`.

### Phase 6: Documents

Update `02-proposal.md` and `03-plan.md` to the new matrix and workflow.

### Phase 7: Tests

- Each consumer renders exactly its matrix row.
- `_os` contains no authoring rule and no page shape.
- The interview entry renders the interview, draw, and approve, and no writing step.
- The writing workflow renders its charter and all three steps.
- The write-side control rules render in the writing steps, and nowhere in inline or flywheel.
- The authoring path teaches no runtime tool, except the leap into the writing loop.

### Phase 8: Verification

- `pnpm exec oxfmt apps/loop/src`
- `pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1`
- A temp-dir install writes the skill and the bootstrap workflow to the expected paths.
- One live run: interview, approval, leap, charter page, every step page, lint, report.

## Pitfalls

| Risk                              | Trigger                                                                             | Guard                                                                                                                      |
| --------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Picture loss across the leap      | The writing loop starts with a fresh context                                        | The leap carries the picture, slug, target, and assumptions. The charter asks for a missing param. It never re-interviews. |
| Cycle target ambiguity            | The writing workflow has a step named `step`, and the cycle iterates authored steps | Write `each` in charter language: `every step in the approved picture`. Never `each="step"`.                               |
| Lint spin                         | Lint loops back with no limit                                                       | `limit` plus `overflow`. On overflow, halt and report the failing page.                                                    |
| Shape-blind writing               | The write-side rules are absent                                                     | Render them in the `charter` and `step` steps. Lint checks nesting, condition forms, and closure authority.                |
| Silent fragment loss              | A consumer loses a fragment in the split                                            | A matrix test per consumer.                                                                                                |
| Authoring creeps into `_os`       | The boundary is crossed again                                                       | A test that `_os` contains no authoring rule.                                                                              |
| The workflow does not ship        | `record` walks skills only, and workflows are build assets                          | Check the build asset entry and a temp-dir install.                                                                        |
| Two workflows for one idea        | `write` and `bootstrap` both exist                                                  | One directory. Remove the other.                                                                                           |
| The interview runs after approval | The writing loop sends the user back to the interview                               | The leap is one-way. Corrections happen in the writing loop.                                                               |
| Documents drift                   | Code changes without the documents                                                  | Update both in the same change.                                                                                            |
