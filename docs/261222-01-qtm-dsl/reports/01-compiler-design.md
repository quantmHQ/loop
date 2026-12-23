---
title: 'qtm compiler design'
description: 'the .qtm module language — flat named declarations, a six-stage pipeline, and three preserved output contracts: charter prompt, JIT step prompts, launch metadata'
---

# The qtm compiler

## The problem

The authoring surface today is one folder per workflow: `charter.md` (a Nunjucks template carrying the XML control grammar), `steps/*.md` (pages loaded by step name), `cmds.toml` and `probes.yaml` beside them, `_cmds/` carrying scripts. The runtime contract — charter map, JIT step pages, leap forms — works. The authoring surface is where the structure fails.

| Flaw                               | Mechanism today                                                                                            | Cost                                                                  |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| map and prompts split across files | `<workflow>` in `charter.md`; bodies in `steps/*.md` keyed by `name`                                       | name drift between map and page fails at flight time, not author time |
| branching buried in template prose | `{% include 'presets/' + name + '.njk' %}` computes targets inside prompt text                             | valid targets are undeclared; nothing checks the target exists        |
| multi-mode duplication             | one charter per folder; modes are `{% if %}`/`{% elif %}` branches each carrying a full `<workflow>` block | every edit repeats per branch; branches drift apart                   |
| untyped launch boundary            | `kind` sits in charter frontmatter (absent/other ⇒ `agent`); `params` reach pages unvalidated              | the caller's contract with the workflow is implicit                   |

The fix is a source language that compiles to the existing target. Then the split, the branching, the duplication, and the typing become compiler stages instead of author discipline.

## Boundaries

Boundary: qtm is a prompt compiler, not a deterministic execution engine. The compiler resolves names, checks form, selects param branches, and emits artifacts. It never evaluates guards, schedules steps, or interprets control flow. The flying LLM is the state machine; the runtime owns scheduling.

Boundary: the flight stays blind to upcoming step instructions. The compiler is the visibility firewall. Source may hold the whole map and every prompt body in one file; the flight only ever sees compiled artifacts — one charter (the map, dynamic bodies withheld) and one prompt per dynamic step, delivered on demand. Authoring locality does not change runtime visibility.

Boundary: no evaluator. Conditions are checkable statements in charter language (the flight interprets them) or exact param equality (the compiler resolves them as a table lookup). No operators, no interpolation, no arithmetic — every value in the language is a literal.

Choice: the output contract is preserved. Compiled artifacts keep the control grammar's tag vocabulary and the JIT delivery shape; the leap forms keep their semantics. `.qtm` replaces the authoring surface — Nunjucks charters, `steps/*.md`, `cmds.toml`, `probes.yaml` as authored files — and leaves the runtime alone.

## The module

A module is one `.qtm` file or a directory of `.qtm` files directly inside it. Both forms of the same path are the same module: `review.qtm` ≡ `review/*.qtm`. The merge stage erases file layout; the symbol table is the module.

- Subdirectories are separate modules, never part of the parent: `lean/code/` and `lean/bugfix/` are modules regardless of what sits directly in `lean/`.
- A directory with no `.qtm` files is an asset sidecar (`_cmds/`, fixtures), not a module.
- `review.qtm` and `review/*.qtm` both present: duplicate module — scan-time error.

A loop is a `workflow` declaration inside a module. Loop key = `<module>/<workflow>` when the label differs from the module's last path segment, else the module path alone. `workflows/lean/` declaring `workflow "code"` and `workflow "bugfix"` yields loops `lean/code` and `lean/bugfix` — the same keys the folder-per-routine layout produces today. Two modules yielding one loop key in one root: scan-time error.

A module with no workflow declarations is a library: declarations for import only. This is how the control grammar "can be defined outside the workflow" — shared steps and fragments live in library modules or at module level, outside any `workflow` block.

Probes stay invisible to flights by construction: a `probes` declaration lowers to leap-resolver data and to nothing else. Invisibility moves from an extension-list hack to a compiler guarantee.

## The language

### Shape

HCL-inspired: named blocks, attribute bodies, heredoc prose.

```
block   := kind label "{" body "}"
kind    := workflow | step | condition | cycle | param | block | cmds | probes | import
label   := "slug" | "slash/path"    — unique module-wide, one namespace for all kinds
body    := attribute* subblock*
attr    := name "=" literal
literal := string | number | bool | list | object    — literals only, no expressions
string  := "…" | heredoc
heredoc := "<<-TAG" line* TAG        — dedented; arbitrary bytes inside
comment := "#" to end of line
```

Choice: all prose lives in heredocs or quoted strings. A body that is half attribute, half prose requires a line-shape heuristic to lex — parser magic. Every byte in a `.qtm` file gets exactly one interpretation.

Choice: one namespace. A step and a condition cannot share a label; every reference resolves without context. Collisions force renames — cheap once the symbol table exists.

Slash labels (`"code/ingest"`, `"bugfix/ingest"`) namespace declarations shared inside a family module.

### Declarations

| Kind                  | Attributes                                                                              | Subblocks                                   |
| --------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------- |
| `workflow`            | `kind`, `description`, `persona`, `objective`, `forbidden`, `params`, `include`, `flow` | —                                           |
| `step`                | `inline`, `halt`, `spawn`, `include`, `prompt`                                          | —                                           |
| `condition` guarding  | `guard`, `flow`                                                                         | —                                           |
| `condition` selecting | —                                                                                       | `when "guard" { flow }`, `default { flow }` |
| `condition` matching  | `match`, `flow`                                                                         | `on "value" { flow }`, `default { flow }`   |
| `cycle`               | `each`, `until`, `carry`, `resume`, `limit`, `overflow`, `flow`                         | —                                           |
| `param`               | `values`, `default`, `describe`                                                         | —                                           |
| `block`               | `text`                                                                                  | —                                           |
| `cmds`                | alias entries: string, or `{ command, filename, args }`                                 | —                                           |
| `probes`              | name = request entries                                                                  | —                                           |
| `import`              | `from`                                                                                  | —                                           |

`order` is absent by design: a construct's position is its index in the referencing `flow` list. The compiler computes `order` attributes at lowering. The entire class of drifted, skipped, or duplicated orders cannot be authored.

The three condition forms extend the grammar's two. Each form has one resolution owner:

| Form      | Head              | Children               | Resolved by                    |
| --------- | ----------------- | ---------------------- | ------------------------------ |
| guarding  | `guard = "…"`     | `flow` list            | the flying LLM, at prompt time |
| selecting | —                 | `when`/`default`       | the flying LLM, at prompt time |
| matching  | `match = "param"` | `on "value"`/`default` | the compiler, at launch        |

A matching condition is the compile-time replacement for `{% if %}` mode branching:

```
param "mode" {
  values   = ["docs", "code"]
  default  = "code"
  describe = "which audit flavor to fly"
}

condition "route" {
  match = "mode"
  on "docs" {
    flow = ["lint-docs"]
  }
  on "code" {
    flow = ["index-targets"]
  }
}

workflow "review" {
  kind   = "inline"
  params = ["mode"]
  flow   = ["ingest", "route", "audit-files", "remediate", "publish"]
}
```

Launched with `params: { mode: "docs" }`, select resolves `route` to `lint-docs` and splices that branch's flow in place. The compiled charter carries `ingest → lint-docs → audit-files → …`. The `code` mode was never compiled into any artifact — the flight cannot see a mode it is not flying. One workflow, one source of truth, zero duplicated `<workflow>` blocks.

### Prose

`prompt = <<-PROMPT … PROMPT` — dedented heredoc, arbitrary bytes. Short bodies may use quoted strings. Prose passes to the compiled artifact verbatim; the compiler never inspects or substitutes content.

### References

Every edge in the language is a plain string resolved against the flat symbol table.

| Reference site            | Resolves to                                                       |
| ------------------------- | ----------------------------------------------------------------- |
| `flow` entries            | step / condition / cycle labels                                   |
| `include` entries         | block labels                                                      |
| `match` value             | a param label, bound by every workflow that reaches the condition |
| `on "value"` branches     | values of the matched param                                       |
| `spawn` value             | a workflow label, local or import-qualified                       |
| `cmds` label              | a step label                                                      |
| `probes` label            | a workflow label                                                  |
| `workflow.params` entries | param labels                                                      |

No reference is a filesystem path, a template fragment, or a concatenation. The `{% include 'presets/' + name + '.njk' %}` pattern has no surface left to live on: a `block` declaration is included by name, or the target does not compile.

### Imports

```
import "presets" {
  from = "../presets"
}
```

The imported module parses and checks on its own; its declarations enter the importer's table qualified (`presets/lint-docs`). Imports do not re-export — the importer sees the target's own declarations only. Import graphs must be acyclic. Alias labels follow the one-namespace rule.

## The pipeline

Six stages, each with a name, a total behavior, and a rejection set. A construct that cannot be lowered to a named stage does not ship.

| Stage  | Input                  | Does                                                  | Rejects                                                     |
| ------ | ---------------------- | ----------------------------------------------------- | ----------------------------------------------------------- |
| parse  | `.qtm` text            | AST per file                                          | grammar violations                                          |
| merge  | file ASTs              | one flat symbol table                                 | duplicate labels                                            |
| link   | symbol table + imports | binds every reference; qualifies imports              | dangling references, import cycles                          |
| check  | linked module          | static invariants                                     | form violations, nesting violations; dead declarations warn |
| select | module + leap params   | resolves match conditions; prunes unselected branches | missing required params, unmatched value with no `default`  |
| lower  | selected module        | emits the three artifacts                             | — (total)                                                   |

The compiler runs at leap, per launch, on the installed tree's source modules. Cost is bounded by source size; parsing a few hundred lines is noise beside the MCP round-trip. Caching per (module, params, mtime) is an implementation freedom, not a requirement.

## Static invariants

Each invariant maps to an authored failure mode, the way the control grammar maps levers to flight failure modes.

| Authored failure mode                       | Lever                                                         | Stage           |
| ------------------------------------------- | ------------------------------------------------------------- | --------------- |
| name drift between map and step page        | references resolve or the compile fails                       | link            |
| undeclared include/spawn/cmds/probes target | same — every edge is a checked reference                      | link            |
| missing dynamic step prompt                 | `prompt` required when `inline` is absent                     | check           |
| cycle nested in a cycle                     | transitive closure over flow references, flat graph           | check           |
| mixed condition forms                       | one form per condition, grammar-enforced                      | parse           |
| silent fallthrough in mode selection        | no matching branch and no `default` fails the launch          | select          |
| off-domain param value                      | `on` values ⊆ `param.values`; leap validates against `values` | check, select   |
| unbound param in a match                    | every workflow reaching the condition binds the param         | check           |
| order drift, skipped orders                 | order is list position, computed at lower                     | by construction |
| dead declarations                           | reachability warning                                          | check           |
| probes reaching a flight                    | probes lower to resolver data only                            | by construction |
| duplicate loop keys                         | scan reports the collision                                    | scan            |

The XML well-formedness and order-completeness audits the eval design runs list as static checks today do not reappear here: the charter map is compiler output, and order is not authored.

## The artifacts

### Charter prompt

Persona, `<forbidden>`, objective, included blocks, and `<workflow>` — the control map in the control grammar's tag vocabulary, orders computed from list positions, inline bodies sealed, dynamic steps self-closing. Matching conditions are gone before the charter exists: the selected branch's flow is spliced in place; unselected modes were never compiled.

`kind` emits to the charter frontmatter (the runtime's read site today) and to launch metadata (the MCP surface) — one declaration, two derived emissions.

### JIT step prompts

One prompt per step with `inline` absent, wrapped in an identity delimiter carrying kind and label:

```
<step name="ingest">
gather the diff and target specification
</step>
```

Served on dynamic load, as step pages are served today. Inline steps seal their bodies into the charter map and emit no JIT prompt.

### Launch metadata

Per workflow: loop key, `kind` (validated `inline`/`agent`, default `agent`), `description`, and the typed `params` list — feeding the MCP `leap` schema, so the caller's contract is machine-checkable at the boundary. Cmds and probes tables ride the compiled module bundle serving their leap resolvers; neither enters a prompt except the cmds lines the flight leaps for.

## Compile-time and prompt-time

| Construct                                                                | Time               | Owner                  |
| ------------------------------------------------------------------------ | ------------------ | ---------------------- |
| `import`, all references, `kind`, `description`, `include`               | compile            | compiler               |
| `param` declarations, `condition` matching                               | compile, at launch | compiler + leap params |
| `inline` sealing, order computation                                      | compile            | compiler               |
| `guard`, `until`, `each`, `carry`, `resume`, `limit`, `overflow`, `halt` | prompt             | flying LLM             |
| `spawn` target                                                           | compile            | compiler               |
| `spawn` execution                                                        | prompt             | flying LLM             |

The compiler checks the lexical form of prompt-time attributes — a string where a statement belongs, an integer for `limit`, presence where required — and passes them through untouched. Interpreting them is the interpreter's job, out of scope here.

## The LSP surface

The flat symbol table is the tooling surface: hover (kind, label, attributes), go-to-definition (reference string → declaration site), rename (label plus every reference site, all plain strings), find-references, and diagnostics from check. One pass over the module serves all five. Imports extend the table with qualified names; no whole-program analysis is required.

Renaming a step today means editing the charter map, the `steps/` filename, the `cmds.toml` table key, and every prose mention — four sites, no checker. Renaming a step here means changing one label; the compiler finds every edge.

## What this design refuses

- An expression evaluator. `match` is a param→value→branch table lookup. Operators would reintroduce an interpreter the compiler boundary forbids.
- Template slot injection. Prose is verbatim; composition is whole-fragment `include` resolved at compile time. Slot injection would make prompt text a function of runtime data the compiler cannot check.
- Deterministic execution. Guards, cycles, closure, and halts are prompt-time instructions the flight interprets; the compiled map is their carrier, not their executor.
- Authoring compatibility. Nunjucks charters, `steps/*.md`, `cmds.toml`, and `probes.yaml` as authored surfaces are replaced, not translated. Migration is authoring-side only; the runtime artifacts keep their shape.

## Open questions

- One namespace costs some forced renames when a step and a param want the same label. Proposed: keep one namespace; measure the friction in dogfooding before relaxing to per-kind namespaces.
- The `at` leap form addresses scanned entries; a `.qtm` module scans as a single entry, so symbol-level addressing rides the workflow form's `step` field. Whether `at` should address symbols directly is a runtime decision, out of scope here.
- Whether the compiled bundle is cached per (module, params, mtime) or recompiled per leap — both are defensible at current source sizes; the cost bound does not force a choice.

## The worked example

`reports/01-compiler-design-example/` compiles the control grammar's unified example: the same module in single-file and split forms, the charter whose `<workflow>` block round-trips the grammar's own example XML, four JIT step prompts, and launch metadata.

References: `docs/261210-01-control-grammer/01-spec.md` (control grammar, unified example) · `docs/261215-02-cmds-tools-dir/` (cmds extension) · `docs/261214-02-loop-eval/` (probe extension)
