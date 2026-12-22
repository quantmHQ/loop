---
title: Worked Example — okf/compiler in .qtm
description: The okf/compiler loop translated into the authoring format proposed by 02-language-design.
---

## What this is

The live loop at `.agents/quantm/workflows/okf/compiler/` translated into the `.qtm` authoring format. In an install these files sit at `workflows/okf/compiler/` — `charter.qtm` and `steps/<name>.qtm` — where the loader's extension precedence and the root-relative `run` addresses resolve.

The loop was chosen because it carries both binding times in one place: author-fixed call sites in the charter and the fan-out, branch-resolved call sites in `reroute`, and worker-computed routing in removed and discovery routing.

## Inventory

| File                             | Translation                                                                                     |
| -------------------------------- | ----------------------------------------------------------------------------------------------- |
| `okf/compiler/charter.qtm`       | envelope unchanged; control grammar unchanged; four commission spellings become `run`           |
| `okf/compiler/steps/compile.qtm` | envelope added; three fan-out call sites become `run`; removed and discovery routing stay prose |
| `okf/compiler/steps/reroute.qtm` | envelope added; two branch call sites become `run`                                              |
| `okf/compiler/steps/curator.qtm` | envelope added; body verbatim                                                                   |
| `okf/compiler/steps/index.qtm`   | envelope added; body verbatim                                                                   |
| `okf/compiler/steps/log.qtm`     | envelope added; body verbatim                                                                   |
| `okf/compiler/steps/report.qtm`  | envelope added; body verbatim                                                                   |

No `use` constructs appear: okf/compiler includes no fragments. Step descriptions are new content — the envelope lines the format requires for step search; the bodies are verbatim.

## The binding-time rule, as this loop applies it

A call becomes `run` when its param bindings are fixed at the call site; it stays prose when the worker must compute the binding:

- `classify`, `check`, `recheck` — loop fixed, no params: `run`.
- `route` — loop and `mode: fix` fixed by the author: `run`.
- `compile`'s fan-out — three call sites, each with a fixed `lens` or no params: `run` per site; the multiplicity ("once per leaf path") and the payload projections stay prose.
- `reroute`'s branches — two call sites, one per fixed `lens`: `run` per site; the worker picks the branch from the index lookup.
- Removed and discovery routing — the worker computes the target workflow from slug type at runtime: prose, validated at the leap door.

`run` occupies block positions in prose bodies. Inside a list it indents under its item — the parser reads element lines wherever they appear; markdown indentation is prose formatting.

A `run` compiles to the standard commission instruction; `<run loop="okf/distill" lens="domain"/>` expands to prose of the shape "Run the `okf/distill` loop with `params: { lens: 'domain' }` — leap it, fly it to completion, then carry on with this loop." The caller never writes the expansion; the compiler emits it, uniformly, for every call site.

## What the runs validate against

The compiler checks each `run` against its target's envelope at compile time:

| Run target     | Declared params                          |
| -------------- | ---------------------------------------- |
| `okf/classify` | none                                     |
| `okf/distill`  | `lens?: domain \| concept`, `mode?: fix` |
| `okf/lint`     | none                                     |
| `okf/specs`    | none                                     |

Every `run` in this example binds a declared value: `lens: domain`, `lens: concept`, `mode: fix`. A typo'd value fails the caller's compile — before any page ships.

The work item stays prose: the old spellings (`okf/distill on <folder> lens: domain`) carried loop, params, and work item in one string. `run` carries loop and params; "on that page", "with only the record folder path", and the payload projections remain author prose, because the leap schema has no work-item field — the work item travels in the commissioning session.

## Findings the example surfaced

- Distill's params are either/or. A fix commission leaps with `mode` alone; a compile leaps with `lens` alone. The envelope declares both optional — cross-param constraints are deliberately not an envelope construct. The either/or lives in the charter's variant structure: fully guarded sections, where a leap binding neither param selects no variant and fails the compile loudly. That failure replaces distill's hand-rolled "This charter requires a lens" advice. A leap binding both params compiles both variant groups; the lint flags param combinations no variant owns.
- The report's distill snippet showed `lens` as required; this example corrects it to optional. The report is amended to match.
- Exclusive variants are all-guarded sections; compositional variants (a common block plus guarded additions) keep an unguarded section and append. The two patterns cover the corpus without a priority rule.
