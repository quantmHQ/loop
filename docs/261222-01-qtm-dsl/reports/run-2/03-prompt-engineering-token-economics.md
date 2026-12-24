---
title: '.qtm module format — the workflow file as a token budget'
description: 'Design lens 03: every construct is a line item with a delivery address and an amortization schedule; resolution moves to compile time, judgment stays verbatim in the map, and line items that buy nothing at delivery are deleted'
---

# The .qtm module format, priced

A workflow file is a budget. Every construct in it is a line item with a delivery address (which compiled surface it lands on), a payer (router or flight), and an amortization schedule (per search, per turn, per entry, or never). This design prices the control grammar's constructs, deletes the line items that buy nothing at delivery, and adds four new ones — each carrying its price tag.

Sources: the control grammar (261210-01), the cmds extension (261215-02), the probe extension (261214-02). The worked example — the grammar's unified example compiled through this design — lives in the companion directory beside this report.

## The cost model

### Surfaces and payers

The compiler emits three surfaces. Each has a different reader and a different amortization:

| Surface         | Compiled from                                                                 | Read by                                                 | Paid when                         | Amortized over                      |
| --------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------- | ----------------------------------- |
| Launch metadata | kind, description, params                                                     | the routing session (`loops` search, `leap` validation) | per routing search, per leap call | every search over the index         |
| Charter prompt  | persona, `<forbidden>`, objective, charter-level blocks, the `<workflow>` map | the flight                                              | at charter leap                   | every subsequent turn of the flight |
| JIT step prompt | one page per `inline = false` step: body plus step-level blocks               | the flight                                              | at step entry                     | turns from entry to flight end      |

Boundary: the flight's per-message input is the measurable. "JIT loading should keep per-message input flat; rot makes it climb" (261214-02, design run 2 — context slope). A token placed in the charter is re-paid as input on every subsequent message. A token placed in a JIT page is re-paid only from its step's entry. A token in launch metadata is never paid by the flight.

### Amortization classes

Five classes. The design's first move is to push every construct as far down this list as it can go:

| Class      | Constructs                                                                                                             | Who pays                       |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| per-search | description, param names and values                                                                                    | router, at every `loops` query |
| per-turn   | persona, forbidden lines, objective, charter-level blocks, the whole map — guards, levers, inline bodies, halt reasons | flight                         |
| per-entry  | JIT step bodies, step-level blocks                                                                                     | flight, from entry on          |
| per-round  | carry contents (state, not prompt — context occupancy that grows with rounds)                                          | flight                         |
| never      | imports, unreferenced blocks, unselected match branches, derived orders                                                | nobody                         |

Choice: the two ends of the table are where the design lives. Constructs moved to "never" are free. Constructs in "per-turn" sit on the most expensive real estate in the system — every word of the map and the forbidden list is re-sent on every message of every flight.

### The occupancy arithmetic

The grammar's `inline` lever is a pricing decision, and it has arithmetic:

- inline cost = B × N — body tokens occupied from charter load (turn 0) through the flight's N turns.
- JIT cost = L + B × (N − k) — one leap overhead L (tool-call emission plus response wrapper, roughly 60–100 tokens) plus body tokens occupied from entry turn k.
- JIT wins iff B × k > L. Inline is earned only by bodies that are short and entered early.

One consequence the grammar's example does not price: an inline body inside a conditional branch is paid every turn even when the branch never runs. Inline in a branch is B × N paid for a path not taken; JIT in a branch costs zero when the path is not taken. Under the arithmetic, branch steps should be JIT unless the body is trivial and the branch near-certain.

A second consequence: a step re-entered every cycle round (record-finding in the unified example) re-pays the leap each round if the flight re-leaps the page — the eval design's friction signal. Short every-round bodies are the one honest defense of inline: it sidesteps the re-leap temptation at near-equal token cost.

Hypothesis (unvalidated): the token-optimal split is short bodies on steps entered in the first few turns inline; everything else JIT. The unified example's own inline choices (lint-docs, escalate-unreadable, record-finding, publish) are all sub-optimal under this formula — they price leap latency and always-visible behavior above input tokens. The DSL keeps `inline` an author lever and adds the arithmetic so the choice is priced, not habitual.

### Mechanical resolution and flight judgment

The cmds extension's split — "The engine states mechanical facts it already holds… hints are judgment, the flying LLM resolves them" (261215-02, stage 03) — generalizes into the language:

| Resolution                                                                          | Owner          | Cost                               |
| ----------------------------------------------------------------------------------- | -------------- | ---------------------------------- |
| Mechanical: symbol existence, param equality, branch selection, order derivation    | the compiler   | zero flight tokens                 |
| Judgment: guards, until closure, each iteration, carry maintenance, spawn decisions | the flying LLM | the statement verbatim, in the map |

The language separates them by keyword: `match` is compiler-side; `guard`, `until`, `each`, `carry`, `spawn` are flight-side. "Conditions in attributes are checkable statements in charter language, never expressions. There is no evaluator" (261210-01) — `match` is not an expression. It is exact equality against a declared enumeration, decidable without judgment, so it stays on the mechanical side of the line the grammar drew.

## The four flaws, priced

### The split charter

Control flow in `charter.md`, step prompts in `steps/*.md`. Price: the charter delivers `<step>` bodies the runtime discards — dead tokens re-paid every turn (the grammar's own failure table names the hazard: "chatty body overriding dynamic prompt"); the name-to-page match is prose-linted because nothing mechanical binds it; the reader pays a cross-file hop per step. Fix: bodies live in the step declaration; the compiler routes each to its priced surface. Non-inline bodies leave the charter — the dead line item is deleted — and the name-match becomes a compile invariant.

### Include-time branching

`{% include 'presets/' + name + '.njk' %}` resolves at render, unchecked. Price: a typo fails mid-flight — the "silent fallback on missing prompt" failure the grammar kills at the step level, alive at the include level — and the branch target is invisible to every static check. Fix: branch targets are symbol references, compile-checked (fail closed before any token is spent); `match` selects branches mechanically. "The grammar omits nothing. An instance omits what its flow cannot hit" (261210-01) — the compiled instance omits what its params select away, mechanically.

### One charter per folder

Multi-mode workflows duplicate the `<workflow>` map across `{% if %}`/`{% elif %}` branches. Price: N copies of the map to keep in sync, and the mode machinery lives in template syntax no reader can audit. Fix: one workflow; modes are `param` + `match` branches sharing the unbranched spine. Dedup by branch selection, not template copy.

### The undeclared boundary

Launch mode and caller parameters have no typed declaration. Price: `kind` sits in frontmatter as index payload rather than a typed lever; a misparam surfaces as a flight failure after tokens are spent. Fix: `kind` and `param` compile to launch metadata; the leap schema validates before the flight starts. A bad param fails at the router, at zero flight cost.

## The language

### Modules

A module is a single `.qtm` file or a directory of `*.qtm` files — one flat symbol table either way. At most one `workflow` declaration per module; its label must equal the module's leaf name, because leap resolves by path and the label must not drift from it. A module with no workflow is a library: importable blocks and steps. The two roots are unchanged from the cmds extension — project `.agents/quantm/workflows` wins over the home root.

### Declarations

Six labeled forms, HCL-shaped, flat in the module's symbol table:

```
workflow "code" {
  kind = "inline"                  # "agent" is the default
  description = "…"                # launch metadata — router tokens
  persona = "…"                    # charter slot — per-turn
  objective = "…"                  # charter slot — per-turn
  forbidden = ["…", "…"]           # charter slot — per-turn
  uses = ["flight", "carry-rule"]  # charter-level blocks — per-turn
  import "./presets"               # compile-time only — free
  param "mode" { … }               # launch metadata — router tokens
  step "ingest" { … }              # flow position
}

param "mode" {
  values = ["docs", "code"]
  default = "code"
  description = "which surface the change touches"
}

step "lint-docs" {
  inline = true
  halt = "documentation-only change verified; no code audit required"
  uses = ["link-checker"]
  Run the markdown link checker on changed files and emit the report.
}

cycle "audit-files" {
  each = "every code file in the diff"
  until = "a blocking defect is confirmed"
  carry = "accumulated findings across files"
  resume = "…"                     # optional: delta rule for rounds after the first
  limit = 20
  overflow = "escalate remaining unreviewed files to human reviewer"
  step "inspect-file" { … }
}

condition "docs-route" {           # selecting form: when-labels are guards
  when "the diff only touches documentation" { … }
  default { … }
}

condition "mode-route" {           # param-matched form: when-labels are values
  match = "mode"
  when "docs" { … }
  default { … }
}

condition "findings-exist" {       # guarding form
  guard = "findings exist in the carry"
  step "draft-remediation" { … }
}

block "carry-rule" { … }           # prose fragment, referenced by uses
```

Inside a declaration, bare text is prompt prose; `key = value` lines are levers. Prose never takes the `name = value` line shape — charter language is sentences — so the split is unambiguous.

### Levers and their delivery addresses

| Lever                                | Allowed on        | Compiles to                                         | Class                                    |
| ------------------------------------ | ----------------- | --------------------------------------------------- | ---------------------------------------- |
| name (label)                         | every declaration | symbol identity; map attribute                      | —                                        |
| inline                               | step              | body stays in the map, or becomes a JIT page        | priced by the arithmetic above           |
| halt                                 | step              | map attribute — the verdict line the flight reports | per-turn                                 |
| uses                                 | workflow, step    | delimiter-wrapped block, in the charter or the page | per-turn / per-entry                     |
| guard                                | condition         | map attribute                                       | per-turn                                 |
| each, until, carry, resume, overflow | cycle             | map attributes                                      | per-turn                                 |
| limit                                | cycle             | map attribute                                       | per-turn                                 |
| match                                | condition         | branch splice — nothing delivered                   | never                                    |
| spawn                                | step              | instruction line plus map lever                     | per-entry; the child pays its own budget |
| kind, description, values, default   | workflow, param   | launch metadata                                     | per-search                               |

Every lever the control grammar defines survives with its name. The one lever deleted from the authoring language is `order`: the declaration sequence inside a parent is the order, and the compiler emits it into the map. An explicit `order` attribute would be a line item buying nothing — the source position already encodes it, and explicit numbers are the renumbering hazard.

### Flow position and references

Any control-grammar declaration may sit at module top level and be referenced bare inside a flow — the grammar "can be defined outside the workflow":

```
step "inspect-file"                # no braces: a reference — joins the flow here
```

A reference resolves against the flat symbol table — same module or imports; an unresolved reference fails the compile. This is the shared-step mechanism: branches within a module deduplicate by reference, not by template copy.

### The three condition forms

| Form          | Marker            | Children                             | Resolved by                          |
| ------------- | ----------------- | ------------------------------------ | ------------------------------------ |
| Guarding      | `guard = "…"`     | direct flow children                 | the flight — one checkable statement |
| Selecting     | none              | `when "guard-statement"` + `default` | the flight — first true guard runs   |
| Param-matched | `match = "param"` | `when "value"` + `default`           | the compiler — exact equality        |

The forms are mutually exclusive (static invariant), extending the grammar's "never mix them" rule. The param-matched form compiles away: given leap params, the compiler selects the branch by exact equality — `default` when the value is absent or matches no `when`; a required param missing at the leap boundary fails schema validation before compile. The resolved condition is spliced out and the branch's children take its position with renumbered derived orders.

The flight cannot see that other modes existed: unselected branches are not compiled into any surface. This is blinding by deletion, stronger than a Nunjucks render — the unselected pages do not exist to be leaped.

### Blocks

A block is a named prose fragment. References place it: workflow-level `uses` compiles into the charter (per-turn); step-level `uses` inlines into the JIT page (per-entry). The compiler wraps each entry in delimiter tags carrying the symbol name — provenance anchors the flight can cite as a unit and the eval can quote by name. The tag syntax is compiler output and out of scope here; the requirement is nameability.

A block referenced twice is paid twice — at each referencing surface, on that surface's schedule. An unreferenced block costs nothing at delivery. Imports are free; references are priced.

### Params

A param is an enumeration with an optional default. It exists to be matched: every param must be consumed by at least one `match` (static invariant — a param no match reads is dead weight in the launch schema). Param values never enter prompt text: they select branches. A mode that changes what a step says authors the variant text as a separate symbol inside the branch. There is no slot injection anywhere in the language — the non-goal holds by construction, not by author discipline.

### spawn

`spawn = "workflow-name"` on a step compiles to an instruction line: launch the named workflow as a subagent with a handoff payload. The target is symbol-checked at compile; the handoff content is judgment at flight time; the rendering is the interpreter's (out of scope). Price: the parent pays one instruction line; the child pays its own charter and step budget. Repetition across documents is spawn per document — "one arc per document, joined by handoff payloads" (261210-01).

### The compile contract

Given a module and leap params, the compiler resolves imports and flat symbol references (fail closed on any unresolved symbol), checks the static invariants, evaluates param matches via `condition.match` and splices, wraps block entries in delimiter tags, and emits:

| Output           | Contents                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Charter prompt   | persona, `<forbidden>`, objective, charter-level blocks, the `<workflow>` map — levers verbatim, bodies only for inline steps |
| JIT step prompts | one page per `inline = false` step: step-level blocks plus body, provenance-wrapped                                           |
| Launch metadata  | kind, description, param names, values, defaults — the leap schema                                                            |

Choice: compile happens at read time, per leap — the cmds extension's ruling ("resolution happens when the command is read, not when the tree is installed. Baked absolute paths go stale when a tree moves; read-time paths self-heal"). The router pays compile latency; the flight pays nothing. Caching is the compiler's business — another lens.

Boundary: the compiler produces prompts, not execution. Nothing in the language schedules, evaluates, or enforces — order, guards, cycles, and halts are delivered as map text for the flying LLM and the interpreter. qtm stays a prompt compiler; the LLM remains the state machine.

## Static invariants

All checked at compile, all free:

1. At most one workflow per module; its label equals the module's leaf name.
2. Symbol labels are unique across the module and its imports — collision is an error, no shadowing.
3. A cycle contains no cycle, directly or through a condition — the grammar's hard rule, now mechanical.
4. Condition forms are never mixed: guard, match, or selecting; the selecting and matched forms require `default`; the guarding form forbids `when`/`default` children.
5. `match` names a declared param; every `when` value is in that param's values; every param is matched somewhere.
6. Every `uses` entry and bare flow reference resolves.
7. Every `spawn` target resolves to a workflow.
8. Every step declaration carries a body — missing instructions fail at compile, never at flight. The grammar's fail-loudly rule, moved to the cheapest failure point.
9. `kind` is `inline` or `agent`; `limit` is a positive integer; levers appear only on their permitted declarations.

Failure policy: fail closed at compile — the compiler serves the launch boundary and refuses (the cmds resolver serves a live flight and degrades gracefully; the compiler has a cheaper failure point available). Fail loud at flight — halt and overflow are declared behavior, not defects ("a halt is data; the oracle decides outcome", 261214-02).

## The symbol table

Flat, one per module. The LSP surface:

| Symbol    | Declared at                | Referenced by        | Hover shows                                         |
| --------- | -------------------------- | -------------------- | --------------------------------------------------- |
| workflow  | module root                | spawn targets        | kind, description, surfaces                         |
| step      | flow position or top level | bare `step "x"`      | delivery address (map or JIT), body size, consumers |
| cycle     | flow position              | bare `cycle "x"`     | levers, limit, children                             |
| condition | flow position              | bare `condition "x"` | form, resolution (compile or flight)                |
| block     | top level                  | `uses` entries       | body size, reference sites and their price classes  |
| param     | workflow child             | `match = "x"`        | values, default, matched-at                         |

Rename is the label plus all references, compile-checked. Go-to-definition crosses file and module boundaries through the flat table. Diagnostics are the invariants above.

## Deletions and additions

| Deleted line item                        | Bought at delivery                                     |
| ---------------------------------------- | ------------------------------------------------------ |
| `order` in the authoring language        | nothing — source position encodes it                   |
| `<step>` bodies delivered then discarded | nothing — dead tokens every turn                       |
| `{% include %}` with path concatenation  | nothing checkable — targets are now symbols            |
| `{% if %}`/`{% elif %}` map duplication  | nothing — match branches select                        |
| `steps/*.md` as separate files           | nothing — bodies in source; name-match compile-checked |
| `kind` in frontmatter                    | a typed attribute in launch metadata                   |
| unselected branches                      | nothing — deleted before any surface exists            |

| Added                 | Price                                                 | Buys                                                                |
| --------------------- | ----------------------------------------------------- | ------------------------------------------------------------------- |
| param + match         | a few router tokens in the schema                     | pre-flight failure; branch deletion at zero flight cost; mode dedup |
| import + flat symbols | compile time only                                     | shared steps and blocks; checked references                         |
| block + uses          | the block text, on the referencing surface's schedule | pay-per-use prose with nameable anchors                             |
| spawn                 | one instruction line                                  | checked cross-workflow handoffs; child budget isolation             |

Every addition terminates in a consumer at a delivery surface or a static check. Nothing was added for symmetry or the future.

## Boundary compliance

The engine's constraint — agents fly blind to upcoming steps — survives by construction:

- Unselected branches are not compiled into any surface; a curious flight cannot leap a page that does not exist.
- Params never enter prompt text; the flight sees only their consequence — the selected path.
- Launch metadata is router-facing; the flight never sees kind, description, or params.
- The map carries names and levers, not future bodies — unchanged from the grammar ("the charter is designed to be read whole… seeing step names is not peeking", 261214-02, design run 1, risk 5).
- One JIT page per step, delivered at entry — one leap at a time, the engine's contract.

The observer-effect discipline from the eval design extends to authoring: nothing about the compilation — modes, params, unselected branches — is visible to the flight.

## Open questions

- The delimiter tag format and the JIT page wrapper are compiler output; this design requires nameability and leaves the syntax to the compiler lens.
- Compile cadence — compile-on-leap versus build-time caching — is the compiler lens's ruling; this design only fixes read-time resolution as the default.
- The probes extension's `covers` field addresses the map by order; spliced conditions renumber derived orders per param set, so coverage tooling must address either the compiled map per param set or the source flow. One ruling needed.
- Whether the engine's `_os` shared fragments (identity, flight) become importable blocks is an engine decision; the language supports it (import plus charter-level `uses`) without requiring it.
- description and objective serve different readers — router and flight; authors will duplicate text between them and double-pay. Guidance, not structure: no invariant prices judgment.
- kind per mode is not expressible — kind is workflow-level. A mode needing a different launch mode is a separate module. Stated, not solved.

## References

- docs/261210-01-control-grammer/01-spec.md — the control grammar: levers, condition forms, the unified example
- docs/261215-02-cmds-tools-dir/ — cmds extension: the mechanical/judgment split, read-time resolution, the never-drop resolver
- docs/261214-02-loop-eval/ — probe extension: context slope, the per-step ledger, the observer effect, probe invisibility
- docs/261222-01-qtm-dsl/reports/run-2/03-prompt-engineering-token-economics-example/ — the worked example and its budget
