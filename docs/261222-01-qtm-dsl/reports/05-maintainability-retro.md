---
title: 'qtm dsl — maintainability retro'
description: 'Analysis of two independent designs for the .qtm control language — the source-locked maintainability design and the hand-authored specification — scored through the lens of the engineer who arrives two years late.'
---

# qtm dsl — maintainability retro

## What is being compared

Two designs of the same language, written against the same problem statement:

- Mine: `reports/05-maintainability.md` with the worked example at `reports/05-maintainability-example/code-review.qtm`, designed from the three given sources only — the control grammar spec, the cmds extension, the probe extension.
- Theirs: `01-design.md`, the hand-authored specification, with its own examples (`handoff.qtm`, the loop-writer module) and a compiled-output sketch.

One asymmetry to state before scoring anything: their examples reference content outside the three sources — `os.block.interpreter`, the `charter-linter` agent, the loop-writer's steps and forbidden lists — which this retro cannot verify and was not given. My design was source-locked by mandate; theirs reads as grounded in the live repo. My worked example was also mandate-locked to the grammar's unified example, while theirs wrote free examples. The comparisons below score design decisions, not knowledge bases or example mandates.

## Where the designs agree

Both designs land the same structural moves, which suggests the problem statement forced them:

- HCL-inspired `kind "name" {}` blocks, one flat namespace per module, file and directory modules identical, no file scoping.
- Position replaces the `order` attribute — theirs generates sequential `order` from `flow` list position, mine from block position. Manual renumbering dies in both.
- `match` prunes at compile time; `guard` instructs at prompt time. Neither mixes them on one selector.
- `prompt` is required on steps; missing instructions fail loudly.
- `inline = false` withholds step content from the charter and emits a JIT prompt; `inline = true` embeds it. Flight blindness is preserved in both.
- Cycles never nest, directly or through conditions.
- No expressions, no interpolation, no template slots anywhere.

## The forks

### One workflow or many

Theirs: a module declares multiple `workflow` blocks sharing steps, state, and blocks. The loop-writer module holds `create_loop`, `refine_loop`, and `lint` as three workflows; `spawn` references `workflow.lint` as a target. Goal two's "charter prompts" plural supports this reading, and the compilation model's "a charter prompt per `workflow`" states it outright — a phrase mine treated as per-launch output rather than per-declaration. Their reading is the more literal one.

The consequence: each mode is a separate launch entry with its own required `kind` and `description`, discoverable in `loops` search. Mine collapses modes into one entry parameterized by `match` branches — the frame is declared once, the modes differ by flow references.

The cost shows in their own example. `create_loop` and `refine_loop` carry identical four-item `forbidden` lists and identical four-block `blocks` lists, copy-pasted. Their charter frame — `persona`, `forbidden`, `objective` — is attributes on the workflow, not shareable symbols, so two modes with the same frame must duplicate it, and a frame edit lands twice or silently once. That is flaw three's failure mode surviving the fix: flow duplication is gone, frame duplication is not.

Mine has the mirror cost: a mode cannot carry its own description or kind, so modes that deserve separate launch surfaces have nowhere to put them.

Verdict: their model is the better base — it matches the given model's wording and gives modes real launch identity. The frame duplication is fixable inside their model by letting the fixed slots accept block references, which their design already half-possesses.

### Prose as symbols or prose as attributes

Theirs: `block` is the universal prose symbol — referenced from workflow `blocks` lists, from step `blocks` lists (a step's instruction is either `prompt` or an ordered block list), and from matched condition branches. A step like `validate_create` composes `block.confirm_create` + `block.confirm_gate`.

Mine: prose is an attribute of its carrier. Steps carry `prompt`; blocks carry `text` or `entry` children. A step's instruction is always one text in one place.

The fork is the maintainability lens in one decision. Their choice deduplicates prose — the shared confirmation gate is written once and drifts never. Mine keeps locality — the reader of a step reads its whole instruction without jumps, which is the grammar's own rule: `inline="true"` means the body _is_ the complete instruction.

Their failure-mode table names the real hazard mine accepted: repeated rules drifting across step variants. Mine names the hazard theirs accepted: an instruction assembled from symbols is only visible as a list of names until you follow each one. Their design softens the cost — the assembly list is declared in the step, and the jumps are LSP-cheap — while my design leaves the drift cost with no mitigation at all.

Verdict: theirs wins. Composition with declared assembly is checkable; duplication is only lamentable.

### Typed state versus charter language

Theirs: a `state` construct with HCL-style type expressions (`list(string)`), and `cycle.carry` as a required `state.*` reference. State symbols get hover, defaults, and type-checked defaults.

Mine: `carry` stays what the grammar declares — an optional charter-language statement, compiled into the map verbatim.

Two charges against theirs. First, required `carry` contradicts the grammar's minimality principle: "An instance omits what its flow cannot hit." A cycle that carries nothing must now invent a state symbol. Their own `limit` and `overflow` are required too, on the same ground — defensible as always-on runaway protection, but it is the grammar's discipline traded away, not extended. Second, the type has no consumer: the runtime is a non-goal, the LLM is the state machine, and the prompt renders the state's description, not its type. The typing decorates authoring and never executes.

The honest defense: carry contracts stated as prose drift in wording, and a named symbol gives the two-years-late reader one definition site. The honest counter: that reader also cannot check what `list(string)` claims about data that lives in an LLM's context.

Verdict: the symbol is worth keeping, the requiredness and the type system are not. Optional state, optional typed carry, charter language otherwise.

### The reference syntax

Theirs: one reference grammar everywhere — `step.draft`, `condition.preset`, `block.tone`, `state.pages_written`, `workflow.lint`, `spawn.lint`, `param.lens` — carried in `flow` and `blocks` list attributes. The whole control map is one list per scope.

Mine: references are nested blocks — `step "ingest"` inside a workflow body. No dotted reference form exists; the label is the reference.

Their form puts an entire workflow's map on a screen as a flat list, and one syntax covers flow wiring, prose composition, and spawn targets. Mine is more ceremony per reference and has no way to reference a declaration from an attribute at all, which is why my `match`, `cmd`, and `spawn` each grew a different shape.

Theirs brushes the expression-evaluator boundary — a dotted reference is a value position — but they hold the line: exact literal keys, no operators, references only.

Verdict: theirs. One reference form, lists over nesting, no expression grammar leaked.

### Spawn: flow element or step attribute

Theirs: `spawn "lint" { workflow = ..., agent = ..., model = ... }` is a named declaration referenced in `flow` lists. The delegation is a position in the control map, with a fresh-context boundary, an agent, and a model override. Their invariant table makes workflow graphs acyclic — spawn cycles cannot compile.

Mine: `spawn = "symbol"` is a step attribute. Thin by design — spawn appears in no source I was given, so I fixed only the reference and left semantics alone. The thinness has a hole my own invariant table does not cover: two workflows spawning each other compile fine.

Their design walks the no-go line precisely: the interpreter's _rendering_ of spawn is untouched, while the declaration, the isolation boundary, and the acyclicity check are designed. That is the braver and more useful reading of the mandate — goal four lists spawn among the instructions to place, and they placed it.

Verdict: theirs, and the acyclicity invariant is the single check I most clearly missed.

### The match shape and its invariant

Theirs: `match = param.lens` on the condition, `when "<value>"` branches keyed by literal value, `default` optional. One param per condition; conjunction composes by nesting.

Mine: `when` blocks carry `match { mode = "docs" }` blocks with per-attribute conjunction.

Their shape is cleaner — the param is named once, branches are keyed by the value, and the label slot is not overloaded. My conjunction-by-block-shape is extra mechanism their design gets from nesting instead.

Their invariant is the substantive difference: a required param with `options` must have every option covered by a matching condition — exhaustiveness, checked at every compile, param-independent. Mine checks that match values are declared, but an uncovered option surfaces only in the compile that carries that value. Theirs fails earlier and fails always.

Verdict: theirs on both counts.

## Source fidelity

The three sources were the design's given reality. What each design carried:

| Source                   | Mine                                                                                                                                                      | Theirs                                                                                                                                                                  |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| control grammar          | levers verbatim — `carry` optional, charter-language; "an instance omits what its flow cannot hit" preserved; unified example ported whole                | construct names kept; two-form conditions kept plus a third matching form; `carry`, `limit`, `overflow` made required — the grammar's minimality traded for boundedness |
| cmds extension           | `cmd` declarations inside steps; stage 03 discipline carried — hints verbatim, never drop, warn loudly; the name-match join made structural               | no mention — steps that run commands have no declaration site, and `_cmds/` has no home                                                                                 |
| probe extension          | probes structurally unreferenceable — no kind reaches `_probes/`; sidecar residency stated; flight-invisibility is a property the language cannot violate | no mention — nothing forbids probe leakage into prompts; nothing locates `_probes/`                                                                                     |
| install-first resolution | installed homes only, project wins; slug rules; sidecar residency per module form                                                                         | module scope stated, resolution roots unstated                                                                                                                          |

The cmds and probes rows are the substantive gap in theirs. Two of the three given sources have no landing in the design, and the probe absence is the sharper one: flight-invisibility is the constraint the engine exists to enforce, and their language leaves it to convention. My `cmd` construct is the one place mine is richer than theirs, and it is grounded in the one source theirs dropped.

## The documentation discipline

Two differences in how the designs carry themselves, both favoring theirs.

Their construct tables are failure-mode/lever pairs, the grammar's own documentation shape, so the reader inherits one discipline from spec to spec. Mine used plain invariant tables — checkable, but the failure-mode reasoning behind each check is gone.

They also show the compiled output: the charter with `<step name="references" order="2"/>` self-closing for JIT steps, the matched condition's block injected as `<preset>`. I refused to render anything, citing the compiler's out-of-scope boundary. Their sketch is the stronger document — it demonstrates blindness visibly (the self-closing step is the constraint, seen), and it validates the design end to end. The boundary survives it: it is an illustrative sketch, not a rendering specification.

## What I would take from theirs

- Multiple `workflow` blocks per module, with required `kind` and `description` — the literal reading of the given model.
- One dotted reference grammar, carried in list attributes, everywhere.
- `blocks` composition on steps, with the assembly declared in the step.
- `spawn` as a named flow element with agent and model, plus the acyclic-workflow-graph invariant.
- The exhaustiveness invariant — options covered by matching conditions.
- `param.required` and `param.description` over my implicit requiredness.
- The `delimiter` override on blocks, which solves same-tag collisions their preset example needs.
- Failure-mode/lever tables as the documentation shape.
- A compiled-output sketch in the design document.

## What I would keep of mine

- The `cmd` construct and stage 03's discipline — the cmds source must land somewhere, and the step is where.
- Probes as structurally unreferenceable, with sidecar residency — the probe source's constraint should be a property of the language, not a habit of its compiler.
- Grammar minimality: optional `carry`, optional levers, an instance omits what its flow cannot hit.
- Locality as the default: `prompt` primary, composition available but not mandatory.
- The unused-declaration and missing-`description` warnings — dead-code signals for the reader two years late, which their all-error invariant table omits.
- Module resolution roots and slug collision rules from the install-first source.

## Verdict

The two designs disagree on one root question and inherit everything else from it: is prose a first-class symbol or an attribute of the thing it instructs? Theirs says symbol — and the answer propagates into shared blocks, composable steps, typed state, dotted references, and a spawn that is a declaration. Mine says attribute — and the answer propagates into local prompts, charter-language levers, reference blocks, and a thin spawn.

Through the maintainability lens, their root answers the drift failure, which is the one that compounds silently over two years; my root answers the fragmentation failure, which is visible the moment it hurts and LSP-cheap to follow. The compounding one is worse. Their design is the better base.

The merged design I would actually fly: their skeleton — multi-workflow modules, one reference grammar, block composition, named spawn, exhaustiveness and acyclicity — with three of mine welded in: the `cmd` construct, the structural probe ban, and optional grammar levers. The frame-duplication their example still carries gets fixed inside their own model by letting the fixed charter slots accept block references.
