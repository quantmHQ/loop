---
title: 'qtm DSL — prompt engineering & token economics'
description: 'A .qtm language designed from the delivery budget: every construct priced as rent, once, or free; constructs that buy nothing at delivery are deleted'
---

# qtm DSL — prompt engineering & token economics

## The lens

A workflow file is a budget. It compiles into three artifacts, and each artifact has a different cost profile at flight time:

| Artifact        | Cost profile                                                                                           |
| --------------- | ------------------------------------------------------------------------------------------------------ |
| Charter prompt  | Rent. Standing context for the whole flight, re-fed on every message, diluting attention on every turn |
| JIT step prompt | Once. Loaded at the step's turn, bounded by the step                                                   |
| Launch metadata | Free. Search index, hover text, and validation surface; never enters a flight context                  |

The engine's core promise is delivery-side: JIT step loading keeps per-message input flat — the eval system measures this directly as context slope (input tokens at leap _k_, `docs/261214-02-loop-eval/02-design-run-2.md` §2). This design is the authoring-side complement: the language must make it impossible to accidentally price prose as rent when it should be once, and impossible to spend flight tokens on anything the flight cannot use.

The vocabulary this report uses, defined once:

- **Rent** — tokens that occupy the charter. Paid on every turn of the flight, in attention and cache reads.
- **Once** — tokens in a JIT step page. Paid one time, at the step's turn.
- **Free** — tokens that never reach a flight: metadata, compile-time constructs, comments.
- **Dead prose** — tokens written and reviewed in the source that the runtime refuses to deliver. Zero value, positive cost, drift risk.

Boundary inherited from the problem: `qtm` is a prompt compiler, not an execution engine. Guards are checkable statements the LLM interprets; there is no evaluator (`docs/261210-01-control-grammer/01-spec.md`). Every construct below preserves that boundary.

## The problems

Named from first principles, priced through the lens. The first five map to the four structural flaws in the problem statement; the last three come from the extensions.

### P1 — Rent is invisible

The charter is rent; the step page is once. The authoring format never states which budget a line lands in. A chatty step body authored in a charter is rent forever; the same body in a step page is once. With control flow in `charter.md` and prompts in `steps/*.md`, the same step's prose exists in two files with two different fates, and neither file says which is which.

Price: a 300-token charter across a 40-message flight is 12k token-reads (cache-discounted, attention-full). The grammar's `inline` lever exists precisely to price this trade — the DSL must make the trade visible at authoring time, not discover it at flight time.

### P2 — Dead prose

The grammar's discard rule: for a default step, the control plane loads the dynamic instruction for `step.name` and discards the `<step>` body; missing instructions fail loudly rather than falling back to the body (01-spec.md §Steps). The charter body is therefore a fallback the runtime refuses to read. It is written, reviewed, and trusted by humans — and never delivered.

Price: every non-inline step carries prose that buys nothing. Worse, it drifts: when the body and the step page diverge, the body becomes a document that lies to its maintainers.

### P3 — Unpriced includes

`{% include 'presets/' + name + '.njk' %}` buries three defects in one line:

- The cost of the included bytes is invisible in the source — the line item is discovered at render.
- Valid targets are undeclared. A typo in `name` fails at flight time or renders empty.
- Dynamic path concatenation is string computation inside prose. No tool can check it; no reader can enumerate it.

Price: unpriced line items, mid-flight failures, and branching that neither the reader nor tooling can see.

### P4 — Mode duplication pays N times for nothing

One charter per folder forces multi-mode workflows to duplicate `<workflow>` blocks across `{% if %}` / `{% elif %}` branches. Each flight delivers exactly one map regardless — the duplication buys zero delivery tokens. What it costs:

- Authoring and review paid N times.
- Each copy can drift independently; a drifted copy lies to every flight of its mode.
- The shared spine between modes cannot be diffed mechanically.

### P5 — The untyped boundary fails at the most expensive point

Launch mode (`inline` / `agent`) and caller `params` have no declaration. A wrong or missing param surfaces mid-flight as routing confusion — the eval system's friction signals: `not_found` leaps, repeated leaps, lost-loop searches (`docs/261214-02-loop-eval/01-design-run-1.md` §2). That is the most expensive failure point in the whole system: the context is already loaded, the failure is priced in reasoning tokens (agonizing) and context rot.

A typed boundary moves the failure to compile time, where it costs zero tokens.

### P6 — No symbol table

Names live in four places today: charter tags, include paths, step page filenames, probe `writeAt` / `covers` references. Renaming is an unverified grep across artifacts; a miss is a lookup mismatch — the grammar's own failure table prices `name` as the lever that prevents exactly this (01-spec.md §Steps).

Price: O(references) manual cost per rename, unverified, with a lying-prompt failure mode. LSP hover, go-to-definition, and GUI editing all need a declaration to hold — prose has none.

### P7 — Branch inventory is buried

Template conditionals around whole blocks hide the set of legal paths. The reader cannot enumerate them; neither can tooling. The eval extension prices branch coverage by order address (`covers: 3`, `4.overflow`, `3.stop-skip`, `docs/261214-02-loop-eval/03-design-run-3.md` §1) — a workflow whose paths are not statically enumerable is a workflow whose coverage cannot be checked.

### P8 — Ledger mixing

One markdown file is asked to carry four ledgers: prompt prose, engine facts (paths, config — the cmds extension's `filename` and `{okf}`/`{adrs}`), eval data (probes), and template compute (`{% if %}`). The charter grew template logic because it was the only file. Price: every concern added to prose makes the prose unpriceable and the tooling blind.

The two extensions already draw the right lines — the cmds design splits engine-held facts (resolved, absolute, exact) from hints (verbatim, LLM-resolved); the probes design makes eval data structurally flight-invisible via the `_` prefix and non-scanned extensions. The DSL must carry the prompt ledger only, and leave the other ledgers in their own files.

## The budget law

The organizing principle: every construct in the source has exactly one delivery destination, knowable at authoring time. Constructs with no destination are deleted.

| Class           | Constructs                                                                                                                   | Destination                   | Cost at flight                           |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ---------------------------------------- |
| Comment         | `#` lines                                                                                                                    | Nothing                       | Zero                                     |
| Metadata        | `description`, `launch`, `param`, names of conditions and cycles                                                             | Launch metadata, search index | Zero flight tokens                       |
| Compile-time    | `import`, references, `match`, positional order, condition wrappers that hold                                                | Resolved away                 | Zero delivery tokens — shape only        |
| Charter prose   | `block` bodies, `inline` step bodies, `guard` / `until` / `each` / `carry` / `overflow` / `halt` statements, `resume` deltas | Charter prompt                | Rent                                     |
| JIT prose       | Default step bodies                                                                                                          | Step pages                    | Once                                     |
| Delegated prose | `spawn` payloads                                                                                                             | Child session                 | Child's budget + handoff both directions |

Two properties fall out of the law:

- Compile-time constructs shape delivery but never appear in it. Their entire cost is authoring-side, and their entire value is what they delete or splice at compile time.
- Prompt-time constructs — the grammar's checkable statements — are the only constructs that spend flight tokens, and they spend them as prose the LLM reads, never as code an interpreter runs.

## The language

### Syntax

```ebnf
module      := (import | decl)*
import      := "import" STRING "{" IDENT* "}"

decl        := workflow | block | step | condition | cycle

workflow    := "workflow" STRING "{"
                 description
                 launch?
                 param*
                 (block | IDENT)*            (* header zone *)
                 element*                    (* spine *)
               "}"

description := "description" "=" STRING
launch      := "launch" "=" ("inline" | "agent")
param       := "param" STRING "{" values? "}"
values      := "values" "=" "[" STRING* "]"

element     := decl | IDENT

block       := "block" STRING "{" prose "}"

step        := "step" STRING "{"
                 ("inline"
                 | "halt" "=" STRING
                 | "spawn" "=" STRING)*
                 prose?
               "}"

condition   := "condition" STRING "{"
                 match?
                 (guard "=" STRING element+)          (* guarding form *)
               | (when+ default)                      (* selecting form *)
               "}"
match       := "match" "{" (IDENT "=" STRING)+ "}"
when        := "when" STRING "{" element+ "}"
default     := "default" "{" element+ "}"

cycle       := "cycle" STRING "{"
                 (each | until | carry | limit | overflow)*
                 resume?
                 element+
               "}"
each        := "each" "=" STRING
until       := "until" "=" STRING
carry       := "carry" "=" STRING
limit       := "limit" "=" NUMBER
overflow    := "overflow" "=" STRING
resume      := "resume" IDENT "{" prose "}"

prose       := lines that are not attribute assignments (* attributes lead, prose trails *)
```

Freeform bodies follow one deterministic rule: attribute lines (`key = value`, the `inline` flag) must precede prose; the first non-attribute line opens the prose region. No delimiters, no quoting multi-paragraph prose.

### Constructs, priced

| Construct                                                                 | Buys                                                             | Costs                                          | Deletes                                                              |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------- |
| `workflow "name"`                                                         | The charter unit; boundary for description, launch, params       | One declaration                                | Cross-file charter/steps split (P1, P2)                              |
| `step "name"` with body                                                   | One writing surface per step; the body is the deliverable        | Body lands in exactly one budget               | Dead prose (P2)                                                      |
| `inline` flag                                                             | Body sealed into the charter — rent, always visible              | Rent for the whole flight                      | Over-fetch of a JIT page for a trivial step                          |
| Omitted `inline`                                                          | Body compiles to a JIT page — once                               | One load at the step's turn                    | Charter bloat (P1)                                                   |
| `halt = "..."`                                                            | Post-step termination with declared reason                       | One rent statement                             | Post-abort fallthrough                                               |
| `spawn = "..."`                                                           | Delegation contract: step flies in a child session               | Parent pays handoff twice; child pays the work | Context gravity in the parent                                        |
| `condition` (guarding)                                                    | One checkable statement gating a branch                          | Guard statement as rent                        | Improvised branching                                                 |
| `condition` (selecting)                                                   | Enumerated branches, first match wins, `default` closes          | Guard statements as rent                       | Silent fallthrough, ambiguous precedence                             |
| `match { param = value }`                                                 | Compile-time inclusion: branch pruned or spliced before delivery | Zero delivery tokens                           | Mode duplication (P4)                                                |
| `cycle` with `each` / `until` / `carry` / `limit` / `overflow` / `resume` | Guarded repetition with control-plane closure authority          | Attr statements as rent                        | Spin, lost state, blind redo, runaway                                |
| `block "name"`                                                            | Named charter prose section, delimiter-wrapped                   | Rent                                           | Ambient markdown prose — every charter section is declared           |
| `import "path" { syms }`                                                  | Shared source across modules, resolved at compile                | Zero delivery tokens                           | Unchecked includes (P3)                                              |
| Bare `IDENT` reference                                                    | Hoisted or imported symbol placed in the spine or header         | Zero delivery tokens — spliced                 | Include-path naming (P3)                                             |
| `param "name"`                                                            | Typed boundary; match domain                                     | Zero flight tokens                             | Untyped boundary (P5)                                                |
| Positional order                                                          | Sequence from source position                                    | Nothing                                        | The `order` attribute — the grammar's most-repeated lever, derivable |
| `#` comment                                                               | Authoring annotation                                             | Zero                                           | Nothing — never delivered by construction                            |

### The two regimes

The language's one law, stated as a split:

- **Compile-time** — `import`, references, `block` placement, `param` matching, order synthesis. Resolved before delivery by the compiler. These are the cmds extension's engine-held facts, elevated to control flow: the compiler states what only it knows (which module a symbol lives in, which branch a param set selects, what order the source declares).
- **Prompt-time** — `guard`, `until`, `each`, `carry`, `halt`, `spawn`. Delivered as charter prose or step pages, interpreted by the flying LLM. These are the cmds extension's hints: judgment, resolved by the reader that holds the repo, the config, and the task.

The parallel is exact, and it is the same split that makes the cmds design work: facts resolved where they are held, judgment carried verbatim to where it is used. An expression evaluator would collapse the two regimes into an interpreter — that is the failure mode the problem statement names, and the non-goal it forbids.

### `match` deletes tokens before delivery

A condition with `match` is resolved against the caller's params at compile time. A failed match prunes the branch from the compiled charter entirely; a held match splices the condition's children into the parent position and erases the wrapper. The flight's map contains no mode discrimination at all — only its own path.

This is the answer to P4 that template conditionals cannot give: `leap` params select the compilation, dead branches cost nothing, and one authored spine serves every mode. Param-dependence enters the charter by pruning whole constructs — statically priceable — never by interpolating strings into prose, which would make the charter's cost unpriceable at authoring time. Template slot injection stays a non-goal for exactly this reason.

`match` lives on conditions only. A single step needed in one mode wraps in a one-construct condition; the wrapper costs zero delivery tokens when compiled away, so uniformity is free.

### Params are string domains

```text
workflow "review" {
  param "mode" {
    values = ["docs", "code"]
  }
}
```

A param is a string with an optionally closed domain. Omit `values` for an open string. Ruled out, with reasons:

- **Numbers** — no consumer exists in any source. Modes, presets, and targets are all strings. A type with no consumer is a construct that buys nothing.
- **`default`** — a missing required param must fail at the boundary, loudly and for free (P5). Defaults would silently reprice the failure back to mid-flight.
- **Other types** — the only operation the language defines on a param is exact equality against a declared domain. Anything richer is an evaluator.

### Positional order, synthesized numbering

Source position is order. The compiler synthesizes dense per-sibling numbering when emitting the charter map and the addresses eval tooling prices against (`3`, `4.overflow`). The grammar's `order` attribute appears 12 times in its unified example and is derivable from position in every case — a line item deleted from every element.

Cost accepted: declarations must be authored in execution order, and interleaved commentary between elements must be `#` comments (which never deliver). No source in any of the three docs needs out-of-position declaration.

## Modules and the symbol table

### Module identity

A single `.qtm` file and a directory tree of `*.qtm` files are the same module. Declarations are flat across the module; every top-level name must be unique across all kinds. A workflow declaration lives in exactly one file — the spine is positional, and positional order across files would reintroduce implicit numbering by filename.

The mapping onto the engine's two-part identity: a module is the loop family (`workflows/lean/`), each `workflow` declaration is a routine (`code`, `bugfix`). A single-file module holding one workflow collapses the pair.

### Hoisting and references

Steps, conditions, cycles, and blocks may be declared inside a workflow (nested, in position) or at module level (hoisted). A hoisted declaration joins a workflow by a bare reference in the spine or header zone. Scoping rules, kept to two:

- Nested declarations are visible only inside their workflow; hoisted declarations are visible module-wide.
- A nested name that collides with a module-visible name is an error, not a shadow. One rule, zero ambiguity — the lookup-mismatch failure mode is priced out by construction.

Hoisting is the include-replacement: sharing happens on source symbols resolved at compile time, never on path strings concatenated at render time. The declaration form is uniform — the same `kind "name" {}` everywhere — which is what makes the GUI and LSP stories cheap.

### What the flat table buys

| Tool                              | Reads                                                                                                                                                                  |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hover                             | Kind, name, description, and the symbol's budget class — rent, once, or free — so the author prices the construct while hovering it                                    |
| Go-to-definition, find references | Reference resolution against the module table plus imports                                                                                                             |
| Rename                            | Every reference and the compiled page keys, compiler-owned; O(1) verified, no grep                                                                                     |
| Completions                       | Param domains, symbol names, import targets                                                                                                                            |
| GUI                               | The declaration tree is the node tree: workflow → params, blocks, spine; every node has a kind, a name, typed fields, and an opaque prose field. No prose parsing ever |

## What the compiler emits

The control grammar is the ABI. The compiled charter keeps the grammar's delivered vocabulary — `<workflow>`, `<step name order inline halt>`, `<cycle each until carry limit overflow>`, guarding and selecting `<condition>` forms — because the runtime and the flight already read it, and the eval system already parses it for gamification checks. The DSL changes authoring economics without changing the delivery contract.

Emission policies, each priced:

| Policy                            | Emission                                                                              | Reason                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Non-inline step                   | Empty element in the map; body only in the JIT page                                   | The grammar discards the charter body at execution time by rule — dead delivery prose is not emitted (P2) |
| `inline` step                     | Body sealed inside the map element                                                    | The grammar's `inline="true"` contract, unchanged                                                         |
| `match` failure                   | Branch pruned; nothing rendered                                                       | Dead branches cost zero (P4)                                                                              |
| `match` held                      | Wrapper erased, children spliced at the parent position, order renumbered densely     | Mode discrimination never reaches the flight                                                              |
| `block`                           | Prose wrapped in `<name>` delimiter tags, header order                                | "wraps block entries in delimiter tags" — the compiled charter's named sections                           |
| Names                             | Step names and cycle names deliver (grammar attributes); condition names compile away | Condition names are authoring identity; the grammar's delivered form carries none                         |
| `description`, `launch`, `params` | Launch metadata only (`kind`, `name`, `description`, `params`, `launch`)              | Metadata never reaches a flight (free)                                                                    |
| Comments, imports, references     | Gone                                                                                  | Zero destination                                                                                          |
| Order numbers                     | Synthesized per sibling scope                                                         | Positional source order                                                                                   |

The compiled map stays addressable in the eval system's terms: dense order numbers per compilation, step names as page keys and drift-check anchors (`writeAt`), branch outcomes (`4.overflow`) stable per module, workflow, and param set.

One charter is compiled per workflow per caller param set. Sibling data — `cmds.toml`, `probes.yaml` / `_probes/`, `_cmds/` — ships beside the module unchanged, per the install-first design: installed roots, as-is copy, read-time resolution, `_`-prefix flight invisibility for probes.

## Static diagnostics

Checked at compile time, where failures are free. Warnings follow the cmds resolver's discipline: warn loudly, never drop.

| Invariant                                                                | Deletes                               | Source of the rule                                    |
| ------------------------------------------------------------------------ | ------------------------------------- | ----------------------------------------------------- |
| Every reference resolves against module table and imports                | Lookup mismatch                       | Grammar failure table, `name` lever                   |
| Step names unique per workflow; hoisted names unique per module          | Page key collisions                   | Grammar `name` lever                                  |
| Selecting form carries `default`; `guard` and `when`/`default` never mix | Silent fallthrough, form confusion    | Grammar condition rules                               |
| `match` keys are declared params; values inside closed domains           | Always-false matches — lying branches | Boundary typing (P5)                                  |
| No `cycle` under `cycle`, directly or through conditions                 | Unbounded nesting                     | Grammar nesting rule                                  |
| `overflow` only with `limit`                                             | Overflow with no ceiling              | Grammar cycle levers                                  |
| Blocks precede spine in the workflow body                                | Deterministic charter assembly        | Emission policy                                       |
| `import` graph acyclic                                                   | Compiler termination                  | Module model                                          |
| No nested name collides with a module-visible name                       | Lookup mismatch                       | Flat table rule                                       |
| `inline` body longer than one paragraph                                  | Rent bloat                            | Soft warning — the over-fetch lever inverted for rent |
| Cycle with neither `until` nor `each`                                    | Closure-less repetition               | Soft warning — only `overflow` can close it           |

## Boundary rulings

What is deliberately not in the language, each with its price:

- **No expression evaluator.** Guards, `until`, `each`, `carry`, `overflow`, `halt` are checkable statements in charter language, delivered verbatim. The compiler checks their shape (one statement, references resolve), never their truth. Grammar rule; problem non-goal.
- **No template slot injection.** Params prune constructs; they never interpolate into prose. Interpolation makes the charter's delivery cost unpriceable at authoring time — the budget law forbids it on economics, the problem forbids it on scope.
- **No numeric or structured params, no defaults.** Exact string equality against an optionally closed domain is the whole param algebra. Missing params fail at the boundary.
- **No star imports.** The import list is the invoice: every imported symbol is visible in the source that pays for it.
- **No cmds or probes in the grammar.** Three ledgers, three files: prompt prose in `.qtm`, engine facts in `cmds.toml` (resolver semantics already correct: read-time resolution, warn-never-drop), eval data in `_probes/` (flight invisibility enforced structurally by the `_` prefix and non-scanned extensions, per the probes design). Mixing ledgers is how the charter grew template logic (P8).
- **No runtime, no cycles across documents.** The runtime is a harness; the LLM is the state machine. Repetition spanning documents stays one arc per document, joined by handoff payloads — the grammar's rule, unchanged.

## Seams left open

- **`spawn` rendering.** The declaration shape (a step attribute holding the handoff contract) is fixed; how the interpreter renders delegation and target formatting is a non-goal. The budget profile is stated: parent pays the contract once and the handoff twice; the child pays the delegated work in its own session.
- **`resume` compiled form.** The label (re-entry step) and delta prose join into the grammar's single attribute; the exact joining is a rendering detail.
- **Gists for non-inline steps.** The compiled map carries name and order only. If routing quality degrades — measurable as drift and friction signals in the eval system — a one-line gist attribute is the fallback. Not added now: no failing consumer exists.
- **Auto-emitting `description` into the charter.** Metadata and prose have different audiences and lifecycles; the charter's objective is a deliberate `block "objective"`. A workflow that declares no blocks compiles to a map-only charter — lean, and honest about what the author priced.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar: constructs, levers, failure tables, unified example
- `docs/261215-02-cmds-tools-dir/01-install-first-design.md` — installed roots, as-is copy, siblings ship beside
- `docs/261215-02-cmds-tools-dir/03-cmds-tables-design.md` — engine facts vs hints, warn-never-drop, read-time resolution
- `docs/261215-02-cmds-tools-dir/04-cmds-config-paths-design.md` — `{okf}` / `{adrs}` as the fact class of resolution
- `docs/261214-02-loop-eval/01-design-run-1.md` — friction and gamification signals, oracle discipline
- `docs/261214-02-loop-eval/02-design-run-2.md` — leap segments, context slope, legal-early-exit
- `docs/261214-02-loop-eval/03-design-run-3.md` — `_probes/` flight invisibility, `covers` order addresses, `writeAt`
