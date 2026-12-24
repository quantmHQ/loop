---
title: 'qtm DSL — retro: the priced design against the hand design'
description: 'The two designs compared under the token-economics lens: where they converged, the one structural fork (what a module is in the loop-address space), the concessions each owes, and the synthesis.'
---

# Retro: the priced design against the hand design

## Position

Two designs of the same problem, same given compilation model, same non-goals: mine (`03-prompt-engineering-token-economics.md`, priced as a budget) and the hand-authored `01-design.md`. This retro compares them under one lens — where tokens land, when they are paid, which failure point catches the violation — and prices both.

## Where both designs landed

Every load-bearing decision converged, reached independently:

| Decision          | Both designs                                                                                                |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| `order` deleted   | generated from list position; renumbering failures deleted with the attribute                               |
| Delivery default  | JIT step prompts; `inline = true` opt-in, sealing tiny bodies into the charter                              |
| Map visibility    | map visible whole, future bodies withheld — the blindness contract untouched                                |
| Lever vocabulary  | the grammar's names kept verbatim: `guard`, `each`, `until`, `carry`, `resume`, `limit`, `overflow`, `halt` |
| Condition forms   | guarding / selecting / matching, never mixed; selecting requires `default`                                  |
| Variant selection | compile-time `match` on declared params, exact literals, branches pruned before delivery                    |
| Cycle law         | no cycle reachable from a cycle, transitively through conditions                                            |
| Module shape      | one flat namespace per directory; file splitting is free and output-identical                               |
| No empty steps    | every step carries its instruction — the old missing-page failure moves to compile                          |

The grammar determined the levers; the compilation model determined the outputs. Two processes reached the same shape — the constraints are doing the design. The interesting comparison is everything else.

## The structural fork: what a module is

The one decision that drives integration cost everywhere else.

- Mine: a module is a routine. `workflows/lean/code/` → `lean.code`, one `workflow` per module. Preserves the two-segment loop address, the per-routine data-file placement (`workflows/{name}/{routine}/cmds.toml`, `probes.yaml`, `_cmds/`), and the `loops`/`leap` identity contract unchanged.
- Theirs: a module is a namespace that may hold several workflows — their writer module declares `lint`, `create_loop`, `refine_loop` sharing state, blocks, and a spawn. Buys shared-declaration authoring: sibling loops declare their own flows over shared parts.
- Flaw 3 is fixed by both mechanisms in both designs: `match` for mode-variants of one map, sharing for genuinely different sibling flows. The difference is placement — theirs intra-module, mine inter-module via `import`.

Priced: their buy is authoring locality for sibling loops (no import boilerplate). Their cost is an address contract left unwritten — how `loops` search surfaces three charters in one module, and where per-routine data files land when the routine folder no longer exists. The resolvers seek `workflows/{name}/{routine}/` paths today. Their mapping is finishable — module → `name`, workflow → `routine` fits the existing two-segment surface — but it must also re-derive data-file placement, and the spec does not do it. Mine is the safe subset with zero placement changes. One design apart an address contract.

## Where the hand design is better

Conceded, priced:

| Point                     | Their design                                                                                         | Price                                                                                                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `when` label factoring    | the condition declares `match = param.lens` once; arms are `when "changelog"` values                 | same delivery, cleaner source — my per-arm `match = { lens = "..." }` objects repeat the key every arm                                                |
| Charter frame attributes  | `persona`, `forbidden` (list), `objective` as dedicated workflow attributes                          | maps 1:1 onto the given compiled-output parts; `forbidden` as a list buys per-rule diff and lint — my freeform block loses that                       |
| `step.blocks` composition | steps compose from shared block lists; `validate_create` / `validate_refine` share the confirm gates | real dedup of shared step fragments; I deferred it as YAGNI — no source I was allowed to read showed the need, but the capability earns its line item |
| Workflow-graph acyclicity | spawn edges form a workflow graph; the invariant checks cycles                                       | a check my invariants missed — my E3 stops at import cycles                                                                                           |
| Options exhaustiveness    | required params with `options` must be covered or defaulted — a compile error                        | free to check, caught earlier than my W2 warning                                                                                                      |
| Import aliasing           | `import "../_os" as os`, references `os.block.interpreter`                                           | collision-proof and provenance-explicit; my unqualified merge makes import collisions author-facing errors                                            |
| `delimiter` attribute     | blocks name their emitted tag; two symbols can emit the same `<preset>` tag; `""` emits unwrapped    | authors control delivered tag bytes; I left tag naming to compiler convention                                                                         |
| Concreteness              | a full compiled charter example validates the emission contract end to end                           | my design deferred rendering to compiler scope; my skeletons live in the example folder, not the design                                               |

## Where the priced design holds

Defended, priced:

| Point                    | Their design's cost                                                                   | Price                                                                                                                                                                                                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cycle lever requirements | `carry`, `limit`, `overflow` required on every cycle                                  | contradicts the grammar's own rule — "an instance omits what its flow cannot hit" — and rejects the landed eval loop's probes cycle (`each` + `carry` only, closed by exhaustion, the grammar's each-exhaustion closure). Required bounds force fake limits on cycles that close by exhaustion |
| `spawn.model`            | `model = "sonnet"` pinned in source                                                   | the probe design rules model pins are invocation-level run configuration, never authored data — eval comparability keys exist to keep the model out of artifacts; source-level pins silently invalidate the cross-model refusals                                                               |
| Map vocabulary           | matching conditions emit `<preset>` prose at flow positions inside the workflow block | the delivered map gains an element outside the grammar's step/cycle/condition set; the eval's frontier traversal and branch inventory walk the three constructs — foreign elements are parse surprises for every landed consumer. Prose belongs in charter regions                             |
| Typed `state`            | HCL type expressions, typed defaults, `carry` as a state reference                    | the grammar's carry is charter language and "there is no evaluator"; a type system is a mini-evaluator at the non-goal's fence, and no source failure mode names carry-shape drift. The LSP buy is real; the construct is unsourced                                                            |
| Data-file boundary       | the spec is silent on `cmds.toml`, `probes.yaml`, `_cmds/`, and flight-invisibility   | landed surfaces with landed contracts. Mine keeps them as data files, cross-checks their step keys against module symbols, and restates the extension-based invisibility rule — a `probe` declaration would be scanned, indexed, and `at`-leapable                                             |
| The pricing model        | levers justified by failure modes, never priced                                       | no delivery destinations, no payment schedules, no inline/JIT arithmetic, no failure-cost ladder. Their handoff example's choices price correctly by accident; mine makes each lever a computable budget decision                                                                              |

Minor, conceded alongside: my cycle bodies never required a non-empty flow — an empty cycle is legal in my grammar and pointless; theirs requires `flow`. And their `param.required` defaults to false with `default` values — convenient; mine defaults to required and fails louder on absence. Both defensible, unresolved.

## What both designs left open

- The sync story. The repo's working agreements are load-bearing: workflows are authored in installed homes, `loopback` is the sole writer of the seed, the manifest stamps the up-edge. A `.qtm` seed changes what sync, loopback, and the manifest hash. Neither design touches it.
- Migration. Backward compatibility is a non-goal, but the corpus exists. Neither designs the mechanical `charter.md` + `steps/*.md` → `.qtm` translation. My worked example demonstrates the shape for one workflow — a down payment, not a design.
- The compiled map's exact format. Mine recommends the grammar's existing shape and flags it adjacent to scope; theirs specifies emission including the in-map prose extension. The difference is priced above; the decision belongs to the compiler.

## The synthesis

Take the hand design's language surface — `when` label factoring, charter-frame attributes, `step.blocks` composition, the `delimiter` attribute, import aliasing — over this design's contracts: one workflow per module, or their multi-workflow modules with the address contract finished (module → `name`, workflow → `routine`, data-file placement rules the resolvers can seek); cycle lever optionality per the grammar; `spawn` without model pinning; a closed map vocabulary; the data-file boundary with cross-checks; and the pricing model as the framework every lever must survive.

The structural fork — what a module is in the loop-address space — decides the integration cost of everything else, and it is the one fork the hand design left implicit. The remaining differences are source-fidelity calls, priced above, where the grammar and the probe design's own rules settle most of them in the priced design's favor.
