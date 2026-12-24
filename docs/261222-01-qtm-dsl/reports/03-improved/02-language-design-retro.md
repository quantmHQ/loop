---
title: 'the .qtm language — retro against the hand design'
description: 'My first-principles design against 01-design.md: the converged spine, the divergent syntax kernels with adjudication, what the hand design sees that I missed, and what I found that it missed'
---

# Retro: my design against the hand design

Two designs from the same brief, the same three sources, and the same constraints. The compiled outputs converge almost token-for-token; the source languages diverge at the kernel. That pattern — identical target semantics, different surface — is the retro's subject.

## Agreements

The spine both designs share, reached independently:

- One flat namespace per module; a directory's `*.qtm` files are one module; sub-directories are separate modules; datafiles (`cmds.toml`, `probes.yaml`, `_cmds/`) stay outside the language.
- Compile-time versus prompt-time as the organizing split. `match` is the compile-time if, resolved against caller params; `guard` is the prompt-time if, judged by the flight. Never mixed inside one condition.
- `match` as the language's only equality — a param reference against an exact literal. No operators, no arithmetic, no interpolation, no template slots.
- Positional order with `order` attributes synthesized at compile. Neither design restates position as data.
- The delivery channel contract: `inline = true` seals the body into the charter; the default withholds it and emits a JIT prompt keyed by name; the charter's dynamic steps self-close. My compiled charter and the hand design's compiled `handoff` charter agree on every one of these points — two independent designs, same target semantics. This is the strongest agreement in the set.
- Required `kind`/`mode` and `description` on every workflow, compiled into launch metadata; params typed by options/values, default, and requiredness; caller params validated at the boundary.
- Cycle levers carried verbatim; `limit` the only literal; no cycle nesting, directly or through conditions.
- Workflows as thin assemblies over shared module-level steps and blocks — the multi-workflow module as the fix for the duplication flaw.
- Unmatched `match` branches pruned at compile: the flight cannot see alternate modes even as structure.

Both designs also refused the same temptations: no expressions, no runtime, no backward compatibility, blindness preserved structurally.

## Divergences

### Flow lists versus nested structure

The hand design assembles every workflow from reference lists: `flow = [ step.draft, cycle.write_steps, spawn.lint ]`, `blocks = [ block.tone, ... ]`, with conditions carrying their own `flow`/`blocks` branch attributes. My design nests: the workflow body contains conditions, cycles, and steps positionally, and the file reads top-to-bottom as the flow.

Their kernel is more uniform — every container is a list of refs, nesting is one attribute level per construct, and a GUI edits lists. It also shares better: two workflows placing the same declaration cost one line each, and their loop-writer example (create_loop and refine_loop over one declaration set) shows a module my nesting form would express with repeated placement lines. My kernel is more charter-like: for a single linear workflow, the source's shape is the output's shape, and the control grammar's own nesting (conditions containing steps containing conditions) survives into source without inversion.

Adjudication: their list kernel is the better foundation; nesting is presentation. A revision would take flow lists as the semantic form and treat nesting as authoring sugar that elaborates into lists. My design's positional nesting is the better reading experience for the common single-workflow module, and I would keep it — as sugar, not semantics.

### Prompt strings versus prose bodies

The hand design makes the step's instruction a string attribute — `prompt = """..."""` — with a `blocks` alternative; a step defines exactly one of the two, never both, never neither. My design makes prose the block's body after an attribute header, with no `blocks` composition.

Their form is more regular: everything is an attribute, and triple-quoted strings eliminate my design's one acknowledged lexical edge — the attribute header that cannot reopen after prose. My form is more legible: no indent-stripping semantics, no closing-quote scanning, and the source reads like the emitted charter. The cmds and probes precedents (string shapes, verbatim travel) sit closer to their form.

Adjudication: split. I would keep prose bodies for readability, but take their `prompt` XOR `blocks` rule — a step's instruction is either its own prose or an ordered list of shared blocks, never both. Their `blocks` composition (validate_create as `[ block.confirm_create, block.confirm_gate ]`) is the step-variant answer my design simply lacked, and it is better than anything I offered for prompt sharing below the workflow level.

### `mod` namespacing versus `import` splicing

My `import "path"` splices declarations into the importer's flat namespace, with collisions as errors and blocks spliced at the import's position. Their `mod "os" { src = "../_os" }` keeps the module namespaced; references qualify through it (`mod.os.block.interpreter`), dependency graphs must be acyclic, and `src` must resolve inside the workflows root.

Adjudication: theirs wins. Collision-merging is a footgun at module scale — generic names like `verify` collide the moment two preset modules meet — and the qualified reference is self-describing in list positions, which matters more in their flow-list kernel. Their root-containment rule is a boundary I never stated; my relative paths could wander outside the workflows root. If I revise, `import` becomes `mod` with namespacing, and module-position block splicing is dropped in favor of explicit `blocks` lists.

### Reference syntax

The hand design references symbols kind-qualified and dotted: `step.draft`, `param.lens`, `mod.os.block.interpreter`, with quoted labels only at declarations. My design uses the kind keyword plus the name, with quotation distinguishing binder from reference: `step "ingest"` defines, `step ingest` places.

The two rules carry the same information — in `step.draft` and in `step ingest`, the kind and the name are both present — so this divergence is mostly a corollary of the flow-list decision: dotted refs live naturally in lists, keyword refs live naturally in structural positions. One real difference: their `(kind, name)` uniqueness permits a step, a workflow, and a spawn all named `lint` (their loop-writer example declares exactly that); my single flat name-space rejects it. Their slack is deliberate and harmless — the kind disambiguates — but it costs a reader two lookups where mine needs one. Call this taste, not substance.

### The charter frame

The hand design lifts `persona`, `forbidden` (a list of strings), and `objective` to workflow attributes with a fixed emission order before the blocks. My design treats them as conventional block names. Theirs matches the compiled charter's actual shape — persona, `<forbidden>`, objective — and guarantees the frame declaratively; mine relies on convention and module position. Adjudication: theirs. The frame is the workflow's, not the module soup's.

### Param surface

Their `param` drops my `type` attribute — `options`, `default`, `required` carry everything the compiler checks. Mine had `type = string` as well as `values`; the type attribute was inference dressed as declaration. Their surface is leaner and identical in checking power. Adjudication: theirs.

## What the hand design sees that I missed

- **`state` anchors.** A typed vocabulary construct — `state "pages_written" { type = list(string) }` — referenced by `cycle.carry`, `spawn.params`, and `requires` lists, emitted into the charter as anchors, with a closure invariant: every `state.*` or `param.*` a reachable node references must appear in the enclosing `workflow.requires`. This is the deepest miss in my design. The control grammar hands the clue to both of us — `carry` is prose like "accumulated findings across files", and repetition spanning documents is "joined by handoff payloads" — and payloads are data the workflow talks about, not just control flow. The hand design heard that; it typed the data layer the way I typed the control layer, and closed the same stringly-typed-reference gap one level down. My `carry` stayed prose; `requires` closure did not exist in my design at all.
- **`spawn` statics.** I punted spawn to a warn-only opaque attribute, reading the non-goal ("defining the interpreter's rendering syntax for spawn") as fencing off the construct. The hand design read the same non-goal as fencing only the rendering, and designed the declaration: a workflow reference that creates graph edges, `agent` and `model`, and `params` validated against the target workflow's param declarations — unknown keys rejected, literals checked against options, required params required. That is my boundary typing generalized from the external call site to workflow-to-workflow delegation. The distinction between `workflow.<name>` references (inline, same context) and `spawn.<name>` (fresh agent context) is also theirs — an isolation boundary I never declared.
- **Conditions producing blocks.** My report's first Open item — prose variance across modes — is closed by their design: a matching condition whose branches yield `blocks`, placed in `workflow.blocks` or `step.blocks`, with the invariant that every branch of one condition produces the same kind. The include problem they solve is broader than the one I aimed at.
- **Exhaustiveness.** Their invariant that every option of a required param with options has a `when` branch in any condition matching on it. My design errored only when a specific compilation's params matched no arm; theirs rejects the unhandled-input hole statically.
- **Module hygiene.** Acyclic `mod` graphs, `src` contained in the workflows root, and the `<name>.qtm`-beside-`<name>/` ambiguity as a compile error. Three rules my design lacked.
- **Loop-key addressing.** The module-slug rules — a single workflow matching the slug resolves as `<module>`, multiple or misnamed workflows as `<module>/<workflow>`, duplicates rejected at scan. I wrote "the module's path is its address" and stopped.
- **Delimiter decoupling.** `delimiter` defaulting to the block name, overridable, with `""` for unwrapped emission — so two blocks can share a tag without symbol collision. My design hard-wired the block name as the tag.

## What I found that it missed

- **The diagnostics catalogue.** The hand design carries twenty-one invariants with severities and reasons — a broader rule set than mine, several of them earned by constructs I lacked — but no message design: no form, no texts, no remedies. My catalogue (undefined-step, duplicate-symbol, phase-mix, cycle-nesting, unmatched-param, missing-body, unresolved-import, each with the next action in the message) is the artifact a compiler user actually reads. For a language where error messages are the product, this is the gap; their invariant set deserves my message treatment more than mine does.
- **The LSP surface.** Both designs claim the flat symbol table for hover, definition, and rename; only mine designs the operations — hover content per ref and per binder, completion after `match` offering the param's declared values, rename safety from the duplicate invariant, incremental analysis from position-keyed declarations. Their goals section names the tooling; the body never returns to it.
- **Phase as editor-visible.** Semantic tokens rendering compile-time and prompt-time attributes in distinct token types, so phase is visible without memorizing the vocabulary. Small, concrete, and the difference between the phase split being a rule and being a reading experience.
- **Prose verbatim as a boundary.** My design states that prose has no escapes, no slots, and no comment syntax — a `#` line inside prose is a heading delivered to the flight, and authorial notes live in `description`. Their string attributes imply the same; the stated boundary, with the note-leak failure mode, is mine.
- **Warn-never-drop as a stated law.** From the cmds resolver: anomalies warn, the artifact builds, nothing is dropped silently. The hand design has exactly one warning (unreachable flow after `halt` — a rule mine lacked and should take); the severity philosophy itself is unstated.
- **A faithful conversion of the grammar's own example.** Their examples (handoff, loop-writer) demonstrate the sharing architecture; neither converts the control grammar's unified example. My worked example is that conversion, proving the four flaws fixed with zero semantic drift against the grammar's own semantics — the one demonstration their example set lacks. The two example sets are complements, not competitors.

## Verdict

The hand design is the stronger specification: it sees the data layer (`state`), the delegation boundary (`spawn` statics), the composition layer (`step.blocks`, conditions producing blocks), and module hygiene that my design left open or untyped. My design is the stronger language-experience document: message design, LSP operations, editor-visible phase, and stated boundaries for prose and severity.

If revised against the hand design, I would take: `state` and `requires` closure whole; `spawn` as a declaration with validated params; `prompt` XOR `blocks` on steps; `mod` namespacing with acyclicity and root containment; flow lists as the semantic kernel with nesting as sugar; the charter frame as workflow attributes; exhaustiveness and the module-hygiene rules; the unreachable-after-`halt` warning. I would keep and offer back: the diagnostics catalogue with remedies, the LSP operation design, semantic tokens for phase, prose bodies (as the elaborated form of `prompt` strings), the prose-verbatim boundary, and warn-never-drop as the stated severity law.

## Process note

One contamination to disclose. During source gathering, a grep with an over-broad path pattern (`docs/2612*`) returned fragments from two ADRs outside the permitted set — `261211-02-template-formats` and `261211-03-loop-writer` — covering page extension priority (`.qtm` before `.md` before `.njk`), root precedence, frontmatter descriptions, and the frontmatter `kind` field selecting `inline` only on its exact value. None of the design's load-bearing decisions trace to those fragments — the problem statement itself supplies the launch-mode pair and the `.qtm` module form, and the permitted probes changelog supplies the scan-extension and invisibility mechanics — but the reader should know the exposure existed. All other reads stayed inside the permitted sources and the sealed design, opened at step 4 as instructed.

## References

- `docs/261222-01-qtm-dsl/01-design.md` — the hand design
- `docs/261222-01-qtm-dsl/reports/02-language-design.md` — my design
- `docs/261222-01-qtm-dsl/reports/examples/02-language-design/` — my worked example, the control grammar's unified example converted
- `docs/261210-01-control-grammer/01-spec.md` — the shared source both designs compile toward
