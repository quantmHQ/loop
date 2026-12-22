---
title: Worked Example — okf/compiler in .qtm
description: The okf/compiler workflow translated whole into the authoring format proposed in 01-compiler-design.md.
---

# Worked Example: okf/compiler in .qtm

`compiler.qtm` is `.agents/quantm/workflows/okf/compiler/` translated whole into the authoring format the report proposes: one charter plus six step pages — seven files holding one task — become one file. The container changes; the words do not. To verify the translation, read the seven source files, then this one; every sentence survives.

## The mapping

| Current file                                                                     | In `compiler.qtm`                                            |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `charter.njk` frontmatter `description`                                          | `description` meta                                           |
| `charter.njk` opening prose                                                      | `identity` block                                             |
| `charter.njk` `<forbidden>`                                                      | `forbidden` block                                            |
| `charter.njk` `<mission>`                                                        | `mission` block                                              |
| `charter.njk` inline steps: `classify`, `route`, `check`, `recheck`, `aggregate` | `step` blocks carrying `inline`                              |
| `charter.njk` settle `cycle` and its two conditions                              | `cycle settle` with one guarding and one selecting condition |
| `steps/compile.njk` through `steps/report.njk`                                   | `step` blocks, default delivery                              |

`inline` is a delivery declaration, not an authoring one. Every body lives in the source; an `inline` step ships its body inside the emitted charter, a default step ships its body as an emitted page. The authoring unit is the workflow; the delivery unit stays the page.

## Placement and addressing

In the live tree the source sits at `.agents/quantm/workflows/okf/compiler.qtm` — the sibling position `seek()` in `leap.ts` lists as its second candidate, after the folder charter. A `{ name: 'okf', routine: 'compiler' }` leap tries `workflows/okf/compiler/charter` first, so delivery always serves the emitted charter and never renders the source.

Steps keep their addresses: `{ name: 'okf', routine: 'compiler', step: 'compile' }` resolves to the emitted `steps/compile.md` exactly as it resolves to `steps/compile.njk` today.

The `.qtm` source carries no frontmatter, so `loops` never indexes it — the emitted charter carries the `description` and indexes as the charter does today. The source is invisible to search; the compiled pages are the searchable surface.

## Emission

The page emitter writes `okf/compiler/charter.md` and one `okf/compiler/steps/<name>.md` per default step, `{{ okf }}` slots intact. The emitted set matches the current seven files in content and shape; attribute layout normalizes — the corpus formats the settle cycle's levers across five lines, the emitter writes one — and the emitter writes today's XML vocabulary (`inline="true"`, quoted guards) back into the charter.

The extension normalizes to `.md`: the renderer already passes every extension through one nunjucks environment, and the emitted pages are prose with slots. The `.njk` pages retire at cutover, so no `.md`/`.njk` pair coexists and extension priority never arbitrates.

## What the translation exercises

| Construct                                                    | Site in `compiler.qtm`                                            |
| ------------------------------------------------------------ | ----------------------------------------------------------------- |
| `description` meta                                           | the opening line                                                  |
| named prose blocks: `identity`, `forbidden`, `mission`       | the charter sections                                              |
| default (page-delivered) steps                               | `compile`, `reroute`, `index`, `curator`, `log`, `report`         |
| `inline` (charter-delivered) steps                           | `classify`, `route`, `check`, `recheck`, `aggregate`              |
| `cycle` with `until`, `carry`, `resume`, `limit`, `overflow` | `settle`                                                          |
| guarding condition                                           | `condition "any page has standing findings from the prior round"` |
| selecting condition with `when` and `default`                | the first-round `check` / `recheck` pair                          |
| fact slots                                                   | `{{ okf }}` in `compile`, `reroute`, `index`, `curator`, `log`    |

## What it does not exercise

| Construct               | Where it appears instead                                                          |
| ----------------------- | --------------------------------------------------------------------------------- |
| `param` and `variant`   | `okf/distill` steps (`lens`); the `one-test` and `presets` snippets in the report |
| `cmds`, `probes`, hooks | `lean/code` and `okf/lint`; the `one-test` and `net-state` snippets in the report |
| `use` fragments         | `lean/handoff`'s loader; the `handoff` step in the report's bugfix snippet        |
| `refines` inheritance   | the bench `_base` surface; the report's composition section                       |
| workflow-level variants | `core/workflow` (`kind: create                                                    | refine`); the report's last snippet |

The `lens` mentions inside `compile` and `reroute` are runtime commissioning of other workflows — `okf/distill`'s own param, passed as prose — not this workflow's params, so no `param` is declared for them.

## Grammar the example concretizes

The report's grammar sketch is deliberately thin; the translation fills four gaps.

| Gap                             | Resolution in the example                                                                                                                 |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| attributes on conditions        | both condition forms carry `order` as an attribute line inside the block, as steps do                                                     |
| prose blocks beyond `forbidden` | `identity` and `mission` are first-class named blocks                                                                                     |
| braces in bodies                | `compile` and `reroute` carry JSON braces in prose; bodies parse as opaque text — slots aside, braces in prose never open or close blocks |
| fenced templates in bodies      | `curator`, `index`, `log`, `report` carry fenced markdown; fence content passes through verbatim                                          |
