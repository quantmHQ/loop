---
title: Authoring Run: adr-brief
description: Diagnoses the end-to-end authoring run and the instructions that produced a prose charter
dependency: 11-runtime-authoring-split-diagnosis.md
---

## Symptom

The run authored `adr-brief` end to end and reported success. The delivered loop was a prose charter: a numbered markdown list of steps, no `<workflow>` block, no `order` on any step, and `kind: agent` by default.

The interview settled four facts: picture, slug, target, and assumptions. It never asked the scope, the form, the routine placement, the name, the description, or the step names. The authoring path carried no parameter for any of them, so it could not honor an answer that was never asked.

Eleven step pages were written as prose sections. Lint passed.

## Traced path

- `skills/qtm/SKILL.md:8` routed "new workflow" to `references/bootstrap.md`.
- `references/bootstrap.md:65-70` — Launch settles "the four things the writing loop cannot ask for": picture, slug, target, assumptions. The list is closed.
- `references/bootstrap.md:68` — "Fix a bad name silently and tell them the final one." The name is never confirmed with the user.
- `references/bootstrap.md:69` — the target is theirs by default, project only "when they ask". The scope is a default, not a question.
- No line in `references/bootstrap.md` asks whether the loop is a routine of another workflow. `tools/loop/leap.ts:14-18` resolves routine charters, so placement is a choice the interview never surfaces.
- `workflows/bootstrap/charter.njk:12-22` — the params are `picture`, `target`, `assumptions`. There is no `form`, `scope`, `routine`, `name`, or `description`, and no step names.
- `workflows/bootstrap/charter.njk:34-44` — `<pages>`: "A loop is a charter page and one page per step"; "The charter states the trigger, the input, the steps in order, and the output".
- `workflows/bootstrap/steps/charter.njk:9` — "The steps in order, one line each, named exactly as their pages." The produced charter follows this line.
- `workflows/bootstrap/steps/charter.njk:13-21` and `steps/step.njk:14-21` — the write rules are prose bullets. They name no element, no attribute, and no `order`.
- `workflows/bootstrap/steps/step.njk:1` — the page name comes from the picture id. The interview never confirms it.
- `workflows/bootstrap/steps/charter.njk:3` — "Frontmatter: a one-line `description`". The writer invents it.
- `workflows/bootstrap/steps/step.njk:5-10` — the page body is four prose sections: what goes in, what to do, what comes out, failure. No checklist form.
- `workflows/bootstrap/steps/lint.njk:1-18` checks stand-alone, page count, and control shape. It has no check for a `<workflow>` block, no `order`, and no confirmation answer.
- `tools/loop/kind.ts:3-4` — `kind` comes from frontmatter and defaults to `agent`. No writing step writes the key.
- `~/.agents/quantm/workflows/adr-brief/charter.md` — the delivered artifact: `description` frontmatter, a `## Steps` list, and control written as prose.
- `~/.agents/quantm/workflows/adr-brief/steps/*.md` — 11 pages, all In/Do/Out/Fails prose.

## Root cause

The authoring path expresses its output as prose. The charter is "the steps in order, one line each", and a page is four prose sections. The path states no composition form, so the writer produced the form the path states.

Four defects follow from the same absence:

- No composition language. The path says "one line each", so the writer wrote one line each.
- No `order`. The write rules never name it.
- No form, no scope, no routine. The interview owns the launch facts and asked four.
- No confirmation. The name, the description, and the step names were decided by the writer, not by the user.

The output is correct for its instructions. The run had no other form to produce.

The interview owns the launch facts. The authoring consumes exactly the facts the interview passes. The run passed four of them. The rest had no owner: no question asked, no parameter carried. A missing question and a missing parameter are one defect with two sides — the interview must ask, and the authoring must consume.

## Fix direction

The naming split and the `spec` step are settled in `11-runtime-authoring-split-diagnosis.md`. This run fix consumes them and does not repeat them.

### The interview asks six

| Fact        | The question                                          |
| ----------- | ----------------------------------------------------- |
| Scope       | This project only, or every project on this machine?  |
| Kind        | Runs inline in this session, or as its own agent?     |
| Routine     | A new workflow, or a routine of an existing workflow? |
| Name        | The slug, confirmed.                                  |
| Description | One line, confirmed.                                  |
| Step names  | Each page name, confirmed.                            |

### The authoring consumes each answer

| Answer      | The authoring writes                                                       |
| ----------- | -------------------------------------------------------------------------- |
| Scope       | `.agents/quantm/workflows/<slug>/` or `~/.agents/quantm/workflows/<slug>/` |
| Kind        | `kind: inline` in frontmatter for `inline`; no `kind` key for `agent`      |
| Routine     | `workflows/<workflow>/<routine>/` instead of `workflows/<slug>/`           |
| Name        | the folder name and every `name` in the charter                            |
| Description | the frontmatter `description`                                              |
| Step names  | `steps/<name>.md` and the matching `name` attribute                        |

### The run fix adds

- Require `order` on every step, condition, and cycle. The charter's own workflow already models the form at `charter.njk:48-54`.
- Load every step in this pass. The checklist and inline forms are deferred to their own pass; the run's third finding stays open by decision.
- Extend the lint to check that each of the six answers is reflected in the artifact.
- Re-run the `adr-brief` picture as the acceptance test. The charter must come back as XML with `order`, and a routine run must land under `workflows/<workflow>/<routine>/`.

Scale: two writing steps rewritten, one interview section, six parameters, lint rules, tests including the routine fixture. No engine change.

## Outside-scope findings

- The conflation in the first fix proposal is a separate bug with its own retrospective (`11-runtime-authoring-split-diagnosis.md`).
- The nine-plan history before this run is a separate bug.
- `steps/step.njk` has no rule for a step whose work is a checklist, so the writer defaults to prose sections. The inline pass must define that form.
- `steps/lint.njk:5` requires one page per part. Inline steps have no page, so the rule blocks the next pass.
