---
title: 'retro — 02-language-design against 01-design'
description: 'Both .qtm designs analyzed against the working frame — the runtime is a harness, the compiler emits markdown, and the DSL earns its keep in reasoning, LSP, and GUI. 01 holds the shape, 02 holds the tooling surface, both armor the emitter'
---

# Retro — `02-language-design` against `01-design`

Two designs of the same language from the same sources: `01-design.md`, the hand-authored specification, and `02-language-design.md`, the language-design run. The frame that judges them: the runtime is a harness, and the compiler emits markdown — charter prompts, JIT step prompts, launch metadata. Emission is simple by design. The DSL's difficulty lives in three places:

- workflows that are easy to reason about — shape a reader reconstructs without reading prose
- an LSP surface — extension, refactoring, and hover over symbols
- a GUI that projects the module as a static node-and-edge graph, no extraction pass

A construct earns its place by serving one of those three, or by emission fidelity. A construct whose justification is "the compiler guarantees X" is budget spent armoring an emitter.

## Where both designs overreach

Both armor the markdown emitter. The flavors differ:

- 02 builds a deterministic compiler. Its own thesis line is "Error messages are the product." A two-pass static/match machinery, a leap contract "closed in both directions," "compile-time strict, leap-time forgiving" for cmds, error ids with message shapes — a contract surface for a compiler whose entire job is emission.
- 01 builds a guarantee machine. Its invariant reasons read "Guarantee compilation terminates," "Guarantee carried state is anchored at the workflow boundary" — guarantee language is deterministic-system language. A `state` type expression language (`list(T)`, `object({...})`) and eight transitive `requires`-closure rules armor the emitter further.

The frame also indicts by absence: 02 never considers a GUI at any point. 01 names one goal — "Represent workflows as a static node-and-edge graph suitable for GUI visualization" — the only place either design states it.

## Convergent decisions

The skeleton both designs found independently is the part that serves the frame. Independent convergence on shape decisions that make reasoning, LSP, and GUI cheap is the strongest signal in the exercise:

| Decision                                                           | Why it serves the frame                                                                       |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| HCL-shaped flat declarations `kind "name" {}`                      | one parse, uniform symbols, cheap tooling                                                     |
| `order` dropped; sequence from position                            | the map reads in order; tools derive sequence for free                                        |
| flat namespace, `(kind, name)` unique per module                   | hover, rename, go-to-definition need unambiguous keys                                         |
| one `.qtm` file ≡ a directory of them                              | module reasoning independent of file layout                                                   |
| subdirectories are modules; imports acyclic, non-transitive        | acyclicity keeps the emitter a single pass — an honest reason; termination guarantees are not |
| kind-qualified references                                          | tools classify a reference before resolving it                                                |
| steps hold their prompts; `inline` selects the channel             | the map and the prose travel together                                                         |
| one prompt source per step                                         | one instruction, no split brain — a reasoning rule                                            |
| `spawn` targets a checked reference, not a string                  | a graph edge and a navigation target                                                          |
| `guard`/`until`/`each`/`carry`/`halt` stay prose, emitted verbatim | emission fidelity; nothing for a compiler to check                                            |

One convergence to cut: the invariant tables. The checks that matter are the ones protecting navigation — references resolve, names unique — because broken references break hover, rename, and the graph. Beyond that, authoring assistance runs at warning grade; guarantees are out.

## The decisive axis: where the map lives

01: every element is a top-level pool declaration; the map is `flow = [ step.a, cycle.b, condition.c ]`. 02: the map body holds nested declarations and bare references, in either mix.

- Reasoning: 01's `flow` list is the workflow's outline as text — the shape reconstructs without reading any prose, and each declaration's own `flow` repeats the shape one level down. 02's nested form buries shape inside prose blocks; recovering the outline requires an outline tool. 02's defense is locality — branch bodies in place, the XML charter's reading habit — a real cost for 01, paid in jumps.
- LSP: 01's declarations are all top-level; the symbol table is the parse result, references are one syntactic class. 02 has two — nested declarations and bare reference statements — taxing every tool that consumes the map: outline, GUI extraction, refactoring, hover targets. 02 needs a module-wide uniqueness invariant precisely because nesting creates collision risk; in 01's pool, uniqueness is structural.
- GUI: 01's `flow` lists are node arrays with containment — the AST is the graph, no extraction pass. `spawn` is a node with a cross-workflow edge; `requires` are dependency edges. 02 requires recursive descent, a flattening rule, and two node-source classes before the first edge renders.

Verdict: 01, on all three criteria. Toolable uniformity is the feature; reading locality is the trap.

## Divergences

### Workflow cardinality

01: multiple workflows per module, addressed `<module>/<workflow>`. 02: one, modes as `match` variants, routines as nested modules.

Verdict: 01. Reasoning: create/refine sharing one pool is one mental model; 02's nested-module routines fragment it across imports. GUI: each workflow is a graph over a shared node palette. 02's own open question — upward imports unproven — is the shape failing under load.

### Compile-time selection vocabulary

01: `condition` grows a third form; `match = param.<name>` with `when` branches is compile-time, `guard` with `when` is prompt-time. 02: `match` is its own word; `when` never leaves prompt-time.

Verdict: 02. The question is which words a reader and a tool can classify without knowing resolution time. In 01, `when` is ambiguous until `match =` is found one attribute away; in 02, `match` never flies and `when` never compiles. 01's dispatch semantics — one branch per value — is the honest shape for what `{% if %}`/`{% elif %}` did, and 02's gates must be hand-written disjoint to match it. The synthesis: dispatch semantics under 02's word, with branch tokens distinct from `when`.

### Step prompt composition

01: `prompt` or ordered `blocks = [ ... ]`. 02: one channel, heredoc or a single block reference.

Verdict: 01. Ordered composition of named prose is not slot injection, and it keeps the control map a pure graph — a step stays one node however its prose assembles. 02's single-channel rule cannot express the shared-`confirm_gate` pattern 01's own loop-writer example exhibits.

### State and requires

01: typed `state` anchors, `requires` lists closed transitively by eight invariants. 02: nothing; `carry` stays prose.

Verdict: split. The on-frame residue of 01 is real: `requires = [ state.pages_written ]` is a dependency edge a GUI renders and a hover states — "this cycle reads pages written." The `spawn.params`/target-`param` relationship is a signature a hover can show and a rename can track. The machinery around them is not: a type expression language and closure guarantees are deterministic brain on an emitter. The cut line: keep dependency declarations as navigable edges; drop the types and the transitive guarantees.

### cmds

01: sidecars ignored by the compiler. 02: lifted into the module, symbol-checked, "compile-time strict, leap-time forgiving," both serializations retired.

Verdict: neither. 01 ignores a recorded bug class — a cmds binding written against a step that did not exist — and leaves it with no LSP answer either. 02 solves the harness's problem, redesigning the resolver's input path — toolchain brain. The on-frame answer: index the sidecar into the symbol table. Hover a step, see its command aliases; an unresolved binding is a squiggle over the sidecar line. No engine change, no lift, full navigation value.

### Probes

01: unaddressed. 02: outside the module by what the compiler reads, order-based addresses migrated to names, probe files participating in rename.

Verdict: 02. The value is not the compile checks — it is that name-based addresses are references a language server tracks: rename a step, the probe files update; find-references on a step lists its probe coverage. That is extension and refactoring support, the frame's own words. An order address like `4.overflow` breaks on every insertion — a refactoring failure before it is a checking failure.

### Spawn shape

01: a `flow` node carrying `workflow`, `agent`, `model`, `params`. 02: a step attribute.

Verdict: 01. A flow node is a graph node with a cross-workflow edge, visible in sequence, its target and contract hoverable. 02's attribute hides the one edge a GUI most wants to draw, and its fact/hint typing essay on spawn payloads is typing theory where a signature display would do.

### Diagnostics

01: twenty-plus rules with severities and reasons. 02: error ids, message shapes, sites, fixes.

Verdict: both over-built. The frame's minimum is navigation protection — unresolved references and duplicate names break hover, rename, and the graph, so they are errors. Authoring assistance beyond that (param coverage, cycle completeness, prompt presence) is warning-grade. 02's message design is worth keeping for whatever rules survive — refactoring confidence is LSP infrastructure — but "error messages are the product" mistakes the compiler for the DSL. 01's guarantee rows are the clearest violation; its halt-unreachable warning is authoring assistance done right.

### Emission

01: charter emission order, `delimiter` on blocks, `""` for unwrapped prose, full compiled-output examples. 02: mapping contract only; tag format declared "compiler territory."

Verdict: 01. The DSL just emits the markdown, so what markdown it emits is the compiler's entire spec — proportionate at exactly the weight 01 gives it. 02 inverts the proportions: pages of contract machinery, then a dodge on the one spec the compiler actually has. The `delimiter = ""` unwrap is a real authoring need 02 leaves inexpressible.

## What 02 gets wrong

- "Error messages are the product" — the thesis builds the compiler's surface and calls it the DSL.
- Two-pass static/match machinery and a leap contract "closed in both directions" — deterministic-contract brain; an extra leap param is a warning, not a boundary violation.
- The cmds lift with its resolver input redesign and strict/forgiving regime — toolchain brain; the LSP-index answer needs none of it.
- Dual-form maps — two syntactic classes taxing every tool; uniformity was the feature, locality the trap.
- Over-typed params (`string`, `bool`, `number`) against evidenced need — every real param in the sources is a mode string; 01's `options` matches the evidence.
- Zero GUI consideration — one of the three criteria, untouched.
- The "compiler territory" dodge on delimiters, leaving a real need inexpressible.
- The single-channel prompt rule blocking shared prose across step variants.
- `spawn` hidden inside a step attribute; no `param.description`; free import labels inviting label/slug drift; no file/dir collision error; no halt-unreachable warning.

## What 01 gets wrong

- The `state` type language and the eight `requires`-closure guarantees — the largest single block of deterministic brain in either design, bought against an emitter.
- "Guarantee compilation terminates" as the acyclicity reason — the honest reason is a single-pass emitter, which is a DSL-shape argument.
- An invariant table with no message design — rules without the words a reader meets.
- Its flagship example duplicates `forbidden` and `blocks` verbatim across two workflows — the duplication flaw persisting at frame level; shared block references were the fix sitting in its own construct list.
- `when` tokens shared across two resolution times — classification requires finding `match =` first.
- Examples never exercise the grammar's selecting condition, `until`, `limit`, or `overflow` — the unified example's central constructs appear only in 02's worked example.

## The synthesis

| Take from 01                                                                    | Take from 02                                                                              |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| pool-only declarations; `flow` lists as the map — the AST is the graph          | `match` as a compile-time word, distinct branch tokens, dispatch semantics                |
| multiple workflows per module, `<module>/<workflow>` addressing                 | the LSP feature spec: hover content, rename scope, outline, param-independent diagnostics |
| `spawn` as a flow node with `agent`, `model`, `params`                          | name-based probe addresses as renameable references                                       |
| `requires` kept as navigable dependency edges, types and closure checks dropped | sidecar indexing for cmds and probes — symbol-table entries, not engine changes           |
| `delimiter` on blocks and the emission spec at full weight                      | message design for the surviving rule set                                                 |
| step `blocks` composition, `param.description`, label-equals-slug imports       | the worked example discipline — every construct traced to the grammar                     |

Sizing rule for every construct: it pays rent in reasoning, LSP, or GUI — or in emission fidelity — or it is out. Rent defined as "the compiler guarantees X" is the failure mode both designs paid.

Two acceptance tests for the merged language: transcribe the grammar's unified example without losing a lever; and project the module to a node-and-edge graph with no extraction pass, with every name hoverable.

01 built the DSL the frame asks for and then armored it like a compiler. 02 built the reader's contract and called the compiler the product. Take 01's shape, keep 02's tooling surface, cut both apparatuses.

## References

- `01-design.md` — the hand-authored design
- `02-language-design.md` — the language design
- `02-language-design-example/review.qtm` — the unified example as one module
- `261210-01-control-grammer/01-spec.md`, `261215-02-cmds-tools-dir/`, `261214-02-loop-eval/` — the sources both designs drew from
