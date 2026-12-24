---
title: 'retro — both designs against the frame'
description: 'run 2 retro — the two designs, 06-dx.md and 01-design.md, analyzed against the frame: the runtime is a harness and the DSL emits markdown, judged on reasoning shape, LSP substrate, and GUI structure; the reference-graph design is the stronger language; the DX design contributes composable frame blocks and the narrative view'
---

# retro — both designs against the frame

The frame: the runtime is a harness, and the DSL just emits the markdown. The product is the language, judged on three criteria — workflows that are easy to reason with, a symbol system LSP can serve for extending, refactoring, and hovering, and structure a GUI can render without archaeology. Two designs from the same sources: `06-dx.md`, the DX design, and `01-design.md`, the hand-authored design.

| Axis      | Hand-authored                                                                                   | DX                                                                                                      |
| --------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Reasoning | workflow header — the whole map on one screen, dependencies listed, order from list position    | narrative tree — map and bodies interleaved, complete in one top-down read, order as levers to renumber |
| LSP       | kind-qualified, namespaced refs in a flat scope shared by many workflows                        | bare-label includes, one workflow per module, frame blocks as the one stronger symbol                   |
| GUI       | declarations are nodes, flow lists are adjacency, refs are declared edges — the graph is stated | a tree with string-encoded edges, import merge erasing provenance — the graph is derived                |

## The spine both designs share

Both converged on the emission contract: HCL-shaped `kind "name" {}` blocks; one flat, kind-qualified symbol table; a single `*.qtm` file identical to a directory of them; literal values only; `inline = false` withholding bodies into JIT prompts and `inline = true` embedding them; `match` as exact compile-time param equality while `guard`, `until`, `each`, `carry`, `halt`, and `spawn` pass through verbatim; cycles never nesting; condition forms never mixing; the charter emitted as the current XML target. Blindness is an emission property — bodies withheld from the charter into JIT artifacts. Two designs reaching the same contract from the same sources is the strongest evidence both were reading the same problem.

## Reasoning: the map or the narrative

The hand-authored workflow is a header: `kind`, frame attributes, `requires`, `blocks`, and a `flow` list naming the nodes. The whole control map fits on one screen at any workflow size; detail lives in flat declarations and arrives on demand. The DX workflow is a tree: the map and the bodies interleaved, complete in one top-down read. At twenty steps the header is still a header; the tree is two hundred lines with the map stitched between the prose.

Generated order deletes a verification the reader would otherwise perform: sequence is list position. Explicit `order` levers show the same fact but must be renumbered to reorder — the exact maintenance the hand-authored failure table names. `state` anchors and `requires` lists put the workflow's dependencies in the header where reasoning happens; the DX `carry` stays charter prose. Composition expressiveness is reasoning surface too: prose selected per param through a matching condition, and steps assembled from shared `blocks` — both declare what varies and what is shared, where heredoc bodies can only duplicate.

The frame weights the workflow as structure, and the header is the stronger answer. The narrative tree is the authoring experience — writing the flow and its prompts in one place — a real mode, but a secondary one.

## LSP: the substrate, not the server

The criterion is what the symbol system affords — extension, refactoring, hover — not what tooling ships around it. The hand-authored references are kind-qualified and namespaced: `step.draft` self-describes what it resolves to; `mod "os" { src = "../_os" }` adds scope without collision, so extension grows the graph instead of merging into it; flat declarations are pre-extracted, so a step shared across `create_loop` and `refine_loop` is a list edit in one module scope. The DX references are bare labels — `include "draft"` resolves through one merged namespace. Hover works, but the label carries no kind, imports collide loudly rather than namespace, and sharing a nested block means hoisting it to module scope and placing includes — a two-step refactor the reference graph does not need.

The one stronger symbol in the DX design is the charter frame. The hand-authored `persona`, `forbidden`, and `objective` are workflow attributes, and its own loop-writer example duplicates the identical four-line `forbidden` list in two workflows — the drift the refactor exists to remove, one attribute away from a construct that cannot express sharing. Reserved-name blocks are symbols — shared, imported, renamed — the refactor the frame asks the language to make easy.

## GUI: read the graph or derive it

The hand-authored design states the graph goal and delivers the shape. Declarations are nodes with attributes; `flow` lists are adjacency lists; `spawn.workflow`, `requires`, and `mod.src` are declared edges; a module's workflows form one canvas with shared nodes. A GUI reads the module. The DX design renders a tree — an outline, not a graph: parent-child edges come free from nesting, but a `spawn` target is a string attribute, and the flat import merge erases the provenance an edge would carry. A GUI over the DX design derives the graph; over the hand-authored design it reads it. The one-workflow rule also fragments a loop family across canvases where the reference graph draws it once.

## Where each design overreaches

The DX design overreaches into toolchain. Its center of gravity is the "One front end" section and its surroundings: `qtm check`/`fmt`/`lsp`/`outline`/`compile --preview` as a CLI contract, diagnostics as build gates with the squiggle as the CI result, the engine embedding the front end, read-time compilation, the at-leap serving rule, the `cmds.toml` and probe-address bridges. All of it is downstream of the language or upstream of the harness; none of it is the DSL. The static checks have an in-frame job — making hover, completion, rename, and edges trustworthy — and "the module will not compile" is compiler framing for a markdown emitter.

The hand-authored design overreaches into type system. `state` carries a type-expression grammar — `list(T)`, `map(T)`, `set(T)`, `object({...})` — with defaults checked against types, requires-closure invariants across every reachable node, and `spawn.params` validated against the target's declarations. That is deterministic-compiler machinery; the DSL emits markdown, and soundness beyond resolvable references is more than emission needs. Partially redeemable: `requires` lists are visible dependency edges — reasoning and GUI surface — and the anchors serve hover. The type expressions are not redeemable at this weight.

## Verdict

Under the frame, the hand-authored design is the one the problem asked for: reasoning at the map level, a substrate built for extend, refactor, and hover, and a graph a GUI reads rather than derives. The DX design answered "what tooling serves this language?" thoroughly and "what language does this problem need?" partially — a strong toolchain wrapped around the weaker substrate. The merge: take the reference graph — qualified namespaced references, flow lists with generated order, multi-workflow modules matching the existing loop-family addressing, `mod` scoping, and the anchor discipline without its type expressions; keep the frame blocks as shared symbols and the narrative tree as a rendering view rather than the storage. Scope the static checks to what the symbol system and the edges need, and leave the runtime and the serving to the harness.
