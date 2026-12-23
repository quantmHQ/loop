---
title: 'the unified example as a .qtm module'
description: 'The control grammar's unified example transliterated into .qtm and compiled — variant A faithful, variant B with the typed launch boundary — with the compiled artifacts and the diagnostics the compiler would raise'
---

# The unified example as a .qtm module

The control grammar's unified example (`docs/261210-01-control-grammer/01-spec.md`) expressed as a `.qtm` module and compiled. The control map and every step prompt are transliterated verbatim; no step, branch, lever, or prompt is added. The charter shell — persona, objective, forbidden — is connective tissue the unified example does not specify, kept minimal and derived from the example's own levers.

## Files

| File                            | What it is                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------- |
| `review.qtm`                    | variant A — faithful: the docs/code branch stays a guard the flight judges; no params |
| `review-mode.qtm`               | variant B — the same map with the launch boundary typed: `param "mode"` + `match`     |
| `compiled/launch.json`          | launch metadata for variant B — the router's contract: kind, description, params      |
| `compiled/faithful.charter.md`  | variant A compiled — the unified example's runtime-visible content, reproduced        |
| `compiled/mode-docs.charter.md` | variant B compiled with `mode = "docs"` — the match branch collapsed at compile time  |
| `compiled/mode-code.charter.md` | variant B compiled with `mode = "code"` (the default)                                 |
| `compiled/steps/*.md`           | the just-in-time pages — one per `inline = false` step                                |
| `compiled/symbol-table.md`      | the flat symbol table — the LSP surface                                               |

## Variant A — the faithful transliteration

Every construct of the grammar maps one-to-one:

| Unified example                                                   | `review.qtm`                                                               | Notes                                                    |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------- |
| `<workflow>`                                                      | `workflow "code-review" { … }`                                             | one per module                                           |
| `<step name="ingest" order="1">body</step>`                       | bare reference in the map + flat `step "ingest" { prompt }`                | body becomes the JIT page; `order` derived from position |
| `<step … inline="true" halt="…">body</step>`                      | inline declaration at the composition site with `inline`, `halt`, `prompt` | body sealed into the charter                             |
| `<condition order="2">` + `<when guard>` + `<default>`            | `condition { when guard = … { … } default { … } }`                         | selecting form                                           |
| `<condition guard="…">`                                           | `condition guard = … { … }`                                                | guarding form                                            |
| `<cycle name="audit-files" each… until… carry… limit… overflow…>` | `cycle "audit-files" { each = … … }`                                       | levers verbatim, charter language                        |

Two authoring differences, both removals:

- `order` is not authored. Siblings are the sequence; the compiler numbers them 1..n per container — the same dense numbers the unified example carries by hand. The "ordering drift / skipped work" failure mode has no lever left to drift.
- Non-inline steps carry no body in the map. The unified example's `<step name="ingest">gather the diff…</step>` body was discarded at runtime by rule; here the prompt lives once, in the declaration, and compiles to the JIT page. The discarded-body wart — a body written, then thrown away — is gone.

`compiled/faithful.charter.md` is the result: the unified example's runtime-visible content, with derived orders and empty non-inline step elements. The eval frontier machine parses the same shape it parses today.

## Variant B — the typed launch boundary

One change to the module: the branch the flight used to judge becomes a declaration the caller makes.

```hcl
param "mode" {
  type    = "enum"
  values  = ["docs", "code"]
  default = "code"
}

condition {
  when match = { mode = "docs" } { … }
  default { step "index-targets" }
}
```

The unified example's selecting condition asks the flight "does the diff only touch documentation?" — a judgment the LLM makes in flight, per run. Variant B moves that one decision to the launch: the caller states the mode, the compiler resolves the branch before the flight exists, and the flight sees consequences, not knobs.

This is the two planes on the example's own branch:

|                          | Variant A                                       | Variant B                                    |
| ------------------------ | ----------------------------------------------- | -------------------------------------------- |
| who decides docs-vs-code | the flight, judging the guard each run          | the caller, once, at launch                  |
| mechanism                | `guard` — checkable statement, charter language | `match` — exact param equality, no evaluator |
| decided at               | flight time                                     | compile time                                 |
| compiled charter         | condition + when + default                      | the surviving branch, inlined                |

The two forms are not in competition. A caller who knows the mode uses B; a mode only discoverable by reading the diff stays A. The grammar keeps both; the language keeps both on their own sides of the plane boundary.

What variant B kills is the duplication: a multi-mode workflow is one control map with `match` branches, not one `<workflow>` block copied per mode inside `{% if %}`/`{% elif %}`. `mode-docs.charter.md` and `mode-code.charter.md` are two compilations of one source, not two sources kept in sync by hope.

## The compilation

Inputs: `review-mode.qtm` + leap params. Outputs, per the compilation model:

- `launch.json` — kind, description, typed params. The router stops guessing what the workflow accepts.
- the charter — persona, `<forbidden>`, objective, the `<workflow>` block: specialized (match branches resolved), orders derived, inline bodies sealed in, non-inline steps empty.
- the JIT pages — one per `inline = false` step, keyed by step name, served by leap on demand.

What the compiler derived:

| Derived                            | From                                              |
| ---------------------------------- | ------------------------------------------------- |
| order numbers                      | sibling position in each container                |
| which branch exists in the charter | `match` vs. the launch params                     |
| the charter/JIT page split         | the `inline` lever                                |
| the page key                       | the step name — the leap protocol, unchanged      |
| the flat symbol table              | every declaration, wherever it syntactically sits |

What the compiler checked — the invariants that hold on this module, each a failure the current tree discovers at flight time or never: every map reference resolves (`ingest` line 23 → line 80); every symbol unique; `audit-files` nests in no cycle; both conditions carry exactly one selection mechanism; the match key `mode` is a declared param; every declared step composes; every step carries a prompt; `limit` is a positive integer with `overflow` beside it.

## Mutations the compiler rejects

Each mutation is a failure the current charter tree discovers at flight time — after the session is paid for. Here it is a squiggle at author time.

| Mutation                                  | Diagnostic                                                                                |
| ----------------------------------------- | ----------------------------------------------------------------------------------------- |
| `step "inspect-filles"` at line 47 (typo) | `error[unresolved-reference]: step "inspect-filles" is not declared — review-mode.qtm:47` |
| wrap `audit-files` inside another `cycle` | `error[cycle-nesting]: cycle "audit-files" nests within a cycle — review-mode.qtm:40`     |
| `when match = { modes = "docs" }` (typo)  | `error[unknown-param]: match key "modes" is not a declared param — review-mode.qtm:26`    |
| delete the `step "ingest"` declaration    | `error[unresolved-reference]: step "ingest" is not declared — review-mode.qtm:23`         |
| empty `step "ingest" { }`                 | `error[missing-prompt]: step "ingest" declares no prompt — review-mode.qtm:80`            |

The current grammar's answer to the first mutation is "missing instructions fail loudly rather than falling back to the body" — loud, but at flight time. The compiler says the same thing where it costs nothing.

## What stays flight-time

Everything the grammar rules as judgment:

- the guards — "the diff only touches documentation", "the current file cannot be parsed or lacks required context", "findings exist in the carry" — checkable statements in charter language, judged by the LLM in flight
- `each` membership, `until` closure, `carry` transport — the control plane and the LLM interpret these; the compiler passes them through
- `halt` and `overflow` behavior — declared, emitted, executed at flight time

In `mode-docs.charter.md`, `lint-docs` still carries its `halt` and the tail of the map is still present: halting is prompt-time semantics, and the compiler does not prune on behavior it does not evaluate. Match-pruning is structural; halt-flow is judgment. The frontier machine — and the flight — keep their half of the grammar.

The one deterministic evaluation in the system is `match`: literal equality against the launch params, in the compiler, before the flight exists. Nothing else computes, anywhere.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the unified example this module transliterates
- `../04-distributed-systems.md` — the design this example works
