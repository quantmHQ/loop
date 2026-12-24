---
title: 'Retro: 06-dx vs 01-design — two centers of gravity for the .qtm format'
description: 'Analysis of the editor-first design against the hand-authored uniform-declaration design; concessions, defenses, and the merge'
---

# Retro: 06-dx vs 01-design — two centers of gravity

Same problem, same given compilation model, same HCL inspiration — and two different centers of gravity. 01-design centers the declaration system: every construct is a named module-level symbol, flows are reference lists, uniformity is the value. 06-dx centers the toolchain: the format is whatever hover, completions, squiggles, and previews can serve, and the control map stays readable as a document.

The verdict up front, from the DX lens: 01-design is the better language; 06-dx is the better editor contract. The merge takes their reference syntax and construct coverage onto my tool-surface and emission design.

## Where the designs agree

Both concluded these independently, which is evidence they follow from the problem rather than taste:

| conclusion                                                                   | in both designs                                      |
| ---------------------------------------------------------------------------- | ---------------------------------------------------- |
| HCL blocks, one grammar, no nested second language                           | `kind "name" { ... }` both                           |
| directory flat namespace; file and directory are one module                  | both                                                 |
| `order` derives from position, emitted at compile                            | generated sequential order / derived, never authored |
| JIT split on `inline = false`; self-closing map entries; one prompt per step | both                                                 |
| `match` prunes losing branches before emission                               | both                                                 |
| guards, `halt`, cycle levers compile verbatim per the grammar                | both                                                 |
| no expression evaluator anywhere                                             | both                                                 |
| multiple workflows per module sharing steps and blocks                       | both — flaw 3's fix                                  |
| blindness preserved by the output split, not by policy                       | both                                                 |

## The divergences that matter

### Reference syntax

01-design references are dotted identifiers: `step.draft`, `condition.preset`, `os.block.interpreter`. 06-dx references are empty-brace blocks (`step "ingest" {}`) and quoted symbols in typed positions (`body = "strict-lint"`).

The dotted identifier is the better form, and I concede it on three counts. References are syntactically distinct from prose — 01-design never needs my positional rule that a quoted string is a reference in one position and literal text in another; that rule was a type ambiguity I papered over. Completion falls out of the grammar: after `step.`, the parser knows the kind and offers declared steps; my quoted-symbol positions need semantic-token scanning inside strings, a weaker mechanism. Tree-sitter recovers dotted paths structurally; my empty-brace form leans on the subtle braces-empty-means-reference convention, the weakest rule in my design.

### Map shape

01-design declares conditions, cycles, and spawns at module top level and assembles flows as lists: `flow = [ step.validate_create, step.spec, cycle.write_steps, spawn.lint ]`. 06-dx keeps the map as the nested tree — conditions and cycles in place, only steps referenced out.

01-design's uniformity buys a total symbol table: every node is named, renameable, and diagnosable by name; my anonymous conditions get span-positioned diagnostics only. My nesting buys map readability: the branch structure of a workflow is visible at one glance in the source, where theirs requires visiting each declaration to reconstruct the shape — a milder version of flaw 1, though within one namespace and covered by the outline.

Honest call: for their loop-writer example — three workflows sharing declarations — uniformity wins, because sharing is the point and the maps are short. For the unified example's deep cycle-with-inner-condition, nesting reads better. The merged design below keeps nesting for conditions and cycles in place, but their flow lists show the alternative is viable and their naming of every construct is the stronger diagnostics story.

### Import namespacing

01-design: `import "../_os" as os`, symbols referenced as `os.block.interpreter` — namespaced, collision-free by construction, provenance visible at every use site. 06-dx: flat merge with collision diagnostics (E43) and cross-module renames that edit importers.

Conceded. My flat merge optimized for the literal words "flat symbol table" in the goals, but the goal is servability, not literal flatness. Namespacing eliminates the collision class instead of diagnosing it, keeps renames module-local, and makes imports visible in every reference. My E43 and the cross-root rename choreography were complexity their design does not need.

### The `state` construct

01-design declares typed state (`type = list(string)`, defaults checked against type) and binds `carry = state.pages_written`. 06-dx has no state; `carry` stays charter-language prose, ported verbatim from the grammar.

Their construct is the bigger miss in my design. Typed carry gives hover, completion on `state.`, and compile-time checking of defaults — real DX surface. My grammar fidelity argument was correct about emission but wrong about authoring: the flight reads carry prose, and nothing stops the author from declaring what that prose is and checking references to it. The emission gap in 01-design — how a `state` ref renders in the compiled `carry="..."` — is real but fillable: emit the state's description as the charter statement. My design should have declared the type and let the compiler render the statement.

### Spawn

01-design: named top-level construct with `workflow`, `agent`, and `model` attributes — harness facts declared, not buried in prose, referenced as `spawn.lint`. 06-dx: anonymous flow construct with a `with` map checked against the target's declared params (E22).

Each has what the other lacks. Their agent/model surface is right — isolation parameters are declarations, my design left them nowhere. My `with` param-checking is right — their example's target takes no params, so the need never arose, but spawn into a param'd workflow is exactly where compile-time checking pays. The merge takes both. Their boundary note also introduces `workflow.<name>` references in flow lists (inline composition) — a construct 06-dx lacks entirely; it is their one extension beyond the given model's prompt-time list, and the acyclic-graph invariant exists to police it. Credit as scope I did not attempt.

### Condition matching

01-design: `match = param.lens` — one param per condition, arms labeled by value (`when "changelog"`), the declared options and the arms checkable against each other by inspection. 06-dx: `match = { mode = "docs" }` object maps — multi-param arms, with E39 for identical maps.

Conceded as YAGNI. Every match I actually wrote — in the report and the worked example — was single-key. The multi-key map added arm-collision semantics and object-literal parsing for a capability nothing demonstrated. Their single-param form is the disciplined reading of "exact param matches": the param's options are the arm domain, an option without an arm is a dead value visible at a glance, and their invariant requiring arm coverage of options is a stronger contract than my W12 warning.

### Blocks, persona, and the charter skeleton

01-design: `persona`, `forbidden` (list), `objective` are workflow attributes; blocks carry `delimiter` overrides, so `handoff_frame` emits `<frame>` and symbol name never collides with tag name. Emission order is fixed: persona, forbidden, objective, blocks, workflow. 06-dx: every section is a named block referenced in assembly order; name is tag; E16 reserves the grammar's tag names.

Their delimiter override is simply correct — the charter language's tag conventions (`<frame>`, `<preset>`) do not match slug-shaped symbol names, and my E16 hard coupling would force symbol names to follow tag names. Their persona-as-attribute is lighter for the one-off charter; my persona-as-block is reuse-first. The fixed emission skeleton is the more interesting argument: a predictable charter shape serves the flight as much as the author, and my free ordering optimizes only the author. I would keep ordering free but ship the three known sections as attributes — their shape — with shared personas as blocks.

### Strictness

01-design requires `kind`, `description`, cycle `carry`, `limit`, `overflow`, and `until` when `each` is absent. 06-dx defaults `kind` to agent, warns on missing description (W11), and ports the grammar's lever optionality.

Split verdict. Required `kind`/`description` is theirs — metadata is a caller-facing contract and my W11 is weaker than a squiggle. Cycle requiredness is mine: the grammar says an instance omits what its flow cannot hit, and `overflow`/`limit` are optional levers there; demanding them in the author language inflates every trivial cycle and diverges from the flight's actual contract. The distinction worth keeping: boundary strictness (theirs) versus flow-map strictness (mine).

### Prose form

01-design uses Python-style triple-quoted strings, with plain quoted strings for one-liners. 06-dx uses line-start-delimited heredocs only.

Their one-liner strings are friendlier for trivial steps — my heredoc-for-everything added three lines of ceremony to one-line instructions, visible throughout my worked example. My heredoc argument survives on robustness: a terminator at line start cannot be collided by prose, and `"""` in quoted-in-prose docstrings can. The merge is their default triple-quote with heredocs where prose demands it.

## What 06-dx got right that 01-design missed

All five are the DX lens's own ground, and none of them are syntax:

| 06-dx deliverable                                                                                                                                                      | why it matters                                                                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| the diagnostics catalog — 25+ rules with severities and message shapes                                                                                                 | 01-design lists nine invariants, the rules without the surface; squiggles are an interface, not a list — message shape, severity, and position are the design                                         |
| the LSP feature spec — hover and completion per position, navigation, rename scoping                                                                                   | 01-design mentions LSP hover twice, as a metadata sink; the feature surface is undesigned                                                                                                             |
| D4 — one parser, the compiler front end as a library, the LSP as a face over it                                                                                        | the format-drift failure mode — a second editor grammar diverging from the compiler — is absent from 01-design; without D4, every other DX claim rests on hope                                        |
| D5 — span-linked compiled previews, byte-true, param quick-picked, bidirectional output-to-source mapping                                                              | 01-design shows compiled output as documentation; the preview as a tool surface — what the author iterates against — is absent                                                                        |
| the emission contract — served tree shape, frontmatter as launch metadata, the self-consistency rule (every non-inline map entry has a JIT file, or fail-loudly fires) | 01-design's compiled example emits a bare `<preset>` inside `<workflow>` with no order attribute — where matched prose lands in the map is unsettled; the JIT prompt is shown as content with no home |

Two smaller defenses: the scan/BM25 hazard (source `.qtm` indexed, compiled tree hidden — otherwise `loops` double-lists every workflow) is an engine interaction neither design but mine surfaced; and `cmd` absorption into steps, which 01-design leaves beside as `cmds.toml`, keeping the `{step}.{alias}` string-concatenation keying that rots on rename. On `cmd` I hold my ground: structural keying is the fix for a rot the cmds docs themselves describe, and it is the one place my scope exceeded the given three-output model with justification stated.

## The merge

What I would ship, taking the concessions with the defenses:

- 01-design's reference syntax: dotted identifiers for every reference, imports aliased and namespaced, no string-typed references.
- 01-design's constructs: `state` with typed declarations and `carry = state.*`; `spawn` as a named top-level construct carrying `agent`, `model`, and a `with` map checked against the target's params; `block` with `delimiter` override; `param` with `options`, `required`, `default`.
- 01-design's boundary strictness: required `kind` and `description`; their invariant that matching conditions cover every declared option.
- 06-dx's map: conditions and cycles in place, nested, with steps referenced — the unified example's shape — plus their named conditions where sharing demands it.
- 06-dx's surfaces in full: the diagnostics catalog on top of the union of both invariant sets, the LSP feature spec, D4's parser-library contract, D5's span-linked previews, the emission contract with the served-tree shape and self-consistency rule.
- 06-dx's emission discipline: matched prose lands in the blocks region, matched flow lands in the map with derived order; `halt` passes through, never prunes; comments compile to nothing; slugs as the lexical rule.

## What I would change in 06-dx

Ranked by how much each weakens the design:

1. Adopt dotted references and drop the empty-brace and quoted-symbol forms — the positional reference rule was an ambiguity, not a feature.
2. Adopt namespaced imports — E43 and cross-module rename choreography were complexity solving a problem namespacing prevents.
3. Add `state` and bind `carry` to it — grammar fidelity was an emission argument misapplied to authoring.
4. Collapse `match` to one param per condition — the multi-key map was unexercised expressiveness.
5. Add `delimiter` to blocks and retire E16 — symbol name and tag name are different concerns.
6. Take triple-quoted strings for one-liners; heredocs where prose demands them.
7. Require `kind`/`description` as errors; keep cycle lever optionality as the grammar states it.

The pattern in the concessions is consistent: where I optimized the literal reading of a goal word — flat, verbatim, grammar-faithful — over the goal's intent, 01-design got the intent right. Where the goal was the toolchain and the editor loop — D4, D5, the catalog, the emission pinning — the DX lens earned its keep.
