---
title: 'qtm.dsl — the module grammar, from failure modes'
description: 'A .qtm module is a flat symbol graph over the control grammar; the compiler binds and checks it at author time; the artifacts keep the flight-visible protocol — map in the charter, one JIT page per non-inline step, typed launch metadata'
---

# qtm.dsl — the module grammar

Four authoring flaws, one root shape: the current format defers validation of cross-file bindings to flight time. This design moves every binding to compile time and leaves everything judgment-shaped as prose in the compiled prompt.

Thesis: a `.qtm` module is a flat symbol graph over the control grammar's constructs. The compiler resolves and checks the graph, evaluates exact param matches, and emits three artifacts. The flight-visible protocol does not change: the charter carries the control map without non-inline bodies, step instructions are served one at a time, and the launch boundary is typed.

## The problem, as failure modes

Each flaw is a partition-boundary failure. The file boundary between `charter.md` and `steps/*.md` is a protocol whether or not anyone declares it; the current format leaves it implicit and unvalidated.

### Flaw 1: the name-to-body split is an unvalidated runtime binding

The charter's `<step name="ingest">` is a pointer. Its target lives in another file, joined by a string the compiler never checks. The grammar knows this: `name` exists to prevent "lookup mismatch," and missing instructions "fail loudly rather than falling back to the body." Loud is the right instinct — but loud at flight time costs a session. A binding that fails should fail at author time, where it costs a keystroke.

Convenience that hides a round-trip is a lie: the step tag reads as if the workflow were in one place, while the actual instruction is a dynamic lookup away, invisible to every static tool.

### Flaw 2: conditional includes hide the fan-out

`{% include 'presets/' + name + '.njk' %}` is service discovery by string concatenation. The set of reachable targets is not enumerable from the source; a missing page is discovered at render, not at author. Branching lives inside prompt prose, so no reader — human or tool — can see the valid targets without executing the template.

### Flaw 3: one charter per folder forces replication

Multi-mode workflows duplicate the `<workflow>` block across `{% if %}` branches, and multi-routine loops duplicate whole charters across folders. Replication without indirection: N copies of one control map, drifting independently, synced by hand. The sync cost is invisible until a mode diverges.

### Flaw 4: the launch boundary is contractless

Launch mode (`inline` or `agent`) and caller parameters are tribal knowledge. Callers guess; the workflow interprets; violations surface mid-flight, deep inside a session. An entry point without a declared request shape is an RPC without an IDL.

## The unit: module

A module is one `*.qtm` file or one directory of `*.qtm` files. The two forms are identical.

| Rule                                      | Consequence                                                                                                                                  |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| File boundaries carry no semantics        | A symbol declared in `code.qtm` and referenced in `shared.qtm` resolves identically to one declared and referenced in the same file          |
| Module name = directory name or file stem | `review.qtm` and `review/` are the same module name; both present is an ambiguity error                                                      |
| The symbol table is the union             | One flat namespace per module; declaration order is file-name sort, then source position — deterministic, so first-match selection is stable |
| Modules resolve from the engine's roots   | `project ?? machine`, first root wins, no cross-root merge — the resolution discipline the existing resolvers already hold                   |
| Imports are between modules only          | Intra-module references never import; the dir form is editorial fragmentation, not packaging                                                 |

Boundary: the module is the compilation unit and the ownership boundary. A loop directory becomes one module; its routines become sibling `workflow` declarations sharing the symbol table — the structure flaw 3 forced into folder duplication.

## The surface: declarations

Flat, named declarations — `kind "name" { ... }`. Two positions, two roles:

- Module level: declarations. Identity, levers, prompt bodies.
- Map bodies (`workflow`, condition branches, `cycle` internals): references. Position only — `order`, required on every entry.

The split is nodes and edges. A declaration says what a thing is; a reference says where it sits in the flow. One declaration, many references.

| Kind        | Declares                                               | Levers on the declaration                               | Body                        |
| ----------- | ------------------------------------------------------ | ------------------------------------------------------- | --------------------------- |
| `block`     | a named prose section of the charter                   | —                                                       | heredoc                     |
| `step`      | one instruction node                                   | `inline`, `halt`, `spawn`                               | heredoc                     |
| `condition` | one selection construct, in exactly one of three forms | see below                                               | entries                     |
| `cycle`     | one repetition construct                               | `each`, `until`, `carry`, `resume`, `limit`, `overflow` | internal map                |
| `workflow`  | one launchable entry point                             | `kind`, `description`, `blocks`                         | control map, `param` blocks |
| `import`    | an edge to another module                              | symbol lists per kind                                   | —                           |

References inside maps: `step "ingest" { order = 1 }`, `condition "diff-kind" { order = 2 }`, `cycle "audit-files" { order = 3 }`. Positional disambiguation — a module-level block carrying only `order` is a compile error (references live in maps); a map-level block carrying declaration levers is a compile error (declarations live at module level).

### Bodies are raw heredocs

```
step "ingest" {
  body = <<'EOT'
  gather the diff and target specification
  EOT
}
```

The single-quoted delimiter is literal: no interpolation, no slots. Prompt prose is static text. Per-flight variation exists only as whole-declaration selection (the match form below), never as string surgery inside a prompt.

Choice: no template slot injection. Slots are the mechanism by which evaluation creeps into prompts and by which a flight optimizes for parameters it should treat as read-only. The non-goal is a feature.

### The condition keeps its three forms

The control grammar's two prompt-time forms are kept verbatim; the DSL adds one compile-time form. A condition is exactly one of:

| Form              | Shape                              | Evaluated by          | Survives compilation                                     |
| ----------------- | ---------------------------------- | --------------------- | -------------------------------------------------------- |
| Guarding          | `guard` attribute + direct entries | the flying worker     | yes, as `<condition guard>`                              |
| Selecting         | `when { guard }` + `default`       | the flying worker     | yes, as `<condition>` with `<when>`/`<default>`          |
| Compile-selecting | `when { match }` + `default`       | the compiler, exactly | no — the selected entries inline; the condition vanishes |

```
condition "posture" {
  when {
    match { mode = "docs" }
    step "lint-docs" { order = 1 }
  }
  default {
    step "index-targets" { order = 1 }
  }
}
```

`match` is a table of `param = "literal"` pairs. All pairs must hold exactly; no operators, no arithmetic, no boolean connectives. This is the only construct in the language a machine evaluates — deliberately: it is the one whose inputs are enumerable (declared params) and whose comparison is literal equality. First declared match wins; no match and no `default` is a compile error for that param set — never a silent empty compile.

Mixing forms is a compile error: `match` never holds prose; `guard` never names params.

### The workflow declares its own boundary

```
workflow "review" {
  kind        = "agent"
  description = "diff review with per-file audit, remediation, and verdict"
  blocks      = ["persona", "forbidden", "objective"]

  param "mode" {
    type        = "enum"
    values      = ["docs", "full"]
    default     = "full"
    description = "review posture"
  }

  step "ingest"          { order = 1 }
  condition "diff-kind"  { order = 2 }
  cycle "audit-files"    { order = 3 }
  condition "has-findings" { order = 4 }
  step "publish"         { order = 5 }
}
```

`kind` is the launch mode — `inline` or `agent` — declared, not inferred. `param` types: `string`, `enum`, `number`, `bool`, with `values` (enum), `required`, `default`, `description`. One source of truth: the MCP launch schema, match evaluation, and LSP hover all derive from the declaration.

### Imports are explicit edges

```
import "review-shared" {
  step      = ["inspect-file", "record-finding"]
  condition = ["unreadable"]
  block     = ["persona"]
}
```

Selective and named — no wildcards, no aliases, no re-export. Imported symbols are first-class in the flat table. The import graph must be a DAG. A collision with a local declaration is a compile error: rename one. Wildcards are rejected for the same reason includes were: unbounded fan-in is unauditable.

## Two phases, one partition

| Phase        | Mechanisms                                                                            | Owner                             |
| ------------ | ------------------------------------------------------------------------------------- | --------------------------------- |
| Compile time | `import`, symbol resolution, static invariants, `match` evaluation, artifact emission | the compiler, deterministic       |
| Prompt time  | `guard`, `until`, `each`, `carry`, `resume`, `limit`, `overflow`, `halt`, `spawn`     | the flying LLM, declared as prose |

The compiler never evaluates charter language. It checks shape — `until` present, single string, non-empty — and stops. Boundary: guards and closure statements are checkable statements in charter language; there is no evaluator, and the compiler is not one. The partition is what keeps qtm a prompt compiler rather than a deterministic DSL.

`spawn` is a step lever whose target must resolve — a workflow symbol in the import graph or the module. Resolution is compile scope; how the interpreter renders the spawn and its target is out of scope by the no-go list.

## The compile contract

Inputs: `(root, module, workflow, params)`. The unit is one workflow within a module; a module of N workflows compiles N times and enumerates launch metadata once.

Hard errors, at author time:

| Invariant                                                                                                                                  | Failure it removes                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| Every reference resolves — steps, conditions, cycles, blocks, spawn targets, after imports                                                 | lookup mismatch at flight time                                       |
| Map entries carry `order`                                                                                                                  | ordering drift                                                       |
| Condition form purity; selecting and compile-selecting forms carry `default`                                                               | form confusion, silent fallthrough                                   |
| No `cycle` reaches another cycle, directly or through conditions — checked on the composed union graph, all match branches considered live | grammar's nesting rule, enforced where lexical formats cannot see it |
| A cycle closes: `until`, or `each`, or `limit`; `limit` requires `overflow`                                                                | spin and runaway                                                     |
| No unguarded duplicate `(kind, name)`                                                                                                      | symbol ambiguity                                                     |
| Import graph is a DAG; no import collision                                                                                                 | module-level ambiguity                                               |
| `match` names declared params, with values inside declared enums                                                                           | typos in mode wiring                                                 |
| Enum params referenced by a symbol's variants: every value binds, or a `default` exists                                                    | a param set with no binding — the silent empty compile               |
| The workflow's `blocks` resolve `persona`, `forbidden`, `objective`                                                                        | the charter skeleton contract                                        |

Lint grade — state, never block: unreferenced declarations; `cmds.toml` entries whose step key matches no step declaration (join-key drift — the cmds resolver keeps its warn-and-never-drop contract, the compiler only reports the mismatch); overlapping match guards on one symbol (order-dependent binding, stated not blocked).

Boundary: control invariants hold on the composed graph after reference binding, with every match branch present. A shared condition that carries a cycle, referenced inside a cycle, is a violation no lexical check catches — this check is the reason the compiler exists, not an optional lint.

## The artifacts

### The charter prompt

Skeleton: `persona`, `forbidden`, `objective`, the workflow's `blocks` in declared order, then `<workflow>`. Each block entry emits wrapped in a delimiter tag carrying its name — `<block name="objective">…</block>` — so the compiled prompt is self-describing and sections are addressable downstream. The delimiter spelling is a compiler convention; what is load-bearing is that entries are named and bounded.

The `<workflow>` map is the control grammar's XML, reconstructed: steps as `<step name order>`, with `inline` and `halt` merged from declarations; conditions in their grammar shapes; cycles with their levers and internals inlined at the reference position. Non-inline step entries carry no body — the text the grammar discarded at execution time is discarded at compile time instead. Inline steps carry their bodies verbatim.

Property: the map a compiled charter carries is the map the source XML charter carried. The unified example of ADR-261210-01 is the round-trip test — see `04-distributed-systems-example/`.

### JIT step prompts

One page per non-inline step, keyed by step name — the artifact the engine serves at that step's leap. The compiler materializes every referenced non-inline step; availability is guaranteed at compile, delivery stays the engine's runtime protocol. Pages keep the markdown shape `scan()` indexes, so search and `at`-leaping behave as they do today.

### Launch metadata

Per workflow: `kind`, `description`, `params`. The MCP tool schema is generated from it. Required params are validated at the boundary before compilation; a launch with a missing required param fails before any prompt exists.

## The boundaries held

- Blind flying. The charter carries the map, never non-inline bodies. JIT pages are materialized but not delivered — compilation guarantees availability; the engine preserves scarcity. Nothing in this design lets a flight see step N+1's instruction.
- Probes stay out of the module. `scan()` indexes `.qtm`; if probes entered the module they would become BM25-ranked and `at`-leapable — breaking the flight-invisibility the eval system enforces by extension. Probes keep `probes.yaml` beside the module, resolved by the `leap({probes})` resolver, invisible by extension as landed.
- Cmds stay out of the module. `cmds.toml` keeps its read-time path resolution, its `{okf}`/`{adrs}` config tokens, args as hints, warn-and-never-drop. The module's step names are the join keys; the compiler reports drift as lint, and the resolver keeps its own contract.
- The compiled map is the grammar. Flights see the same tags, the same attributes, the same semantics. The DSL is an authoring-side change; the wire-side protocol is preserved.

## The ledger

| Flaw               | Mechanism                                                                                 | Failure removed                                              |
| ------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Name-to-body split | flat `step` declarations; references bound at compile                                     | flight-time lookup mismatch becomes an author-time error     |
| Hidden fan-out     | static imports; `match` on declared params; no path arithmetic in the language            | unenumerable targets, render-time discovery of missing pages |
| Mode duplication   | module = dir of `.qtm`; routines = sibling workflows; modes = `match` variants in one map | N drifting copies of one control map                         |
| Untyped launch     | `kind`, `description`, typed `param` declarations; generated schema; enum coverage        | contract violations surfacing mid-flight                     |

| Preserved invariant       | How                                                                                    |
| ------------------------- | -------------------------------------------------------------------------------------- |
| Agents fly blind          | map-only charter; JIT pages served one at a time                                       |
| No evaluator              | `match` is exact literal equality; guards stay prose; compiler checks shape only       |
| Loud failures             | compile errors instead of silent empties; resolver warn-never-drop contracts untouched |
| Probe and cmds boundaries | extension-partitioned, resolver-owned, outside the module                              |

## Trade-offs

- The naming tax. Every declaration is named, including conditions and cycles that were anonymous in the XML. Steps were already named — `name` is the dynamic-load key — so the incremental tax is conditions and cycles. The price buys the flat table: hover, go-to-definition, rename, and diagnostics all operate on addressable symbols. Rename is safe by construction because references are name-bound against one flat namespace — no dynamic targets to miss.
- Three condition forms. Conceptual load over the grammar's two. Mitigated by strict keyword separation — `match` never holds prose, `guard` never names params — and by the payoff: compile-time selection is the grammar's selecting form with a machine-checkable key.
- Param-specialized artifacts. `match`-carrying workflows compile once per param set; dist grows with the enum product. Workflows without match compile once. Acceptable: mode count is small, and the alternative — runtime branching in the charter — is the flaw being removed.
- Graph-level invariants. Local reasoning is insufficient — a shared condition can carry a cycle into a cycle. The composed-graph check is mandatory. This is the price of shared subgraphs, extracted by every library system.
- No string templating. Authors who want slot injection are refused, by design. Whole-declaration selection is the only variation channel.

## Open

- When compilation happens — build time, launch time, or both — is the runtime's decision and out of scope. The contract holds either way: one definite compiled set per `(module, workflow, params)`.
- `spawn` target rendering, handoff payload shape, and target formatting conventions are the interpreter's, per the no-go list. Only target resolution is designed here.
- Cross-param coverage beyond per-symbol enum checks is verified per param set at compile, not statically across the full cartesian product. A gap surfaces as a loud compile error, never a silent charter.
- Prose can mention a step name without referencing it; rename rewrites references, not prose mentions. Same exposure as today; worth a lint heuristic later.
- Block-level mode variation (a different objective per param) has no mechanism — variation is control-map-only. If a real case appears, extend `match` to block references; do not add it speculatively.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar; constructs, levers, nesting rules, unified example
- `docs/261214-02-loop-eval/` — probes: shape, invisibility by extension, `leap({probes})` resolver, roots discipline
- `docs/261215-02-cmds-tools-dir/` — cmds: table shape, `_cmds/` resolution, config tokens, warn-never-drop, install-first roots
- `docs/261222-01-qtm-dsl/reports/run-2/04-distributed-systems-example/` — the worked example, translated from the unified example
