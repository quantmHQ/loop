---
title: 'two designs of the .qtm language'
description: 'The specification and the compiler design, measured against the frame — workflows easy to reason with, LSP for extension and refactoring, and a GUI-buildable surface, over a harness that serves markdown'
---

# two designs of the .qtm language

## The frame

The runtime is a harness. The DSL emits markdown. That is the whole emission contract, and it is not the product.

The product is the authoring surface, measured three ways:

- Workflows that are easy to reason with — the control map reads in one pass.
- LSP support — the symbol table carries extension, refactoring, and hover.
- A surface a GUI builds over — nodes, typed edges, control and data.

Emission correctness is table stakes; both designs clear it, and it scores nothing below. The three criteria are the score.

## The two designs

The specification, `docs/261222-01-qtm-dsl/01-design.md`: `flow` lists carry containment and order, symbols are kind-qualified, `state` anchors hold typed vocabulary, `spawn` is a typed delegation node, the charter frame is workflow attributes. Its examples range over real authoring patterns — confirm gates, lint delegation, shared frames, stateful carries.

The compiler design, `docs/261222-01-qtm-dsl/reports/run-2/01-compiler-design.md`: flat declarations wire into trees through `in` edges, a four-cell condition matrix separates compile-time matching from prompt-time guards, and a seven-stage pipeline with a construct-to-stage lowering table governs emission. Its example re-expresses the control grammar's unified example and exercises nothing beyond it.

## Reasoning

The specification's `flow` list is a syntactic spine. The control map is one attribute of one declaration, read top-down; branches nest inside their condition with the match value as the label; kind-qualified references (`step.lint_charter`) say what each node is before hover. Splitting a module across files keeps the spine — the flow list still names the sequence.

The compiler design's sequence lives in (`in`, `order`) pairs scattered across declarations. Nothing in the language requires flow-order authorship, so readability rides on layout discipline, and directory modules merge in filename order, which is not flow order. A selection's branches are top-level symbols that can sit anywhere in the module; reading one condition means chasing the condition, its `when`, and its `default`. The workflow must be resolved to be read, and resolution is the tool's job, not the reader's.

## LSP

The specification: a flat, kind-qualified symbol table with `(kind, name)` uniqueness. Extension adds a partition — a new kind cannot collide with existing names. Refactoring renames typed references, a parameter rename finds its `spawn` call sites, and `spawn.workflow` is a go-to-definition edge that crosses modules. Hover is authored: `param` and `state` carry `description` attributes whose stated destination is the hover, and references self-describe at the use site.

The compiler design: a flat bare-name table, unique across kinds. Hover, definition, and rename are specified and sound — no scopes, no shadowing. But hover content is derived from the first body line rather than authored; a new kind adds collision pressure to the single namespace; and a wrong-kind reference is caught by the parent matrix after resolution, not at the reference site. Extension and hover are weaker exactly where the frame loads them.

## GUI

The specification states the graph as a goal, and its constructs are the edges. `flow` lists are ordered control edges; `state` references — `cycle.carry`, `spawn.params`, `requires` — are data edges; every endpoint is a typed node reference; `spawn` draws a cross-module delegation edge; a selection renders as one node with two internal branches; state anchors render as ports. Two edge families, drawn straight from declarations.

The compiler design's in-graph renders control structure only. `carry` and `spawn` are prose strings, invisible to tooling — there are no data edges. Flat `when`/`default` symbols render a two-branch selection as five nodes and four edges. Multi-`in` renders a DAG where the flow semantics are a tree. A GUI over it draws boxes and arrows; a GUI over the specification draws a workflow with wires.

## The compiler design's bets, priced

| Bet                        | Buys                                                    | Costs under the frame                                                                                                                                      |
| -------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| flat `in` edges            | one-edge uniformity; orphan-free graphs by construction | the reading spine — sequence scattered across declarations                                                                                                 |
| bare-name namespace        | short references                                        | collision pressure on extension; kind misuse caught late                                                                                                   |
| authored `order` attribute | grammar fidelity at the source                          | the ordering machinery — uniqueness invariants, emit normalization; list position needs none of it                                                         |
| multi-key `match` object   | multi-param dispatch in one condition                   | no consumer in its own example; the specification dispatches one param per condition and nests for more dimensions                                         |
| multi-`in` parents         | shared declarations                                     | one order value serving two parents; DAG rendering of tree semantics; the specification shares by referencing one symbol from two lists, position per list |
| seven-stage pipeline       | emission auditability                                   | a markdown emitter's implementation, presented as the design's center                                                                                      |

## The specification's residual misses

- `state` types beyond primitives have one consumer, default validation. The anchors are the feature — hover symbols and GUI ports; `list(T)`, `map(T)`, `object({...})` are documentation wearing a checking machine. Keep the anchors and descriptions; admit the type grammar when a consumer lands.
- The requires-closure lattice — "every reaching `workflow.requires`" — earns its cost as diagnostics: the squiggle when a reference is unanchored. The emitted markdown gains nothing; the author does.
- `workflow`-in-`flow` is the GUI's collapsed-subgraph feature, and its semantics are implied and unwritten: nested charter frames, `halt` across the sub-workflow boundary, the through-workflow cycle ban. Write the semantics or cut the construct.

## The verdict

| Concern                  | Take from          | Why                                                             |
| ------------------------ | ------------------ | --------------------------------------------------------------- |
| reading model            | specification      | the flow-list spine; one pass, no resolution                    |
| symbol model             | specification      | kind-qualified, authored hover, extension as a new partition    |
| graph model              | specification      | control and data edges, typed endpoints, ports                  |
| match and exhaustiveness | specification      | single-param dispatch, branch coverage checked                  |
| branch locality          | specification      | nested, value-labeled branches                                  |
| module identity          | either — identical | file ≡ directory, one namespace                                 |
| live diagnostics         | both               | exhaustiveness as the squiggle; structural checks per keystroke |
| emitter                  | compiler design    | the pipeline as the implementation chapter, after the language  |

The specification is the DSL; the compiler design is an emitter with a language attached. The merged design takes the specification's surface and keeps the compiler design's module rules, its cheap structural diagnostics, and its pipeline — demoted to the emitter's implementation chapter. The evidence agrees with the score: the specification's examples exercise the surface against real authoring patterns, while the compiler design's example proves the grammar maps and stops there.

## What the comparison shows

Mechanics goals under-specify a DSL. "Compile declarations into artifacts" says nothing about the reading model, the hover, or the graph — and those are the product. The design that adds affordance goals beats the design that executes the mechanics in order.

The valid-consumer test — every construct terminates in an external consumer or is deleted — was written for deterministic code. Run against a DSL, it deletes affordances: an authored hover description and a GUI data edge have no failing test, only users. The specification's typed references, state anchors, and declared spawn targets are the constructs that test rejects, and they are the frame's deliverables.

Emission is serialization. The markdown is the easy part of this system; the language is the hard part. A design whose center is the emission pipeline has inverted the product.
