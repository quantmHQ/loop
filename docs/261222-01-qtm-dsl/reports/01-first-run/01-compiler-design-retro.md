---
title: 'qtm compiler design retro'
description: 'my compiler design against the hand-authored qtm control language spec — convergence on the skeleton, divergence on the edges, verdicts on each, and the design I would ship'
---

# The compiler design retro

Two designs of the same problem from the same given: mine in `01-compiler-design.md`, the hand-authored design in `../01-design.md`. Same boundaries — prompt compiler, blind flight, no evaluator, preserved output contract — same goals, same compilation model. This is the comparison.

## Convergence

The skeletons agree, independently:

| Decision          | Both designs                                                                       |
| ----------------- | ---------------------------------------------------------------------------------- |
| declaration shape | flat named blocks `kind "label" {}`, HCL-inspired                                  |
| module identity   | one `.qtm` file ≡ a directory of `.qtm` files; subdirectories are separate modules |
| condition forms   | guarding, selecting, matching — never mixed                                        |
| order             | computed from list position; authored `order` is gone                              |
| multi-mode        | multiple `workflow` blocks per module, sharing declarations                        |
| params            | enum plus default, bound per workflow, exposed in launch metadata                  |
| imports           | aliased, qualified, acyclic (theirs: file-local aliases; mine: module-level)       |
| prose             | multi-line string literals with deterministic lexing                               |
| emission order    | persona, `<forbidden>`, objective, blocks, `<workflow>`                            |

The given determined the skeleton. The design judgment lives in the edges: references, spawn, state, block wrapping, matching semantics, and what the module owns.

## Where the hand design is stronger

| Edge             | Hand design                                                                              | My design                                                    | Verdict |
| ---------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------- |
| references       | kind-qualified tokens: `flow = [step.draft, condition.preset]`                           | bare strings: `flow = ["ingest", "route"]`                   | theirs  |
| spawn            | first-class declaration with `workflow`, `agent`, `model`; a flow-list entry             | a step attribute `spawn = "target"`                          | theirs  |
| match branches   | `when "<value>" { flow or blocks }`                                                      | `on "<value>" { flow }` only                                 | theirs  |
| block wrapping   | `delimiter` attribute, default the block name, `""` unwrapped                            | implicit charter convention; identity tags on JIT prompts    | theirs  |
| param coverage   | compile-time exhaustiveness invariant                                                    | launch-time failure on unmatched value                       | theirs  |
| `kind`           | required                                                                                 | defaults to `"agent"`                                        | theirs  |
| artifact shape   | persona and objective as prose, only `<forbidden>`/`<workflow>` tagged, JIT prompts bare | `<persona>`/`<objective>` tags, `<step>`-wrapped JIT prompts | theirs  |
| graph acyclicity | import and workflow graphs                                                               | import graphs only                                           | theirs  |

### References

Their references are a lexical class of their own: `step.draft` can only be a symbol. In my design `"ingest"` is a string that means a symbol in some contexts — flow entries, include lists, spawn targets — and prose in others, such as `halt` and guards. The checker knows which is which lexically in theirs and only contextually in mine. Their per-`(kind, name)` uniqueness also lets a param and a condition share a label where my one-namespace rule forbids the collision. Mine reads better — `["ingest", "route", "audit-files"]` scans like a map — but a language whose product is checkable edges should encode the edge kind in the token. Terseness traded checkability, and checkability was the product.

### Spawn

Theirs: `spawn "lint" { workflow = workflow.lint, agent = "charter-linter", model = "sonnet" }`, referenced from flow lists. The delegation boundary is control-map structure — the map shows where a fresh agent context begins, and the target, agent, and model are declared attributes, not prose. Mine hung `spawn` off a step, conflating the instruction with the delegation. The probe-extension source carries the exact pattern their construct models: the eval loop's flight is a subagent that runs in its own context inside the current harness, whatever the target loop's `kind`. Their boundary note encodes precisely that — direct launches follow `workflow.kind`, while flow-list `spawn.*` delegates to a fresh context regardless of kind.

### Matching with blocks

Their matching branches may carry `blocks` instead of `flow`, and the compiled charter emits the selected fragment at the condition's position wrapped in its delimiter — the handoff example's `<preset>` inside `<workflow>`. That is the `'presets/' + name + '.njk'` include pattern from flaw 2, replaced directly: declared targets, param-selected, emitted at a declared position. Mine answers flaw 2 with `include` references and flaw 3 with flow-pruning matches — but my match selects only control flow, so a param-selected preset must ride a match → step → include chain, inventing a step to carry prose. Their form injects the fragment at a flow position without the indirection.

### Coverage, kind, artifact shape, acyclicity

Their coverage invariant fails the compile when a matching condition leaves a required param's option uncovered; mine fails the launch when a caller passes the uncovered value. Authored defects should fail at compile, not at first use. My `kind` default of `"agent"` mirrors the current runtime's default — a compatibility reflex in a design that explicitly abandons authoring compatibility; required is the total boundary. On artifact shape, the given marks only `<forbidden>` and `<workflow>` as tags, and the hand design's compiled output matches that and the current charter shape; I wrapped `<persona>` and `<objective>` and delimited JIT prompts with `<step name>` — decoration beyond the contract my own report declared preserved. On graphs, their flow lists may reference workflows, so they check the workflow graph for cycles; my spawn targets can recurse the same way — A's step spawns B, B's step spawns A — and I checked only imports. A delegation-graph cycle is a real authored failure mode my invariant list missed.

## Where my design is stronger

| Edge          | My design                                                             | Hand design                                  |
| ------------- | --------------------------------------------------------------------- | -------------------------------------------- |
| `cmds`        | a declaration kind — both landed entry shapes, label binds the step   | absent from the reserved kinds               |
| `probes`      | a declaration kind, lowering to leap-resolver data only               | absent                                       |
| invisibility  | probes never enter a prompt, by construction                          | no probes surface to guarantee               |
| loop identity | module path + workflow label, collapse rule, duplicate-key scan error | silent on `(name, routine)` resolution       |
| param binding | a match must bind its param in every reaching workflow                | references resolve; binding closure unstated |
| cycle levers  | optional, as the grammar marks them                                   | `carry`, `limit`, `overflow` required        |

### The module owns every authored surface

The hand design's reserved kinds end at `workflow`. A workflow folder today carries `cmds.toml`, `probes.yaml`, and `_cmds/` — the cmds and probe extensions exist as authored surfaces beside the charter, and flaw 1 is exactly the cross-file scatter. Moving the control map and step prompts into `.qtm` while leaving commands and probes in sidecar TOML and YAML fixes the flaw for two file types and leaves it standing for the other two. My design subsumes both: `cmds` keeps the landed contract — string and table shapes, the label binding the step — and `probes` keeps the name-to-request shape, both riding the compiled module bundle that serves their leap resolvers.

### Invisibility by construction

The probe extension's load-bearing rule — a flight must never see its own probes — is enforced today by an extension-list hack, the scanner ignoring `probes.yaml`. My design makes it a compiler guarantee: the `probes` declaration lowers to resolver data and nothing else, so no compiled artifact can carry a probe. The hand design has no probes surface, so the rule has no compiler story there.

### Cycle lever optionality

The grammar says an instance omits what its flow cannot hit, and marks its levers' optionality; the hand design requires `carry`, `limit`, and `overflow` on every cycle. Boundedness by construction is a real safety position, but it forces boilerplate on cycles that carry nothing and outlaws instances the grammar permits. The unified example's carry is prose — "accumulated findings across files" — which the hand design turns into a required `state` declaration with a type expression. The typing layer is defensible on its own terms: checkable defaults, hover documentation for carried data. The requiredness is the mistake. A carry-less cycle is legal in the source grammar and illegal there.

### Loop identity

Mine defines the loop key — module path plus workflow label, collapsing when equal — so `workflows/lean/` declaring `workflow "code"` yields loop `lean/code`, the keys the resolvers and leap use today, with a scan-time error on duplicate keys. My worked example demonstrates the single-file and split-directory forms compiling to the same loop. The hand design permits multiple workflows per module but never says how a `(name, routine)` leap resolves to one, so "identical modules" is asserted without the identity rule that makes it true at the boundary.

## The examples

My worked example was constrained to the grammar's unified example, and it earns the contract proof: the compiled charter's `<workflow>` block round-trips the grammar's own XML — computed orders, sealed inline bodies, verbatim guards. The hand design's examples reach further — shared blocks, spawn, two workflows, an import — but never compile the grammar's unified example, so the output-contract claim rests on a different workflow than the one the control grammar itself publishes as its proof case.

## What both designs miss

- Migration. Mine says "replaced, not translated" — a refusal, not a plan. The hand design is silent. Neither states what happens to installed Nunjucks charters the day `.qtm` lands.
- Seed and sync placement. The repo's working agreements make `apps/loop/src/prompts/workflows` the seed, `.agents/quantm/workflows` the installed tree, and loopback the sole writer of the installed tree. Neither design states where `.qtm` source lives in that discipline, what `dist` carries once compiled output is derived-only, or how loopback folds `.qtm` edits. The language lands inside a pipeline with existing opinions about who writes what, and both designs ignore it.
- The search surface. Mine carries one open-questions line on scan and the `at` form; the hand design is silent. Both leave the indexing and addressing of `.qtm` modules unspecified.

## The synthesis

The design I would ship is their language over my module: kind-qualified references with per-`(kind, name)` namespaces; `spawn` as a flow entry with declared `workflow`, `agent`, and `model`; `block` with the `delimiter` attribute; matching branches carrying `flow` or `blocks`; required `kind`; the coverage invariant; acyclicity generalized to the delegation graph. On top of that, `cmds` and `probes` as declaration kinds with probes lowering to resolver data only; the loop identity collapse rule; the param binding closure; cycle levers optional as the grammar marks them; and the artifact contract exactly as the given draws it — persona, `<forbidden>`, objective, blocks, `<workflow>`, bare JIT prompts.

## The lesson

Where I lost, I lost to explicitness — typed references over bare strings, required `kind` over a default, declared delimiters over an implicit convention, compile-time coverage over launch-time failure. Terseness is an authoring-ergonomics instinct; a compiler's product is what its checker can name, and every construct I left implicit was a construct the checker could not see. Where I won, I won by taking the module boundary seriously as a compilation unit: every authored surface the runtime serves — the map, the prompts, the commands, the probes — either enters the language or the cross-file flaw survives in the sidecars. The rule I would carry forward: judge a source language by what its checker can name, and judge a module by whether it owns every artifact the runtime serves.

References: `01-compiler-design.md` · `../01-design.md` · `docs/261210-01-control-grammer/01-spec.md` · `docs/261215-02-cmds-tools-dir/` · `docs/261214-02-loop-eval/`
