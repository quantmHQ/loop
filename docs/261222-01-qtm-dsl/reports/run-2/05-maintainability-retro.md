---
title: 'qtm dsl — maintainability retro'
description: 'run-2 and 01-design measured as document languages against the frame — the harness consumes emitted markdown; the criteria are reasoning, LSP, and GUI; one design pays the tooling bills, the other the reading bills'
---

# qtm dsl — maintainability retro

## The frame

`qtm`'s programs are markdown. The runtime is a harness: it schedules, loads just-in-time step prompts, resolves `cmds.toml` and `probes.yaml` from the installed roots. The LLM is the state machine. The DSL emits the markdown and nothing else — select a branch, route a body to its file, wrap a block. Emission is rendering, not compilation, and because nothing in the language executes, there is no correctness to guarantee. The harness interprets what it reads.

Three bills follow, and every construct in the language should pay one of them:

- Reasoning — a workflow reads as one map: shape, order, branches, cycles, without reconstruction.
- LSP — hover, go-to-definition, rename, and extension fall out of the surface; symbols are the API for tools.
- GUI — the document model is the graph model: declarations are nodes, references are edges, attributes are property panels. A visual editor is a view, not a translation.

Both designs are unflown. What follows is analysis of structure against these three bills.

## The two designs

Run-2 (`reports/run-2/05-maintainability.md`) — one workflow per module with path identity, flat declarations composed by reference lists, freeform prose bodies, flat-merging imports, the frame (`persona`, `forbidden`, `objective`) as reserved importable blocks, `spawn` with path-string targets, cycle bounds and closure authority as language law, checks framed as compile invariants.

`01-design.md` — multiple `workflow` blocks per module with loop-key addressing, payload as named attributes, `mod`-namespaced imports, a `state` construct of typed vocabulary anchors, conditions that produce `flow` or `blocks`, `spawn` with symbolic workflow targets plus `agent` and `model`, and a twenty-three-row invariant table.

## The substrate both derive

The two designs independently reached the same graph model:

- `kind "name" { ... }` declarations, one flat namespace per module — nodes with stable identity.
- Reference lists (`flow`, `body`, `blocks`) — ordered edges; order is list position; no `order` attributes anywhere.
- Three unmixed condition forms; guards stay charter-language statements; `match` is exact-only and resolved at emission.
- Non-inline steps are bodyless in the charter; bodies route to just-in-time prompt files.
- A single `.qtm` file and a directory of them are the same module; `<name>.qtm` beside `<name>/` is rejected.
- Datafiles stay outside the language; `kind`, `description`, and `params` sit at the boundary.

That substrate meets the frame by construction: nodes serve reasoning, symbols serve LSP, edges serve GUI. Where the designs differ is which bills their remaining choices pay — and where each keeps machinery no bill covers.

## Reasoning

The map is one list in both: `flow` reads top to bottom, order is position, insertion touches one line. The differences start at the unit, the frame, and the payload.

- Unit. Run-2's one-workflow module is one graph, complete at module scope — the reader's map closes at the directory boundary. `01-design.md`'s multi-workflow module holds a loop family in one namespace: `create_loop` and `refine_loop` share their steps visibly, family reasoning in one place at the cost of a heavier unit. Both defensible; run-2 favors the reader with a deadline, `01-design.md` the maintainer of a family.
- Frame fields. `01-design.md`'s `persona`, `forbidden`, and `objective` are literal workflow attributes — its own loop-writer example carries the same four-line `forbidden` list in both `create_loop` and `refine_loop`. Run-2's frame fields are blocks: two workflows reference one `forbidden` node, and a shared rule lives once. For reasoning, one place per rule wins.
- Payload locality. Run-2's prose body is the instruction, in place. `01-design.md`'s step composes its instruction from blocks — reading `validate_create` hops to `confirm_create` and `confirm_gate`. Locality favors run-2; dedup favors `01-design.md`; and two prose fragments that look identical usually want to diverge once their contexts differ.
- Mode axis. `01-design.md`'s `match = param.lens` with `when "changelog"` branches reads as a labeled switch — the mode axis is visible at the condition. Run-2's attribute-set `match` is more compact for conjunction and reads less like a switch.

## LSP

- Surface uniformity. `01-design.md`'s payload is always a named attribute: one grammar rule covers every kind, hover renders a declaration's fields, and a new kind is one parser rule plus one symbol entry. Run-2's freeform prose bodies are a per-kind special case — where prose starts, what is prose versus attribute — parseable but bespoke, and every new kind grows its own shape.
- Provenance. `mod.os.block.interpreter` carries its module at every reference: origin is visible at the site, go-to-definition is qualified, rename stays local to the module. Run-2's flat merge leaves references bare — `step.verify` hides which module defined it, a collision is the merge's only signal, and a rename must consider every importer.
- Spawn targets. Run-2's `target = "lint/subrepo"` is a path string — no go-to-definition, no rename participation, no hover. `01-design.md`'s `workflow = workflow.lint` is a symbol — navigable, renamable, and an edge a GUI can draw. A stringly-typed join where the surface needs a node id.
- Refactor diagnostics. Both check reference resolution, the LSP baseline. `01-design.md` adds the two that earn their keep: options-exhaustiveness — every `options` value has a `when` branch — is the extension aid, since adding a value squiggles the unhandled branch; and flow trailing an unconditional `halt` warns as unreachable, flagging dead nodes in the map. Run-2's list is thinner on extension aids.

## GUI

- Node identity. `01-design.md`'s loop keys — `<module>`, or `<module>/<workflow>` when several — match the harness's own addressing, `workflows/{name}/{routine}`. Run-2's path identity gives the same stability for the one-workflow module, `lean/code` being the path. Both yield stable ids; loop keys additionally cover the multi-workflow module.
- Property panels. `01-design.md`'s attributes are panels: `spawn` carries `workflow`, `agent`, `model`, `params`, `requires` — a complete node property set. Run-2's prose bodies need a convention before a panel can render them.
- Subgraphs. `01-design.md` allows `workflow.<name>` in a `flow` list — the inline sub-workflow is a subroutine node, expandable in a view, and `spawn` is a delegated subgraph. Run-2 refuses flow-level workflow references, so every graph is flat at module scope and the emitted charter is self-contained. The refusal trades a GUI-native shape for charter locality.
- State. `01-design.md`'s anchors are declared nodes with references — `carry = state.pages_written` makes shared vocabulary a graph element with hover. Run-2's `carry` is payload text, invisible to the graph.
- Mode branches. Both resolve `match` at emission, so a GUI renders the alternative graphs — `lens = "changelog"` versus `"diagnosis"` — from one document.

## The machinery no criterion pays for

Run-2 keeps a gate. Cycle law — `limit` and a closure authority required on every cycle — legislates runtime safety the harness owns. Blind-flight is stated as invariants checked at compile: the routing itself (inline `false` sends the body to its own file) is emission the harness's JIT contract needs, but presenting routing as enforced correctness is ceremony, and the rule that the compiler never reads `probes.yaml` duplicates the extension list that already enforces invisibility in the engine. The single-gate framing serves determinism, and nothing here is deterministic.

`01-design.md` keeps a checker. `state` type expressions — `list(T)`, `map(T)`, `object({...})` — type prose payload that nothing executes. `requires` closure, every reachable node's requires appearing in every enclosing `workflow.requires`, is dataflow analysis over markdown. Spawn param validation at error severity gates emission the harness could survive.

What stays, and why: routing bodies to JIT files — the harness's contract. State symbols and anchors — vocabulary nodes. Param typing — launch metadata is data the MCP harness consumes, a typed interface for a tool and hover text for the author. Diagnostics that mark refactor hazards — unresolved references, unhandled options, unreachable flow, stale spawn keys. The tell throughout is severity: warnings assist an author; errors gate a system with no semantics.

## The design worth shipping

| From           | Take                                                                                                                                                                                                                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `01-design.md` | attribute payloads — named fields are hover text and property panels; `mod` namespacing — provenance at references, collision-free cross-module rename; `state` as symbol minus the type expressions; symbolic spawn targets; subgraph workflow nodes; the refactor diagnostics at warning severity |
| run-2          | reference-list composition with order in one place; one graph per module — path identity matches the harness addressing, and families share through `mod` libraries rather than one namespace; frame fields as referenceable blocks; emission-only duties — selection, routing, wrapping            |

One choice conflicts and resolves cleanly: take run-2's module cardinality, and `01-design.md`'s loop keys collapse into it — the path is the key. Take `01-design.md`'s cardinality instead, and the loop key earns its second addressing form. The frame does not force either; the one-graph-per-module reading unit is the maintainability call.

## Verdict

The substrate both designs derived independently is the product: a static graph of named nodes that renders to markdown for a harness to fly. The differences that matter are surface discipline and unit discipline. `01-design.md` pays the tooling bills better — fields, provenance, symbols. Run-2 pays the reading bills better — one graph per module, shared rules as nodes, payloads in place. The design worth shipping takes the tooling surface from `01-design.md` and the reading unit from run-2, and lets both checking layers shrink to diagnostics. Neither design's extra machinery — run-2's gate, `01-design.md`'s checker — pays a bill the frame offers.

References: `docs/261222-01-qtm-dsl/01-design.md`; run-2 report at `reports/run-2/05-maintainability.md`; worked example at `reports/run-2/05-maintainability-example/`.
