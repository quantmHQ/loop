---
title: 'qtm DSL — decisions'
description: 'Decision record for the consolidated .qtm design: convergence across six lenses, selected directions, and omissions'
---

# qtm DSL — decisions

This record explains the consolidated `.qtm` design selected from the six 03-improved reports. The selected base is [04-distributed-systems.md](03-improved/04-distributed-systems.md); corrections are taken from [01-compiler-design.md](03-improved/01-compiler-design.md), [02-language-design.md](03-improved/02-language-design.md), [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md), and [06-dx.md](03-improved/06-dx.md).

## Convergence

All six lenses converged on these points.

| Area           | Converged position                                                                                                                                          |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source unit    | One module owns workflow control, step bodies, and launch boundary; declaration/reference joins resolve before flight.                                      |
| Names          | Step/condition/block joins are symbol references, not string conventions across files.                                                                      |
| Phases         | Compile-time constructs resolve before delivery; prompt-time constructs remain charter statements read by the flight/control plane.                         |
| Evaluator      | No expression evaluator. `match` is exact equality over declared params; `guard`/`until`/`each`/`carry`/`resume`/`overflow`/`halt` remain prose statements. |
| Blindness      | Future step bodies stay just-in-time. Source locality does not inline future bodies into the charter.                                                       |
| Variants       | Modes/variants are declared (`param` + `match`/workflow selection), not duplicated `<workflow>` blocks or template branches.                                |
| Boundary       | Workflow `kind` and params are declared and validated at compile time.                                                                                      |
| External files | `cmds` and `probes` remain sibling data files with existing runtime/eval contracts; `.qtm` does not replace their resolvers.                                |

## Chosen direction

### Module ownership and compile contract

Choice: atomic module ownership, pure compile over `(module, params)`, variant identity `(module hash, params)`, closed emission surface (charter, JIT step prompts, launch metadata).

Why: [04-distributed-systems.md](03-improved/04-distributed-systems.md) is the only report that closes the system boundary. It makes mixed-root resolution unrepresentable, gives the compiler a deterministic contract, and makes compiled output auditable as a fixed surface.
Rejected: file-by-file root precedence and implicit per-file resolution ([04-distributed-systems.md](03-improved/04-distributed-systems.md) problem P5), because a module can otherwise assemble from different owners.

### Binder and reference syntax

Choice: quoted names bind (`step "ingest" { ... }`); bare names reference (`step ingest`).

Why: [02-language-design.md](03-improved/02-language-design.md) gives a lexical bind/use distinction that the symbol table, rename, completion, and diagnostics can use without heuristics.
Rejected: bodyless quoted declarations as references ([04-distributed-systems.md](03-improved/04-distributed-systems.md)) and kind-qualified reference lists without a lexical bind/use split ([05-maintainability.md](03-improved/05-maintainability.md)), because they keep the reference form visually close to declaration form.

### Order

Choice: source position is execution order; the compiler assigns dense per-container order numbers at emission.

Why: [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md), and [06-dx.md](03-improved/06-dx.md) remove the manual `order` drift class named by the control grammar.
Rejected: source-authored `order` attributes ([04-distributed-systems.md](03-improved/04-distributed-systems.md)), because position and attribute can disagree.

### Params

Choice: params are strings with optional `values` (closed domain) and optional `default` (optional param). Missing required params and out-of-domain values are compile-time errors.

Why: exact equality is the only param operation needed by `match` ([03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md)). Defaults preserve optional caller inputs without inventing runtime coercion.
Rejected: numeric/boolean/int param types ([01-compiler-design.md](03-improved/01-compiler-design.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md), [06-dx.md](03-improved/06-dx.md)), because no current consumer needs them. Rejected: no-default-only params ([03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md)), because optional inputs become impossible.

### Conditions

Choice: one condition phase per construct; no mixed arms. Guarding and selecting-by-guard are prompt-time. Matching and selecting-by-match are compile-time. Selecting forms require `default`.

Why: this keeps the two evaluation regimes explicit ([02-language-design.md](03-improved/02-language-design.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md)) while covering real multi-way routing. Compile-time match prunes before delivery ([03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md)).
Rejected: a single form that mixes `guard` and `match`, because phase becomes ambiguous. Rejected: selecting without `default`, because silent fallthrough is a known control-grammar failure mode.

### Step payloads and delivery

Choice: one payload per step. `inline = true` seals the payload into the charter. Default steps emit a JIT prompt file and leave no charter body.

Why: [01-compiler-design.md](03-improved/01-compiler-design.md) preserves blindness by artifact separation; [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md) prices default charter bodies as dead prose; [05-maintainability.md](03-improved/05-maintainability.md) removes charter-body/step-file drift.
Rejected: dual bodies (charter fallback plus `steps/*.md`), because the runtime discards the charter body and the copy drifts.

### Placement and definition levers

Choice: `halt` is a placement lever. `inline`, payload, and description are definition levers.

Why: [02-language-design.md](03-improved/02-language-design.md) and [06-dx.md](03-improved/06-dx.md) keep shared definitions reusable without carrying surprising termination behavior into every placement.
Rejected: halt as shared definition state.

### Imports and reuse

Choice: selective relative imports; imported symbols keep kind and name; workflows are not importable fragments.

Why: [02-language-design.md](03-improved/02-language-design.md) and [04-distributed-systems.md](03-improved/04-distributed-systems.md) make dependencies explicit and checkable. [05-maintainability.md](03-improved/05-maintainability.md) keeps relative paths compatible with installed-tree copy.
Rejected: star imports and whole-table splicing, because dependency surface becomes implicit. Rejected: workflow imports, because a workflow is a launch boundary.

### Cmds, probes, and spawn

Choice: keep `cmds` and `probes` as sibling data files. Validate that cmds step keys name declared steps. Keep `spawn.target` as a compile-time workflow reference and `spawn.request` as prompt-time prose.

Why: [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md) and [04-distributed-systems.md](03-improved/04-distributed-systems.md) preserve probe flight invisibility and cmds resolver behavior. The reported cmds key mismatch becomes a compile error, not a review-time rebound.
Rejected: `probe`/`cmd` DSL declarations ([05-maintainability.md](03-improved/05-maintainability.md), [06-dx.md](03-improved/06-dx.md)), because they widen the language into resolver-owned data and risk probe leakage into compiled prompt surfaces. Rejected: warn-only unresolved `spawn.target` ([01-compiler-design.md](03-improved/01-compiler-design.md), [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md)), because target is a declared control edge.

## Omitted

| Omitted                                                            | Why                                                                                        |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Expression evaluator, boolean/arithmetic operators, computed paths | No closed world; values become uncheckable and unpriceable.                                |
| Template interpolation/slots in prose                              | Makes charter cost and meaning depend on render-time substitution.                         |
| Source `order` attributes                                          | Duplicates position and reintroduces ordering drift.                                       |
| Numeric/boolean/structured params                                  | No operation beyond exact equality; adds type surface without a consumer.                  |
| Default/fallback param substitution for missing required params    | Moves boundary failure into flight.                                                        |
| `probe` and `cmd` declarations in `.qtm`                           | Couples prompt language to resolver-owned data and weakens flight-invisibility boundaries. |
| Discarded charter fallback body for default steps                  | Dead prose; drifts from JIT prompt.                                                        |
| Star imports / whole-module symbol merge                           | Hides dependencies and complicates collision diagnosis.                                    |
| Workflow import                                                    | Workflows are launch boundaries, not reusable fragments.                                   |
| Mixed-root module assembly                                         | Breaks module atomicity and provenance.                                                    |

## Open questions

- The `_`-prefixed engine import namespace is proposed, not validated.
- Cross-module step sharing through selective import is designed, not exercised.
- `resume` label/delta emission format is a renderer choice.
- Compiled block delimiter tag shape must be confirmed against the charter reader.
- `spawn` rendering and target formatting remain interpreter-owned.
- Probe coverage addressing by symbol path (`step.halt`, `cycle.overflow`) is proposed by [05-maintainability.md](03-improved/05-maintainability.md); the symbol-table lint contract is not settled.

## References

- [01-compiler-design.md](03-improved/01-compiler-design.md)
- [02-language-design.md](03-improved/02-language-design.md)
- [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md)
- [04-distributed-systems.md](03-improved/04-distributed-systems.md)
- [05-maintainability.md](03-improved/05-maintainability.md)
- [06-dx.md](03-improved/06-dx.md)
- Control grammar baseline: [docs/261210-01-control-grammer/01-spec.md](../../261210-01-control-grammer/01-spec.md)
- Cmds extension baseline: [docs/261215-02-cmds-tools-dir/03-cmds-tables-design.md](../../261215-02-cmds-tools-dir/03-cmds-tables-design.md)
- Eval/probes baseline: [docs/261214-02-loop-eval/03-design-run-3.md](../../261214-02-loop-eval/03-design-run-3.md)
