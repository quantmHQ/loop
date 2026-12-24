---
title: 'retro — two .qtm designs against the harness frame'
description: 'The run 2 designs — 03-prompt-engineering-token-economics.md and 01-design.md — analyzed against the frame: the runtime is a harness, the DSL emits markdown, and the language is judged on reasoning, LSP, and GUI'
---

# Two .qtm designs against the harness frame

The runtime is a harness: the MCP server serves pages, the interpreter schedules, and the LLM is the state machine. The DSL emits markdown; its compiler is a renderer whose only resolution work is symbol reference to declaration. The language is judged on what it does for the author: workflows that are easy to reason with, LSP support for extending and refactoring, and a structure a GUI can be built from.

Two designs answered. Design A is `03-prompt-engineering-token-economics.md` — nested flow, six kinds, a delivery-token budget as its organizing principle. Design B is `01-design.md` — flat declarations, ten kinds, `flow` lists of dotted references. This document analyzes both against the frame.

## The frame as boundaries

Boundary: the emission contract — charter prompt, JIT step prompts, launch metadata — is fixed by the brief. The design problem lives entirely in the authoring language above it.

What the frame rules out of the language:

- Toolchain concerns — compile cadence, caching, read-time resolution, install-time staleness.
- Launch-boundary validation — schema enforcement and fail-closed contracts at a boundary the harness owns.
- Execution guarantees — the LLM is the state machine; the language never executes, schedules, or enforces.

What the frame demands of the language:

- Reasoning — a reader holds the workflow in their head from the source alone.
- LSP — hover shows the symbol, go-to-definition crosses files and modules, rename is safe, extension adds kinds without special forms.
- GUI — the flow extracts as nodes and edges without semantic analysis.

## The two grammars

|                | Design A                                                    | Design B                                                                    |
| -------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------- |
| Module         | one workflow per module, label = leaf name                  | multiple workflows per module, loop keys `<module>` / `<module>/<workflow>` |
| Flow           | nested blocks — declaration position is flow position       | flat declarations — `flow = [ … ]` reference lists                          |
| References     | bare labels: `step "x"`, `uses = [...]`, `match = "mode"`   | dotted, kind-qualified: `step.draft`, `mod.os.block.interpreter`            |
| Kinds          | six plus `import`                                           | ten — adds `mod`, `state`, `spawn`                                          |
| Step body      | bare prose inside braces                                    | `prompt = """…"""` xor `blocks = [...]`                                     |
| Prose variants | none — `match` selects flow branches only                   | blocks-producing `match` conditions                                         |
| spawn          | string attribute on a step                                  | declaration: `workflow`, `agent`, `model`, `params`                         |
| Carried state  | `carry` as charter language                                 | typed `state` anchors plus a `requires` closure                             |
| Diagnostics    | nine rules — hygiene mixed with launch enforcement          | twenty-three rules, twenty-two errors                                       |
| Compiler       | compile contract — read-time, fail-closed, caching deferred | compilation model — param resolution, invariant enforcement                 |

## Reasoning

Design A reads like the product. The grammar's shape-preserving translation means the source and the charter it emits share one mental model — the unified example converts line-for-line. Nested flow reads top-to-bottom, order is derived from position, one module is one workflow is one mental object, and `param` blocks place the mode surface at the top of the file. The costs sit at the sharing edges: a bare reference sends the reader elsewhere and breaks the linear read; one workflow per module cannot express a shared spine — the flywheel's own create and refine loops — without two modules joined by imports; prose that varies by mode has no expression at all (below).

Design B reads like a symbol table. Every construct is a named declaration in one uniform block shape, and a `flow` list is the control map itself — an author scans `flow = [ step.validate_create, step.spec, step.skill, step.charter, cycle.write_steps, spawn.lint ]` and knows the whole workflow. The loop-writer example reasons about the flywheel's actual shape: `create_loop` and `refine_loop` sharing `spec`, `skill`, `charter`, and a spawned lint in one module, with `state` anchors naming the carried vocabulary. The cost: the unaided reader hops from flow list to flat declarations — the flow is an index, not a narrative, and reading is tool-assisted by design.

Split verdict: A wins the unaided read; B wins the real-workflow shape. The flywheel's loops are create and refine sharing a spine, and B expresses that spine in one place.

## LSP

Design A has the table — flat, labeled, rename as label plus references — and derived order, which removes renumbering from every refactor. The friction is in the forms: one keyword serves two roles, declaration (`step "x" { … }`) and reference (`step "x"`), distinguished only by braces — a subtlety for parser and reader alike. Bare labels collide across kinds, and A's global uniqueness rule makes renames fail where qualification would absorb the collision. `spawn` is a string attribute — no hover, no go-to-definition to the target, no find-references. The hover payload is delivery pricing, not symbol content.

Design B is the LSP-native grammar. Dotted, kind-qualified references resolve without guessing — hover, go-to-definition, and rename all have unambiguous targets, and go-to-definition crosses modules through `mod`. `(kind, name)` uniqueness keeps the namespace open across kinds, so renames absorb collisions instead of failing on them. `delimiter` decouples the symbol name from the delivery tag, so a rename cannot change the emitted markdown — refactor-safe emission. `spawn` is a declaration whose target is a reference, first-class in every tool operation. Ten uniform kinds extend by addition: a new kind is a new block shape, no special forms. The cost is not in the grammar but in the diagnostics around it — the invariant web exceeds what a language server should own, which the overreach section takes.

Verdict: B is the reference grammar the frame asks for; A is capable with friction at exactly the operations the frame names — extending, refactoring, hovering.

## GUI

Design A nests. The flow is a tree, conditions are containers rather than branch edges, and `spawn` is an attribute buried inside a step — a GUI would need semantic analysis to extract any graph, and there is no edge to draw for delegation or mode selection.

Design B is drawable today. `flow` lists are adjacency lists — the graph is literal in the source. Kinds are node types, `spawn` is a cross-graph edge carrying `agent` and `model` as properties, `state` is a shared node property, and conditions are branch shapes. The graph extracts with a list walk and no semantic analysis.

Verdict: B only. A has no affordance a GUI can use.

## Mode-dependent prose

The `{% include %}` flaw was prose branching — the same flow, different prompt text per mode. Design B answers with blocks-producing `match` conditions: a `condition` with `match = param.lens` whose branches hold `blocks`, sitting in `workflow.blocks`. The handoff example demonstrates it — one flow (`draft`, `references`, `checklist`, `finalize`) for every lens, with the lens preset selected at compile. The prose variants are named symbols: hoverable, renameable, reusable, and selectable without template syntax.

Design A's `match` selects flow branches only, and its `uses` lists are static. A workflow whose steps are constant but whose prose varies by mode must either duplicate the flow per mode or deliver both variants to every flight. Under the frame this is a symbol-table gap: prose variants are not first-class citizens of A's grammar. It is the single strongest mechanism either design carries.

## Where each design overreaches the renderer boundary

Design A's compile contract is toolchain: compile-on-leap, read-time resolution borrowed from path self-healing, fail-closed validation at "the cheapest failure point," caching deferred to another lens. The boundary it guards — the launch — belongs to the harness. Its nine invariants mix hygiene, which a language server should own, with launch enforcement, which nothing should own here.

Design B's invariant table is the heavier overreach: twenty-two errors enforcing a `requires` closure across every reaching workflow, spawn parameters validated against the target's declarations, param options and requiredness machinery, acyclic dependency proofs, duplicate loop keys rejected at scan time. "State carries no runtime store" — B's own boundary statement — sits beside a validation web that implies one. It is a type system for a deterministic compiler, attached to a markdown emitter.

Both designs emit the same markdown the brief fixed, and the harness serves it. The diagnostics that belong to the language server are reference hygiene: resolution, uniqueness, condition-form consistency, cycle-nesting. Everything else is machinery for a runtime that does not exist.

## The language both designs point at

From Design B: dotted, kind-qualified references in one form; `spawn` as a declaration and an edge; flow as adjacency — or an edge projection over nested declarations; `delimiter` decoupling; `state` as an anchor-symbol, hoverable and unenforced; blocks-producing `match` for prose variants.

From Design A: the shape-preserving read — source and product in one mental model, flow readable in place; derived order; the mode surface declared at the top in `param` blocks; diagnostics held at hygiene.

From the frame: the compiler renders. Emission is a rendering step, not a contract to guard.

## Verdict

Design B aimed at the language and built most of it — symbols, edges, refactor-safe emission, prose variants as first-class citizens — with a deterministic validation web attached that the frame cuts away. Design A aimed at the emission's token budget — the flight's input bill, which the harness pays however the language is shaped — and built inside that report a locally strong grammar: linear, shape-preserving, hygiene-checkable, with the mode surface visible at the boundary. The language both designs point at takes B's reference regularity and edge-shaped flow, keeps A's locality and diagnostic discipline, and reduces the compiler to what the frame says it is: the thing that emits the markdown.

## References

- docs/261222-01-qtm-dsl/reports/run-2/03-prompt-engineering-token-economics.md — design A
- docs/261222-01-qtm-dsl/01-design.md — design B
- docs/261210-01-control-grammer/01-spec.md — the control grammar both designs preserve
