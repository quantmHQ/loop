---
title: 'retro — two qtm module designs against one frame'
description: '01-design.md and 04-distributed-systems.md judged by the criteria that matter for a DSL that emits markdown for a harness: workflows easy to reason with, LSP support for extending, refactoring, and hovering on symbols, and GUI buildability'
---

# Two designs, one frame

The runtime is a harness. The DSL emits markdown — a charter, pages the harness serves just in time, launch metadata it reads — and nothing else runs. The product is the authoring surface, and three criteria judge it:

| Criterion | The ask                                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Reasoning | one readable module: map, prompts, mode forks, and boundary in one place; order that reads without cross-checking                                                        |
| LSP       | the symbol table is the product: hover shows the symbol's payload, go-to-definition crosses files and modules, rename rewrites references, diagnostics grade by locality |
| GUI       | declarations decompose into node kinds, edge lists, and property panels a canvas can render and write back                                                               |

Two designs answer it. `01-design.md`, the hand-authored specification: dotted symbol references, generated order, `state` anchors, `spawn` nodes, and an invariant table of twenty-two error-severity rules. `04-distributed-systems.md`, written from a distributed-systems lens: flat declarations, positional references, invariants framed as failure prevention, and a worked example that compiles the grammar's unified example back into its own charter markdown.

The weight differs. The hand design names LSP and GUI in its goals and builds surface for both, then buries both under a validation engine. My design builds the symbol substrate — the flat table, the node-and-edge model — but aims it elsewhere: "GUI" appears nowhere in the report, "LSP" once, while invariants and boundary preservation carry the prose.

## The converged core

| Decision                           | Both designs                                                                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Flat `(kind, name)` symbol table   | one namespace per module, uniqueness enforced                                                                    |
| Single file ≡ directory of files   | `x.qtm` and `x/` are the same module; both present is an ambiguity error                                         |
| Three condition forms              | guarding and selecting stay prompt-time; a matching form resolves by exact param comparison                      |
| No evaluator                       | `match` accepts declared params and literal keys; guards emit verbatim as charter language                       |
| Step delivery                      | `inline = false` withholds the instruction from the charter and emits a separate page; `inline = true` embeds it |
| Multi-workflow modules             | routines become sibling `workflow` declarations sharing the symbol table                                         |
| Typed launch boundary              | `kind`, `description`, params; the launch schema derives from the declaration                                    |
| Cmds and probes outside the module | `cmds.toml`, `probes.yaml`, `_cmds/`, `_probes/` keep their own resolvers                                        |
| No slot injection                  | prompt strings are static; variation is whole-declaration selection                                              |

These serve all three criteria at once, and the sources determined them — no lens choice was involved.

Two harness-facing details land at secondary rank. Sidecar files stay outside the module, keeping the resolvers the harness already runs; my design adds the reason probes must stay out — `scan()` indexes `.qtm`, so probes inside a module would become searchable and leapable, breaking flight-invisibility — and the module-root resolution, `project ?? machine`, first root wins, no merge. Correct accommodations; neither is the design's center.

## Reasoning

Both succeed at the core ask: map, prompts, mode forks, and boundary live in one module, with named conditions instead of anonymous template branches. This is the least-diverged criterion.

The hand design reads better on two counts:

- Generated order. The `flow` list reads top-down. My `order` attributes are numbers the reader cross-checks against position — a reading tax as much as an editing tax, and the renumbering burden survives into the new format.
- Match shape. Single-param, option-labeled branches (`when "changelog"`) read as a case table. My multi-key conjunction tables read as predicates.

My design reads better on one: the skeleton as shared blocks. The hand design's `create_loop` and `refine_loop` duplicate four `forbidden` strings verbatim — a reader cannot tell whether that is one rule or two. Skeleton attributes keep each workflow self-contained, a fair trade for single-workflow modules, but they share nothing; blocks are the only skeleton a rename can carry.

## LSP

Both make rename safe by construction — references are name-bound against one flat table. The difference is what tools pay to classify occurrences.

The hand design made the decisive choice: references are dotted, kind-qualified symbol expressions — `step.draft`, `mod.os.block.interpreter` inside list literals. Role is syntactic, so hover, rename, and find-references resolve without parse-position tracking. Extension is the same story: a new kind is a new token plus table entries, existing tools dispatch on the kind token, and an unknown kind is skippable rather than ambiguous.

My positional syntax is the anti-LSP choice. `step "x" { ... }` is a declaration at module level and a reference inside a map body, so every tool classifies each occurrence by context before it can hover, rename, or rewrite it — and the two policing error rules in my design exist only because the syntax invites the confusion.

Neither design delivers the hover contract. The hand design specifies hover content for `param` and `state` descriptions — two lines. The construct whose payload is the documentation is the step: hovering a step reference should show that step's prompt. That is the feature that makes this DSL worth an editor, and neither design states it. Rename across `mod` boundaries and find-references for blocks consumed inside steps are likewise unspecified.

Severity, judged as editor diagnostics: the hand design grades local, lexical checks — unresolved references, duplicate symbols, form mixing, param sanity — as errors, which is right, and grades graph-global closure — requires propagation, cycle reachability, option coverage — as errors too, where an editor wants warnings. My design grades by failure prevented rather than locality and lands in the same place: guarantees where squiggles belong.

## GUI

Both designs give a canvas the same substrate: a module is a symbol sidebar, its workflows are canvases, and the flat table is the palette's backing store. The hand design's surface is the canvas protocol:

- Declaration kinds are the palette — step, cycle, condition, spawn, workflow — each with typed attributes that map to properties-panel fields.
- `flow` lists are edge lists. Order is list position, drag-to-reorder is a splice, and the round-trip is stable by construction.
- `spawn` is a node whose `workflow` reference is an edge to another canvas; loop keys are navigation; a param with `options` renders as a dropdown driving a branch-per-option editor.

My design holds the model and loses it in the surface. The report states the node-and-edge split — declarations are nodes, references are edges — but order-bearing reference blocks make a drag a renumbering edit across siblings instead of a splice, and spawn as a step lever is invisible to a palette. The conceptual layer is right; the syntax gives it back.

The skeleton illustrates the sharpest surface difference. A canvas renders the conventional three — persona, forbidden, objective — as fields on the workflow node either way; the difference is what the field binds to. Their attribute binds a string; a block reference binds a symbol. Same panel, different refactoring.

`state`, judged by the frame: an extra symbol kind serves the sidebar and hover, and the requires idea — everything a node uses is visible at the workflow — is what a properties panel wants to warn about. The type-expression language (`list(T)`, `map(T)`, `set(T)`, `object({...})`) serves nothing in the frame; it is a type system inside a markdown emitter.

## Emission

The frame makes the pipeline a template fill: resolve symbols, pick match branches, wrap blocks, write files. Both designs wrap that fill in a compilation model with guarantees and freshness questions it does not need.

The one non-negotiable is fidelity to the fixed end: the harness's markdown. The hand design's `delimiter` attribute — defaulting to the block name, `""` for raw prose — reproduces the charter shapes the harness already reads. My uniform `<block name="...">` wrapper would change them. On the one criterion the emitter cannot negotiate, my convention is the defect.

My worked example is the contract demonstrated: `review.qtm` in, the grammar's unified-example charter and step pages out — the markdown the harness already consumes, unchanged. It is the strongest emission evidence in either document, and it is the one artifact of mine the frame ranks at full weight.

Spawn is the hole in both. Mine defers rendering to the interpreter; the hand design commits to delegation markers naming the target, agent, model, and params, but not their shape. In a DSL whose whole output is markdown, emission is the contract, and neither design defines the most interesting thing it emits.

## What both over-build

- Validation theology. The hand design's closure families are compilation guarantees; mine are contracts — "availability is guaranteed at compile," "never a silent empty compile." Same coin: as warnings, both families become exactly the diagnostics an editor should show.
- Compilation-model theology. Acyclicity justified as "guarantee compilation terminates" states the wrong reason; for an authoring format, cycle rejection's honest reason is reasoning and tool simplicity. Scheduling and artifact freshness dissolve — emission happens on save or on serve, both cheap.
- The GUI write-back. Stable serialization — comments and formatting surviving a canvas round-trip — is what makes the tool real, and neither design addresses it.

## What a build takes

From the hand design: dotted kind-qualified references; generated order from list position; node-kind `spawn` with attribute panels; step instruction composition from blocks; single-param, option-labeled match conditions; the delimiter override; loop keys; subdirectories as modules.

From mine: the skeleton as block symbols — the one place my surface beats theirs, evidenced by their own duplicated forbidden lists; param typing for panels and the launch schema; the worked example as the emission contract — `.qtm` in, the harness's existing markdown out, nothing else.

Graded as diagnostics: local and lexical — unresolved references, duplicate symbols, form mixing, param sanity — error; graph-global — cycle nesting through shared conditions, option coverage, requires propagation, unreachable-after-halt — warning.

Dropped: the `state` type language, keeping anchors as a symbol kind only if vocabulary drift is ever observed; the guarantee and contract vocabulary; acyclicity as termination.

## Open

- The hover contract: a step reference hovers to its prompt, a block to its prose, a param to its options. Neither design states it.
- GUI write-back stability: formatting and comments surviving a canvas round-trip. Dotted references and list order make it plausible; nobody specified it.
- Spawn's emitted markdown shape — the one emission neither design defines.
- Prose mentions of step names survive rename. Both expose this; neither lints it.
- Workflow-in-flow nesting: canvas composition says yes; the grammar's own answer — one arc per document, joined by handoff payloads — says no.
