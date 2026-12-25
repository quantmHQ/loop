---
title: 'qtm DSL — decisions (revised)'
description: 'Decision record for the consolidated .qtm DSL: convergence across six lenses, selected directions, and omissions'
---

# qtm DSL — decisions (revised)

Selected base: [04-distributed-systems.md](03-improved/04-distributed-systems.md). Corrections from [01-compiler-design.md](03-improved/01-compiler-design.md), [02-language-design.md](03-improved/02-language-design.md), [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md), [06-dx.md](03-improved/06-dx.md).

## Convergence

| Area           | Converged position                                                                                                                                          |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source unit    | One module owns workflow control, step bodies, and launch boundary; declaration/reference joins resolve before flight.                                      |
| Names          | Step/condition/block joins are symbol references, not string conventions across files.                                                                      |
| Phases         | Compile-time selection is declared; prompt-time judgment stays as charter statements.                                                                       |
| Evaluator      | No expression evaluator. `match` is exact equality over declared params; `guard`/`until`/`each`/`carry`/`resume`/`overflow`/`halt` remain prose statements. |
| Blindness      | Default step bodies load just in time. Source may contain bodies; delivery does not inline future bodies.                                                   |
| Variants       | Variants are declared (`param` + `match`), not duplicated workflow blocks or template branches.                                                             |
| Boundary       | Workflow `kind` and params are declared.                                                                                                                    |
| External files | `cmds` and `probes` remain sibling data files with existing resolver/visibility contracts.                                                                  |

## Chosen direction

### Module

Choice: one `.qtm` file or a directory of `.qtm` files is one module with one flat namespace. The module owns its workflow source and sibling `cmds`/`probes` data.

Why: [04-distributed-systems.md](03-improved/04-distributed-systems.md) makes a workflow readable as one unit and prevents mixed-owner assembly.
Rejected: file-by-file assembly across roots ([04-distributed-systems.md](03-improved/04-distributed-systems.md) P5).

### Binder and references

Choice: quoted names bind (`step "ingest" { ... }`); bare names reference (`step ingest`).

Why: [02-language-design.md](03-improved/02-language-design.md) gives a lexical bind/use split for rename, go-to-definition, completion, and diagnostics.
Rejected: bodyless quoted references and kind-only reference forms that blur bind/use.

### Order

Choice: source position is execution order; emitted order is derived per container.

Why: [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md), [06-dx.md](03-improved/06-dx.md) remove manual `order` drift.
Rejected: source `order` attributes ([04-distributed-systems.md](03-improved/04-distributed-systems.md)).

### Params

Choice: string params with optional `values` (closed domain) and optional `default` (optional input). Missing required params and out-of-domain values are errors.

Why: exact equality is the only `match` operation ([03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md)).
Rejected: numeric/boolean/structured params; no-default-only param model.

### Conditions

Choice: one phase per condition; no mixed arms. Guarding/selecting-by-guard are prompt-time. Matching/selecting-by-match are compile-time. Selecting forms require `default`.

Why: keeps judgment and declared selection distinct ([02-language-design.md](03-improved/02-language-design.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md)); pruned matches do not enter delivery ([03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md)).
Rejected: mixed guard/match forms; selecting without `default`.

### Step payloads

Choice: one payload per step. `inline = true` seals into the charter. Default steps emit a JIT prompt and leave no charter body.

Why: preserves JIT loading without dead/drifting duplicate bodies ([01-compiler-design.md](03-improved/01-compiler-design.md), [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md)).
Rejected: charter fallback body plus `steps/*.md` copy.

### Placement and definition levers

Choice: `halt` is a placement lever. `inline`, payload, and description are definition levers.

Why: shared steps remain reusable ([02-language-design.md](03-improved/02-language-design.md), [06-dx.md](03-improved/06-dx.md)).
Rejected: halt on shared definition state.

### Imports and reuse

Choice: selective relative imports; imported symbols keep kind and name; workflows are not importable fragments.

Why: dependencies stay visible and checkable ([02-language-design.md](03-improved/02-language-design.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md), [05-maintainability.md](03-improved/05-maintainability.md)).
Rejected: star/whole-module imports; workflow imports.

### Cmds, probes, spawn

Choice: keep `cmds`/`probes` as sibling data files; validate cmds step keys against declared steps. `spawn.target` is a workflow reference; `spawn.request` is prose.

Why: preserves resolver/visibility contracts and makes the step-key join checkable ([02-language-design.md](03-improved/02-language-design.md), [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md)).
Rejected: `probe`/`cmd` DSL declarations; warn-only unresolved `spawn.target`.

## Omitted

| Omitted                                                      | Why                                           |
| ------------------------------------------------------------ | --------------------------------------------- |
| Expression evaluator, computed paths, template interpolation | No closed, checkable, previewable structure   |
| Source `order` attributes                                    | Position already carries order                |
| Numeric/boolean/structured params                            | No operation beyond exact equality            |
| Default substitution for missing required params             | Hides a boundary error                        |
| `probe`/`cmd` DSL declarations                               | Breaks existing resolver/visibility contracts |
| Discarded charter fallback body for default steps            | Dead, drifting copy                           |
| Star/whole-module imports                                    | Hidden dependency surface                     |
| Workflow import                                              | Workflow is a launch boundary                 |
| Mixed-owner module assembly                                  | Breaks single-source reading/refactoring      |

## Open questions

- `_`-prefixed engine import namespace.
- Cross-module step sharing through selective import.
- `resume` label/delta emission format.
- Compiled block delimiter tag shape.
- `spawn` rendering and target formatting.
- Probe coverage addressing by symbol path (`step.halt`, `cycle.overflow`).

## References

- [01-compiler-design.md](03-improved/01-compiler-design.md)
- [02-language-design.md](03-improved/02-language-design.md)
- [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md)
- [04-distributed-systems.md](03-improved/04-distributed-systems.md)
- [05-maintainability.md](03-improved/05-maintainability.md)
- [06-dx.md](03-improved/06-dx.md)
