---
title: 'qtm compiler design'
description: 'The .qtm source language — flat named declarations, the named compilation stages, and the three artifacts: charter prompt, JIT step prompts, launch metadata'
---

# qtm compiler design

## The problem

The four structural flaws in markdown charters with XML control tags and Nunjucks templates are compiler failures before they are authoring failures.

| Flaw                                                                           | What actually breaks                                                                         | Compiler's name for it                              |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Control map in `charter.md`, prompts in `steps/*.md`                           | The module's truth spans files; the cross-references are conventions, not bindings           | no single symbol space                              |
| Conditional `{% include %}` with `'presets/' + name + '.njk'`                  | Symbol references hide inside string literals; nothing checks targets or names the valid set | unresolved references in opaque strings             |
| One-charter-per-folder, `<workflow>` duplicated across `{% if %}`/`{% elif %}` | Flow variance has no declaration mechanism; duplication is the only expression of a mode     | no declared selection over a shared declaration set |
| Launch mode and `params` undeclared at the boundary                            | The caller surface is convention; mismatches surface at flight time                          | untyped entry point                                 |

qtm is a prompt compiler: `*.qtm` module + leap params in, three artifacts out. It is not a deterministic execution engine. The control grammar's constructs keep their names (`step`, `cycle`, `condition`) and are declared outside the `workflow` block, wired by named edges instead of lexical nesting. Every construct in this design lowers to a named pipeline stage; a construct that cannot be lowered does not ship.

## Boundary

- The compiler resolves structure and selects branches. It never interprets charter language: `guard`, `until`, `each`, `carry`, `resume`, `limit`, `overflow`, `halt`, and `spawn` travel verbatim into the compiled output as instructions.
- The runtime provides scheduling; the LLM is the state machine. Both out of scope.
- Agents-fly-blind is preserved by artifact split, not by trust: the charter carries the full control map (names, order, guards) but never the prose of steps with `inline = false`. The step bodies live in JIT prompts the runtime serves per step. This is the grammar's own discipline — dynamic instruction load, body discarded — made structural instead of behavioral.
- No expression evaluator. `match` is exact string equality against declared params. No `${...}`, no arithmetic, no boolean operators, no slot injection inside prompt strings.

## The language

A `.qtm` file is a sequence of top-level declarations. Every declaration is `kind "name" { ... }`. There is one flat namespace per module.

### Declaration kinds

| Kind        | Role                                     | Attributes                                                                                                                                    |
| ----------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `workflow`  | Launch boundary and control-tree root    | `kind` (`inline`\|`agent`, required), `description` (required)                                                                                |
| `step`      | Sequence node                            | `order` (int, required), `in` (required), `inline` (bool, optional), `halt` (string, optional), `spawn` (string, optional), `body` (required) |
| `cycle`     | Guarded repetition                       | `order`, `in` (required), `each`, `until`, `carry`, `resume`, `overflow` (strings, optional), `limit` (int, optional)                         |
| `condition` | Branch point                             | `order`, `in` (required), `guard` or `match` (mutually exclusive, optional; neither means selecting form)                                     |
| `when`      | Branch of a selecting condition          | `order`, `in` (required), `guard` or `match` (exactly one, required)                                                                          |
| `default`   | Fallback branch of a selecting condition | `order`, `in` (required)                                                                                                                      |
| `block`     | Charter prose section                    | `in` (required), `order` (int; error on reserved names), `body` (required)                                                                    |
| `param`     | Typed boundary input                     | `in` (required), `type` (`string`\|`enum`), `values` (enum only), `default` (optional)                                                        |
| `import`    | Cross-module symbol reuse                | `path`, `use` (list, required)                                                                                                                |

Declaration names are unique across kinds within a module: references are bare names, so a `step "audit"` and a `cycle "audit"` in one module are a merge error, not a shadowing rule.

### The `in` edge

Containment is declared, not lexical. Every declaration except `workflow` and `import` carries `in`, naming its parent by symbol name. The resolved `in`-graph is the control tree; the compiler builds it, checks it, and renders it.

`in` accepts one name or a list. Two workflows in a module may share a declaration by listing both parents — one declaration, two tree positions, one JIT prompt.

Choice: flat-with-`in` over lexical nesting. The cost is indirection — the tree is one reference away instead of visually nested. The payment: flow variance becomes wiring (flaw 3's fix), every symbol is a table row (hover, go-to-definition, rename), and orphaned declarations are impossible by construction, because every `in` chain must terminate at a `workflow` or be a merge error.

Parent-kind matrix — every edge is validated against it:

| Parent                                          | Accepts                                        |
| ----------------------------------------------- | ---------------------------------------------- |
| `workflow`                                      | `step`, `cycle`, `condition`, `block`, `param` |
| `condition` guarding, compile-time (`match`)    | `step`, `cycle`, `condition`, `block`          |
| `condition` guarding, prompt-time (`guard`)     | `step`, `cycle`, `condition`                   |
| `condition` selecting (no `guard`/`match`)      | `when`, `default` only                         |
| `when`/`default`, compile-time branch of parent | `step`, `cycle`, `condition`, `block`          |
| `when`/`default`, prompt-time branch of parent  | `step`, `cycle`, `condition`                   |
| `cycle`                                         | `step`, `condition`                            |
| `step`, `block`, `param`, `import`              | nothing — leaves                               |

### Conditions: two forms, two phases

The grammar's two forms, crossed with the compile/prompt phase separation. Never mixed.

| Form                                                         | Compile-time (compiler selects)                                                                                           | Prompt-time (flying agent selects)                                                        |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Guarding — `guard`/`match` on the condition, direct children | `match = { param = "value", ... }`; children enter the tree iff every pair matches; otherwise pruned, flow continues past | `guard = "..."`; children stay in the map; the agent runs the branch when the guard holds |
| Selecting — no `guard`/`match`, `when` + `default` children  | `when` branches carry `match`; first match in declared order wins; no match runs `default`                                | `when` branches carry `guard`; first true guard wins; no true guard runs `default`        |

Both selecting forms require exactly one `default`. A `when` with both `match` and `guard`, a condition with both, a `when` whose phase differs from its parent condition, and a prompt-time parent holding a `block` are all check-stage errors — the grammar's "never mix them" rule made mechanical.

### Bodies

`body` is literal prose: a quoted string for one line, a heredoc (`<<PROSE ... PROSE`) for more. No interpolation, no slots, no includes inside prompt strings. Reusable prose is a `block` or an importable `step` — a declaration, not a string operation.

Choice: heredoc over bare prose in the block. Bare prose is freeform but ambiguous — a prose line reading `order = 1` is a parse fork. Heredocs are HCL-native, unambiguous, and one LSP span.

### Order

`order` is a positive integer, unique among siblings sharing a parent, gaps legal. The emit stage normalizes each sibling set to `1..n`. Authored order is sparse and refactor-safe; emitted order is dense and unambiguous.

### Reserved blocks

`block "persona"`, `block "objective"` (required, in that sequence), `block "forbidden"` (optional). They assemble into fixed charter slots; an `order` attribute on a reserved block is an error. Named blocks assemble after the reserved slots, sorted by `order`.

## Modules

A module is the compilation unit. A single `<path>.qtm` file and a directory `<path>/` of `*.qtm` files are the same module at the same address. Both present → ambiguity error.

- Directory modules load their `*.qtm` files non-recursively, merged in lexicographic filename order. Subdirectories are separate modules.
- Sibling data files (`cmds.toml`, `probes.yaml`, `_cmds/`) ride beside the module untouched; install copies them as-is. The compiler never opens `probes.yaml` — flight-invisibility by extension is preserved by construction, since probe content never enters a compiled artifact.
- The module placement composes with today's resolution: a module per routine folder matches `workflows/{name}/{routine}/`, and a many-workflow module matches the `workflows/{name}/` shape. Both fit the existing cmds and probes resolvers unchanged.

## Imports

`import "label" { path = "...", use = ["name", ...] }` brings named declarations from another module into the flat namespace, as if authored locally.

- Paths starting `./` or `../` resolve relative to the importing module's directory. Bare paths walk the roots chain (`project ?? machine ?? bundled`), first root containing the module wins.
- `use` is required and names declarations authored in the target module. Imports are non-transitive — re-export does not exist; import from the owning module instead.
- The import graph must be acyclic. Collisions with locally authored names are merge errors; the fix is renaming your symbol — rename is an LSP operation, aliasing is a second namespace, and there is no second namespace.
- `workflow` and `import` cannot be imported. Everything else can: a `block`, a `step`, a subtree root.

## The pipeline

Named stages. Every construct lowers to exactly one row in the construct table below; nothing ships outside it.

| Stage     | Input                        | Does                                                                                                                                                 | Output                                |
| --------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| 1 Load    | module path                  | Resolves path → file or directory; rejects `<path>.qtm` and `<path>/` both present                                                                   | file set                              |
| 2 Parse   | file set                     | Produces declarations: kind, name, attribute spans, body spans                                                                                       | AST per file                          |
| 3 Merge   | ASTs                         | Concats in filename order; builds the flat symbol table; duplicate names error                                                                       | module symbol table                   |
| 4 Resolve | symbol table                 | Loads imports, merges `use`-listed symbols; binds `in` edges; builds per-workflow trees; validates the parent-kind matrix and `in`-chain termination | resolved trees, completed table       |
| 5 Check   | resolved trees               | Runs the static invariants; runs the cmds cross-check warning                                                                                        | diagnostics — the gate                |
| 6 Match   | resolved trees + leap params | Fills param defaults; validates params strictly; evaluates `condition.match` (exact equality, first-match-wins, prune, recurse into survivors)       | param-resolved trees, selected blocks |
| 7 Emit    | param-resolved trees         | Normalizes order; wraps block entries in delimiter tags; serializes the three artifacts                                                              | charter, JIT prompts, launch metadata |

Two entry modes:

- `describe` — stages 1–5, no params. Output: launch metadata. Registers the caller surface before any flight, the way schemas register at spawn.
- `compile` — stages 1–7 with leap params. Output: charter + JIT prompts. Caching and staging are the runtime's business, not this design's.

### Construct-to-stage lowering

| Construct                                                                         | Stage that owns it                                |
| --------------------------------------------------------------------------------- | ------------------------------------------------- |
| module file/dir identity                                                          | Load                                              |
| declaration syntax, heredoc bodies                                                | Parse                                             |
| flat namespace, duplicate names                                                   | Merge                                             |
| `import`, `use`, `in` edges, tree shape                                           | Resolve                                           |
| invariants, param declarations, cmds cross-check                                  | Check                                             |
| `condition.match`, `param` defaults, block selection                              | Match                                             |
| `body` prose, `order` normalization, delimiter wrapping                           | Emit                                              |
| `guard`, `until`, `each`, `carry`, `resume`, `limit`, `overflow`, `halt`, `spawn` | none — carried verbatim; the LLM is the evaluator |

## Artifacts

### Charter prompt

One per workflow per param match. Sections in fixed sequence:

1. `persona` block, delimiter-wrapped
2. `forbidden` block, delimiter-wrapped, when present
3. `objective` block, delimiter-wrapped
4. named blocks, delimiter-wrapped, sorted by `order` — only those whose `in` resolves to this workflow or to a compile-time branch this param match selected
5. the `<workflow>` control map

The control map renders in the grammar's own XML form. Inline steps (`inline = true`) seal their bodies in the map. Steps with `inline = false` render as empty tags — the body was routed to the JIT artifact at emit, so the charter never contained it. Prompt-time conditions render with their `guard`/`when`/`default` structure; compile-time conditions do not render at all — the selected branch's children are spliced in at the condition's order position.

### JIT step prompts

One per step with `inline = false` in the resolved tree, keyed by step name. Name uniqueness in the flat namespace is the key integrity guarantee — two workflows sharing a step share one prompt file. Content: the body verbatim, delimiter-wrapped, name in the wrapper. A step referenced only from pruned branches emits nothing.

### Launch metadata

One `launch.toml` per module, one `[workflow.<name>]` section per workflow declaration: `name`, `kind`, `description`, and the typed `params` grouped per workflow. Param-free of values — it is the surface the caller reads before choosing them.

Delimiter convention, fixed by this design as the compiler↔runtime contract:

```
<!-- qtm:block:ingest -->
gather the diff and target specification
<!-- /qtm:block:ingest -->
```

## Static invariants

Errors block compile. Warnings print loudly on stderr and the compile continues — the resolver discipline: warn, never drop.

| Failure mode killed                | Invariant (stage)                                                                                                                                  |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| split-file truth                   | module identity, file ≡ dir (Load)                                                                                                                 |
| lookup mismatch                    | name uniqueness across kinds (Merge)                                                                                                               |
| orphaned declarations, dead wiring | every `in` resolves; every chain terminates at a `workflow` or errors (Resolve)                                                                    |
| form confusion                     | guard/match exclusivity; `when` phase matches its condition; `default` only under selecting; exactly one `default` per selecting condition (Check) |
| cycle nesting                      | no `cycle` with a `cycle` ancestor at any depth in the resolved tree (Check)                                                                       |
| ambiguous precedence               | `order` unique per parent; emit normalizes (Check/Emit)                                                                                            |
| missing instructions at flight     | every `step` has a `body` — the grammar's fail-loudly moved to compile time (Check)                                                                |
| spin                               | `cycle` carries `until`, `each`, or both (Check)                                                                                                   |
| silent fallthrough                 | selecting conditions require `default` (Check)                                                                                                     |
| param typos                        | `match` keys name declared `param`s of the owning workflow; enum values within `values` (Check)                                                    |
| untyped boundary                   | `workflow` carries `kind` and `description`; `param` types valid; `default` within `values` (Check)                                                |
| charter skeleton                   | `persona` and `objective` present (Check)                                                                                                          |
| import breakage                    | path resolves; `use` symbols exist; import graph acyclic (Resolve/Check)                                                                           |
| mode mismatch                      | params fill from `default` or compile errors; leap keys outside declarations error (Match)                                                         |
| future-step leakage                | JIT artifact split (Emit)                                                                                                                          |

Warnings:

- A declared `param` never referenced by any `match` does nothing — warn.
- `cmds.toml` section keys are step-addressed; a section naming no step symbol warns (promotion to error once authors migrate).

## Symbol table and tooling

The flat table is the whole LSP substrate: name → kind, file, span, attributes, body span, reference sites (`in` lists, `use` lists, `match` keys).

- Hover: kind, name, attribute summary, first body line.
- Go-to-definition: reference site → declaration, one table lookup.
- Rename: one symbol, no shadowing, no scopes; rewrite the declaration and every reference site. Cross-module rename via importing modules' `use` lists — greppable by construction.
- Diagnostics: stages 1–5 are all a live session needs; parse, resolve, and check run per keystroke without params.

## Settled

- One flat namespace per module; `kind "name" {}` declarations; `in` edges instead of lexical nesting; `in` may be a list.
- Four-cell condition matrix: form (guarding/selecting) × phase (compile-time `match` / prompt-time `guard`). Never mixed; both selecting forms require `default`.
- Module = single `.qtm` file or directory of `*.qtm`; both present is an ambiguity error; siblings ride untouched.
- Imports: required `use` list, non-transitive, acyclic, collision = rename yours.
- Seven named stages; `describe` (1–5) for launch metadata, `compile` (1–7) for charter + prompts.
- Three artifacts: charter with empty-tag non-inline steps, JIT prompts keyed by step name, `launch.toml` with typed params.
- Delimiter wrapping `<!-- qtm:block:NAME -->` is the compiler↔runtime contract.
- Bodies are literal prose; no interpolation anywhere; `match` is exact equality only.

## Open

- The delimiter sigils are fixed here as a draft contract; the runtime integration may renegotiate the syntax, not the existence, of named wrappers.
- A many-workflow module composes with the routine-strict probes resolver only at module level; per-workflow probes inside one module need a resolver extension, out of scope.
- Compile staging: whether `compile` runs per leap or is cached by param key is the runtime's decision; the artifacts are a pure function of (module, params).
- The worked example is param-free by constraint — it compiles the grammar's unified example only, so `match`/`param` paths are specified above but not exercised end-to-end there.
- Cross-module rename is specified as greppable, not designed.

## References

- docs/261210-01-control-grammer/01-spec.md — the control grammar and the unified example
- docs/261215-02-cmds-tools-dir/ — module roots, cmds tables, config path tokens
- docs/261214-02-loop-eval/ — probes resolver, flight-invisibility by extension, strict schemas
- docs/261222-01-qtm-dsl/reports/run-2/01-compiler-design-example/ — the worked example
