---
title: 'qtm DSL — the token-economics design'
description: 'A .qtm module design priced as a budget: every construct declares where its tokens land at delivery, when they are paid, and which failure point catches its violations; compile-time resolution is separated from prompt-time instructions so the syntax itself carries the price.'
---

# The qtm DSL, priced

## Position

Lens: prompt engineering and token economics. A workflow file is a budget. Every construct is a line item with a delivery destination, a payment schedule, and a failure point. A construct that buys nothing at delivery time is deleted.

Inputs: the control grammar (`docs/261210-01-control-grammer/01-spec.md`), the cmds extension (`docs/261215-02-cmds-tools-dir/`), the probe extension (`docs/261214-02-loop-eval/`). The compilation model is given: `*.qtm module + leap params → compiler → charter prompt, JIT step prompts, launch metadata`. The runtime, the interpreter, and the compiler's rendering syntax are out of scope.

Boundary held throughout: `qtm` is a prompt compiler. Compiled output preserves the flight's blindness to upcoming step bodies — the map is visible, future bodies are not. Seeing step names is not peeking; loading a future step's prompt before its turn is. The DSL does not change that contract; it prices it.

## The pricing model

Four surfaces. Each construct in the language lands on exactly one.

| Surface                                            | Enters context            | Cost shape                                          | Conditional                          |
| -------------------------------------------------- | ------------------------- | --------------------------------------------------- | ------------------------------------ |
| Charter prompt (map, blocks, sealed inline bodies) | at loop entry             | tokens × every turn of the flight                   | no — paid on every path              |
| JIT step prompt                                    | at the step's turn        | tokens × turns remaining after the step             | yes — only paths that reach the step |
| Launch metadata (kind, description, params)        | never — tool surface only | ~0 flight tokens                                    | n/a                                  |
| `.qtm` source                                      | never — authoring surface | paid at every author, refine, lint, eval-audit read | n/a                                  |

Let `F` = turns in the flight after entry, `B` = a step's body tokens, `p` = the step's position, `L` = the overhead of one leap round-trip.

- JIT step: `B × (F − p) + L` — body sits in context from its turn to the end, plus one tool call.
- Sealed inline step: `B × F` — body sits in context from entry to the end, on every path.
- JIT is cheaper iff `B × p > L`: large bodies, late steps, conditional branches. Inline is cheaper iff `L ≥ B × p`: tiny bodies, early positions, always-run steps.

Tokens are one currency. The second currency is freshness. An inline instruction ages from entry; by its turn it is `p` turns stale, which is the recency bias the engine exists to fight. A JIT instruction arrives at its turn, at full salience, for the price of one leap. Boundary: inline is not a formatting choice, it is a trade of freshness for fetch-cost, defensible only when the body is so small the leap round-trip costs more than carrying it. The unified example's inline choices are all one-liners — the trade priced correctly in practice.

The third currency is failure cost. Failures are caught at one of four points, and the price differs by orders of magnitude.

| Failure point | Cost |
| --- |
| Compile (editor, save time) | ~0 — a squiggle and a diagnostic |
| Leap (entry, before the flight burns) | one tool call |
| Flight (mid-session, loudly) | the accumulated context of a burning session |
| Never (silent) | corrupts every future measurement |

Every design decision below moves a check one row up this ladder. That migration — not per-flight token reduction — is where this design pays.

## The four flaws, priced

| Flaw | Mispricing | Fix | Price after |
| --- | --- | --- |
| Control map in `charter.md`, prompts in `steps/*.md` | a step's truth lives in three files (name in the charter, prompt in `steps/`, keys in `cmds.toml`); default steps carry discarded bodies — authoring ballast that never delivers | one `step` declaration owns name, levers, and body | one file per step; the discarded-body line item is deleted |
| Conditional `{% include %}`, path arithmetic (`'presets/' + name + '.njk'`) | unpriceable — valid targets are unenumerable, failures land at flight time | declared references and `import`; targets exist or the module does not compile | failures move from flight to compile |
| Duplicated `<workflow>` blocks per mode | the map is authored twice; copies drift into two loops sharing one name | one workflow; `param` + `match` select declared branches at compile | authored once; the variant set is statically enumerable |
| Untyped `inline`/`agent` and `params` at the boundary | unvalidatable launch; malformed calls surface mid-flight | `kind`, `description`, typed `param` compiled into the leap schema | failures move from flight to leap and compile |

## The module

A module is a folder of `.qtm` files, or a single `.qtm` file. Both shapes are the same unit: one flat namespace, one compilation, one loop identity. `workflows/lean/code.qtm` and `workflows/lean/code/` are alternative layouts for the same address; both present is a duplicate-module error.

Rules:

- One `workflow` declaration per module. A module is a loop; the loop's identity is its path (`workflows/lean/code/` → `lean.code`). The `workflow` declaration's name must equal the path's routine segment — enforced, so the symbol and the address cannot drift.
- All declarations in a module share one flat namespace keyed by name. A name is declared once; an `import` that collides with an existing name is an error. No qualification, no nesting of namespaces.
- `import "path"` resolves a module by explicit path — a file or a folder — and merges its declarations in. Imports are not re-exported: what `C` sees is `C`'s own imports. The import graph must be acyclic.
- Import resolution reads named paths directly, not the entry scan. A `_`-prefixed module (a `_presets/` folder) is importable but never an entry, never BM25-indexed, never `at`-leapable. The `_`-invisibility mechanism the repo already uses for `_os/` carries into the DSL unchanged: shared fragments are import-only, invisible to flights.

Declarations are order-independent in the source; order is carried by the reference lists. Authoring convention: declare in flow order so the file reads top to bottom like the old unified example did.

## The language

Grammar sketch, HCL-inspired:

```text
module     := (import | decl)*
import     := "import" STRING

decl       := workflow | step | cycle | condition | block

workflow   := "workflow" STRING "{"
                (kind | description | charter | flow)*
                param*
             "}"

param      := "param" STRING "{"
                (type | values | optional)*
             "}"

charter    := "charter" "=" "[" ref* "]"
flow       := "flow" "=" "[" ref* "]"

step       := "step" STRING "{"
                (inline | halt | spawn)*
                body?
             "}"

cycle      := "cycle" STRING "{"
                (each | until | carry | resume | limit | overflow)*
                ref*
             "}"

condition  := "condition" STRING "{"
                ( guard "=" STRING    ref+              -- prompt-time guarding
                | match "=" OBJECT    ref+              -- compile-time guarding
                | when+ default                          -- selecting, either layer
                )
             "}"

when       := "when" "{" ((guard | match) ref*) "}"
default    := "default" "{" ref* "}"

block      := "block" STRING "{" body "}"
body       := "body" "=" HEREDOC
```

`ref` is a bare identifier resolved against the module's flat symbol table. Prose bodies are heredocs; lever values are quoted strings; `match` is a single-key object. A line in a block body is an attribute, a nested declaration, or a bare reference — three forms, unambiguous.

### The declaration ledger

| Declaration / lever                                | Compile role                                                                                       | Delivery landing                                                    | Price                                                                                                 |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `workflow`                                         | the module's entry symbol; validates name, checks `kind`, collects params                          | the charter's map frame                                             | per-turn, with everything below                                                                       |
| `kind`                                             | validates enum `{inline, agent}`                                                                   | launch metadata                                                     | ~0; decides whose context pays the charter (caller's for `inline`, a fresh child session for `agent`) |
| `description`                                      | none                                                                                               | launch metadata — BM25 routing surface                              | ~0 at flight; buys findability                                                                        |
| `param` (+`type`, `values`, `optional`)            | compiles into the leap schema                                                                      | launch metadata                                                     | ~0; buys validation at the cheapest failure points                                                    |
| `charter = [...]`                                  | resolves block refs; order = list position                                                         | charter regions, delimiter-wrapped                                  | per-turn                                                                                              |
| `flow = [...]`                                     | resolves control refs; order = list position                                                       | the map, orders generated                                           | per-turn                                                                                              |
| `step` + `body`                                    | symbol; body required (a JIT step with no body is the old missing-page failure, caught at compile) | JIT prompt by default; sealed into the charter when `inline = true` | conditional from the step's turn; or from entry if sealed                                             |
| `halt`                                             | validates it is a non-empty string                                                                 | map line + the step's prompt                                        | per-turn (map)                                                                                        |
| `spawn`                                            | validates the value resolves to a `workflow` declaration (via import if cross-module)              | map line + the step's prompt                                        | the parent pays the handoff only; the child pays its own charter entry                                |
| `cycle` + `each`/`until`/`carry`/`resume`          | validates forms; `limit` a positive integer; `overflow` enum `{halt, escalate, degrade}`           | map lines + per-round instructions                                  | per-turn (map) + per-round                                                                            |
| `condition` `guard` (guarding and selecting forms) | validates form: never mixed, selecting carries exactly one `default`                               | map lines; guard text read at the branch's turn                     | per-turn (map)                                                                                        |
| `condition` `match`                                | evaluates exact param equality at compile; splices selected refs into the flow position            | nothing — resolved away                                             | 0 at delivery                                                                                         |
| `block`                                            | named prompt region; assembled into the charter, wrapped in delimiter tags                         | charter region                                                      | per-turn                                                                                              |
| `import`                                           | merges symbols                                                                                     | nothing — resolved away                                             | 0 at delivery                                                                                         |

Prices are visible in the syntax. A construct written with `match` is free at delivery; a construct written with `guard`, `each`, `until`, `carry`, `halt`, or `spawn` costs a line in the map or the step's prompt, every turn it is in scope. An author can read the budget off the source.

## Two vocabularies, two price points

The grammar's constructs keep their names and split into two layers by price.

| Layer        | Vocabulary                                                                                          | Resolved by                                 | Present at delivery               |
| ------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------- | --------------------------------- |
| Compile-time | `import`, `block` assembly, `param` typing, `condition.match`                                       | the compiler, at compile (with leap params) | never                             |
| Prompt-time  | `condition.guard`, `each`, `until`, `carry`, `resume`, `limit`, `overflow`, `halt`, `spawn`, bodies | the flying LLM, in flight                   | always — map, per-round, per-step |

The two layers compose by nesting, never by operators. A compile-time condition may hold prompt-time conditions in its branches; a mode variant selects a different control subtree at compile, and the flight judges the guards inside whichever subtree survived. This is why there is no expression evaluator: composition is structural, exact-match only, and the non-goal holds by construction.

Prompt-time guards may reference params in prose ("a request is given" — the eval loop's selecting guard). The param's value rides the leap call, adjacent in the flight's context; the body's prose refers to it by name. Boundary: no slot injection into bodies. The instruction and the datum stay separate — the instruction in the prompt, the datum in the tool call. This deletes the unrendered-`{{ }}`-literal failure class and keeps bodies static, cacheable, and diffable.

Variant selection pricing: a known-at-leap value (the caller's `mode`) is a `match` — resolved free at compile. A value the flight determines (the diff's content, the carry's state) is a `guard` — per-turn map text judged in flight. Same branch, two price points; the author picks by who knows the answer, when.

## Static invariants

The compiler without params runs diagnostics; the compiler with params runs selection. Both run before any flight burns.

Errors (compile):

- E1 — exactly one `workflow` per module; its name equals the routine segment of the module path.
- E2 — a name is declared once per module, after import merging.
- E3 — imports resolve, parse, and form an acyclic graph.
- E4 — every bare reference resolves, and is kind-correct for its container: `charter` holds blocks; `flow` holds steps, cycles, conditions; cycle bodies hold steps and conditions; `when`/`default` bodies hold steps and conditions.
- E5 — no cycle is reachable from another cycle, transitively through conditions. Lexical nesting banned this by shape; flat references make it a graph property, so the compiler computes reachability and enforces the law. This is the one new hazard out-of-body definitions introduce, and it is paid for with a check, not with lost reuse.
- E6 — condition forms: guarding carries `guard` (or `match`) plus direct references; selecting carries one or more `when` plus exactly one `default`; layer-mixing (`guard` beside `when`, `match` under a prompt-time condition) is rejected.
- E7 — a `match` object has exactly one key; the key is a declared param; the value satisfies the param's type and enum.
- E8 — selecting compile-time arms carry no duplicate values for the same param.
- E9 — levers are well-typed: `limit` a positive integer, `overflow` in `{halt, escalate, degrade}`, `kind` in `{inline, agent}`, `spawn` resolves to a `workflow`, `inline` a boolean, names slug-valid (`^[a-z][a-z0-9-]*$` — the leap, `cmds`, and `writeAt` keys all address steps by this form).
- E10 — every step carries a body. A JIT step with no body is the old "missing instructions fail loudly" — moved from a burning flight to the editor.

Warnings (compile):

- W1 — a declaration no reachable path references: dead line item, priced at authoring, never delivered.
- W2 — a selecting compile-time condition without `default` whose arms do not exhaust the enum: at leap time an unmatched value is an error, so the gap is flagged early.
- W3 — a cycle with neither `until` nor `each`: the only bound is `limit` — spin risk.
- W4 — a `cmds` step key with no matching step symbol, or a declared `_cmds/` filename missing from the module folder: drift, warned loudly, never dropped — the cmds extension's never-drop rule, carried forward.

At leap (compile with params):

- L1 — a param value fails its schema; a required param is absent.
- L2 — a selecting compile-time condition matches no arm and carries no `default`. A guarding compile-time condition that fails simply skips — by construction, like its prompt-time sibling.

### The symbol table

The compiler's flat table — name → declaration (kind, file, position, levers, referencing sites) — is the LSP surface. Hover shows kind and levers; go-to-definition and rename work over the module plus its importers because references are unqualified and every name is unique post-merge; find-references inverts the table. Every invariant above is a diagnostic. The authoring surface gains what the delivery surface always had: total knowledge of legal targets. Nothing is discovered at flight time that could have been known at save time.

## The data-file boundary

Flight-delivered content belongs to the language; never-flight content stays in data files beside the module, invisible by extension. The split is a price boundary, not a convenience.

- `cmds.toml` / `cmds.yaml` stays a data file. Its delivered contract is unchanged — flat `alias: command` lines in the step's context — and the landed resolver, the read-time `_cmds/` path resolution, the `{okf}`/`{adrs}` engine facts, and the hints-pass-through all keep their rules. The compiler cross-checks its step keys against the module's step symbols (W4) and its `filename` values against the module's `_cmds/` folder. Folding cmds into `.qtm` would buy authoring locality but re-touch a landed, tested surface and lose the adopting repo's override granularity — a data file is an override surface; a prompt source is an edit surface. Not taken.
- `probes.toml` / `probes.yaml` stays a data file, outside the language entirely. Probes must never enter a flight's context — the eval design's sharpest rule, enforced by extension, not by politeness. A `probe` declaration in `.qtm` would be scanned, indexed, and `at`-leapable. The language never gains a construct whose purpose is to be invisible.
- `_cmds/` lives in the module folder, ships with the install copy as-is, and resolves at read time — the cmds design's choice, kept verbatim: baked absolute paths go stale when trees move; read-time paths self-heal.

## The deletion ledger

| Deleted | Why | Replaced by |
| --- | --- |
| `order` on every element | a line item on every element that bought sequence, and renumbering on every insertion (a recorded maintenance cost) | source position; the compiler generates sequential orders into the map, so the numbering is never stale |
| Discarded step bodies (default steps) | authoring ballast that never delivered — the grammar's own rule discarded them at execution time | the body is the prompt, delivered at its cheapest legal point |
| `steps/*.md` | one prompt per file, cross-file assembly to understand one workflow | the `step` declaration, in the module |
| `{% include %}` and path concatenation | unenumerable targets, flight-time failure | `import` + named `block` references, existence-checked |
| `{% if %}`/`{% elif %}` around `<workflow>` blocks | the map authored once per mode | one workflow, `param` + `match` branches |
| Nunjucks in charters | slot injection and logic buried in prose | static heredoc bodies, declared branching |

The delivered map keeps the control grammar's shape — element names, levers, generated orders. Recommendation, flagged adjacent to scope since the compiled format is the compiler's business: emitting the map in the grammar's existing form leaves the eval's frontier traversal, the branch inventory, and the discipline audits parsing what they parse today. The authoring format is replaced; the runtime surface is not.

## What this design does not save

Per-flight charter tokens are approximately parity with a rendered charter of the old shape: the map weighs the same, blocks weigh what the included fragments weighed, inline bodies weigh what the XML bodies weighed. The savings are elsewhere, and saying so is the price of honesty:

- Deleted: discarded bodies (never delivered, now never authored), per-mode map duplication (one map, compile-selected), and the failure classes moved up the ladder — missing pages, broken includes, unknown targets, malformed params.
- Not saved: the charter's own weight. The map plus blocks still ride every turn. If step pages re-render shared fragments per page today, the block model deduplicates that per-step boilerplate into one charter region; if fragments render once per charter, parity. Unverified from the sources; flagged as the one per-flight number worth measuring.
- Added: one import line per module for engine-standard fragments (identity, flight discipline) — explicit, visible, overridable; no compiler magic prepend. And the heredoc markers, ~6 syntax tokens per body, paid at authoring only, buying an unambiguous three-form grammar in exchange.
- Prompt caching shifts the inline/JIT threshold: cache-read prices weaken the `B × p` term and make sealing mid-size bodies cheaper than the formula suggests on cold-cache math. The eval's context-slope metric, not the formula, is the ground truth for where that threshold sits per harness.

## Worked example

`03-prompt-engineering-token-economics-example/` holds the control grammar's unified example as one module — the source translation, and the three compiled artifacts with their ledgers priced. The example is faithful to the source: no params, no blocks, no invented prose; the bodies are the example's own one-liners.

## Open prices

- Whether the engine's step pages render shared fragments per page or per charter — determines the one real per-flight saving above. Check before claiming it.
- The delivered map's exact form is the compiler's scope; the compatibility recommendation above is priced but not designed.
- `resume` is designed as carried prose, unchanged from the grammar. No worked instance exists in the sources; its per-round delivery price is unmeasured.
- Variant coverage reporting (eval's `covers:` matrix generated from enumerable `match` arms) is a capability this design enables; wiring it into the eval loop is out of scope here.
