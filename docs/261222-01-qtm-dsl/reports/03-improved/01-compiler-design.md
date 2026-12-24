---
title: 'qtm — compiler design'
description: 'The .qtm source language and its lowering contract: the control grammar as target, five stages, one evaluation, blindness preserved by artifact separation'
---

# qtm — compiler design

## Thesis

The control grammar is the target language. `.qtm` is the source language. The compiler is a front-end of five stages — load, link, check, select, emit — with exactly one evaluation: exact string equality between caller params and declared `match` pairs. Everything else the compiler does is a check or a verbatim emission.

Charters, step prompts, and launch metadata are build products. The blindness invariant — the flight cannot see upcoming step bodies — is preserved by artifact separation at emit, not by source separation at authoring time. The current format conflates where the author writes with what the flight sees; the compiler takes over the second concern and frees the first.

## The problems

### The smeared compilation unit

A workflow is one semantic object split across `charter.md` and `steps/*.md`, joined by string equality between `<step name="...">` and a file name. The join is convention: the charter holds the symbol, the steps directory holds the definition, and the match happens when the control plane loads the dynamic instruction at flight time.

Consequences:

- Lookup mismatch fails at the latest, most expensive stage — the flight. The grammar's own failure table names it.
- Renaming a step breaks the join with no diagnostic until the flight misses.
- No tool can offer hover, go-to-definition, or rename, because no single parse holds both ends of the join.

Principle: a symbol whose declaration and references never meet in one compilation cannot be checked, and unchecked joins fail at the latest stage possible.

### An expression hole in a declarative host

`{% include 'presets/' + name + '.njk' %}` computes an include path at render time. The set of valid targets is the value of an expression, not a declaration — there is no closed world. A typo'd preset name surfaces as a render-time miss or a silent empty include.

Consequences:

- No static target checking: the compiler cannot enumerate what the expression can produce.
- No completion: the options do not exist as data.
- No structural editing: a computed path cannot round-trip through a GUI.
- Lowering one line requires embedding a template interpreter — the construct cannot be lowered to a named stage.

Principle: a declarative host with an embedded evaluator fragment has no closed world. What has no closed world cannot be checked, completed, or edited structurally. That fragment is magic, and magic does not ship.

### Variants by manual macro expansion

Multi-mode workflows duplicate the `<workflow>` block across `{% if %}` and `{% elif %}` branches, and one-charter-per-folder pushes the copies into separate folders. The language has no parametric dimension, so the author performs the expansion a compiler should: copy, paste, drift.

Consequences:

- N modes mean N copies of the shared body; an edit lands N times or lands once and silently diverges.
- Folder separation hides the duplication from diffing as well.

Principle: when a language lacks a variant mechanism, humans become the expansion pass — the slowest, least-checked compiler available.

### The unsigned boundary

`leap` invokes a workflow with params and a launch mode. Nothing at the edge declares the signature: no param names, no types, no value sets, no `kind`.

Consequences:

- A typo'd param key is silently ignored; a wrong value renders an unintended variant or nothing.
- The harness learns launch mode and purpose by convention instead of by declaration.

Principle: a module boundary without a declared signature is linkage by folklore — no stage can check the call.

### The governing constraints

Two boundaries hold for every fix:

- The compiler is not a runtime. Guards stay checkable charter-language statements, evaluated by the flight. The compiler's single evaluation is exact param matching.
- The blindness invariant. The flight must not see upcoming step bodies, so the obvious fix — inline everything into one prompt — is forbidden. The fix must separate source locality from artifact delivery.

## The language

### Module model

A module is one `.qtm` file or a directory of `*.qtm` files — identical semantics, one flat namespace per module. Module identity comes from the file stem or directory name. An import target resolves to either form.

Compiled output is keyed by workflow, not module: one workflow emits one folder — `<name>/charter.md`, `<name>/steps/`, `<name>/launch.json`. A module with three workflows emits three folders. The one-charter-per-folder constraint moves from source, where it forced duplication, to output, where the runtime's just-in-time delivery requires it. A step shared by two workflows emits its prompt into both folders; duplication in build output is the runtime contract's cost, and the source pays it once.

### Declarations

Five kinds, all flat and named:

| kind        | role                                                             | containment                                    |
| ----------- | ---------------------------------------------------------------- | ---------------------------------------------- |
| `workflow`  | the boundary: launch metadata, params, charter composition, flow | holds `param` declarations and reference lists |
| `step`      | one instruction unit, body in source                             | module level                                   |
| `cycle`     | guarded repetition                                               | module level                                   |
| `condition` | selection, by `guard` or by `match`                              | module level                                   |
| `block`     | charter prose section                                            | module level                                   |

One flat namespace per module: a module-level name is unique across all kinds. `param` nests inside its workflow — it is the signature, not a shareable symbol. `when` labels and `match` branch labels nest inside their condition.

Step levers:

| lever    | type                | class       | lowering                                                                          |
| -------- | ------------------- | ----------- | --------------------------------------------------------------------------------- |
| `body`   | string, required    | source      | `inline = true`: sealed inside the emitted `<step>`; otherwise: `steps/<name>.md` |
| `inline` | bool, default false | prompt-time | `inline="true"` on the emitted step                                               |
| `halt`   | string, optional    | prompt-time | `halt` attribute; workflow terminates after the step                              |
| `spawn`  | string, optional    | prompt-time | declared launch target; rendering is the interpreter's contract                   |

Cycle levers, all prompt-time, all emitted verbatim as `<cycle>` attributes: `each`, `until`, `carry`, `resume` (optional), `limit` (number), `overflow`.

Condition forms — one construct, two resolution classes, four shapes:

| form            | shape                        | resolved by                         | lowers to                                     |
| --------------- | ---------------------------- | ----------------------------------- | --------------------------------------------- |
| guard-guarding  | `guard` + flow               | the flight, at prompt time          | `<condition guard order>` with children       |
| guard-selecting | `when` branches + `default`  | the flight, first true guard        | `<condition order>` with `<when>`/`<default>` |
| match-guarding  | `match` + flow and/or blocks | the compiler, against caller params | content spliced in place; wrapper dropped     |
| match-selecting | `match` branches + `default` | the compiler, first full pair match | content spliced in place; wrapper dropped     |

Workflow attributes:

| attribute                           | type                                         | required          | lowering                                        |
| ----------------------------------- | -------------------------------------------- | ----------------- | ----------------------------------------------- |
| `kind`                              | `"inline"` or `"agent"`                      | yes               | launch metadata                                 |
| `description`                       | string                                       | yes               | launch metadata                                 |
| `persona`, `forbidden`, `objective` | block reference                              | optional slots    | delimiter-wrapped charter sections, fixed order |
| `blocks`                            | list of block or match-condition references  | optional          | charter sections in list order                  |
| `flow`                              | list of step, cycle, or condition references | yes, at least one | `<workflow>` children                           |

Param attributes:

| attribute | type                                | meaning                                  |
| --------- | ----------------------------------- | ---------------------------------------- |
| `type`    | `"string"`, `"number"`, `"boolean"` | the value's type                         |
| `values`  | array                               | closed set; match values must be members |
| `default` | typed value                         | makes the param optional                 |

A param without `default` is required: the caller must supply it or compilation fails.

### References

`name` for module-local symbols; `alias.name` for imports. References are not kind-qualified — the single namespace makes qualification redundant, and the list context (`flow`, `blocks`, a charter slot) determines the expected kind. Imported symbols are reachable only through their alias; no flat merging occurs, so imports can never collide.

### The two resolution classes

| class        | members                                                                                                     | resolved by                     |
| ------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------- |
| compile-time | `import`, symbol references, param matching, static invariants                                              | the compiler                    |
| prompt-time  | `guard`, `until`, `each`, `carry`, `resume`, `limit`, `overflow`, `halt`, `inline`, `spawn`, all body prose | the flight, verbatim as emitted |

The `condition` construct carries both classes and declares which: `guard` defers to the flight, `match` resolves at compile time by exact equality. A condition declaring both is a static error.

### Syntax sketch

HCL-inspired: `kind "name" { ... }` blocks, `key = value` attributes, quoted strings and heredocs for bodies, `#` comments. The surface is fully structural; there is no expression grammar.

```hcl
import "./presets" as presets

block "review-forbidden" {
  body = <<~PROSE
    never edit files outside the diff
  PROSE
}

workflow "review" {
  kind        = "agent"
  description = "audit a diff against charter rules"

  param "preset" {
    type   = "string"
    values = ["strict", "loose"]
  }

  forbidden = review-forbidden

  blocks = [preset-choice]

  flow = [
    ingest,
    diff-kind,
    audit-files,
    findings,
    publish,
  ]
}
```

The four condition shapes:

```hcl
condition "diff-kind" {
  when "docs-only" {
    guard = "the diff only touches documentation"
    flow  = [lint-docs]
  }
  default {
    flow = [index-targets]
  }
}

condition "findings" {
  guard = "findings exist in the carry"
  flow  = [draft-remediation]
}

condition "preset-choice" {
  match "preset=strict" {
    blocks = [presets.strict]
  }
  match "preset=loose" {
    blocks = [presets.loose]
  }
  default {
    blocks = []
  }
}
```

Variants, coarse and fine:

```hcl
# coarse: two workflows in one module, sharing declarations
workflow "eval-request" {
  flow = [validate, fly, evaluate, report]
}

workflow "eval-probes" {
  flow = [validate, probes-cycle, evaluate, report]
}

# fine: one workflow, mode selected at compile time
condition "mode" {
  match "mode=request" {
    flow = [fly]
  }
  match "mode=probes" {
    flow = [probes-cycle]
  }
  default {
    flow = []
  }
}
```

The preset include — `{% include 'presets/' + name + '.njk' %}` — lowers to the pair above: `import` brings the preset blocks in as declared targets, `match` selects among them by exact param equality. The computed path becomes a declared set; a value outside `values` fails at compile time, not at render time.

## The compilation contract

### Stages

| stage  | owns                                                  | failures                                                                 |
| ------ | ----------------------------------------------------- | ------------------------------------------------------------------------ |
| load   | parse modules into declarations                       | syntax                                                                   |
| link   | import graph, reference resolution, flat symbol table | unresolved reference, duplicate name, import cycle                       |
| check  | static invariants                                     | form violations, typing, cycle nesting                                   |
| select | exact param match; prune match branches               | missing required param, unknown caller param, value outside declared set |
| emit   | charter, just-in-time step prompts, launch metadata   | —                                                                        |

### The lowering map

Every construct terminates in a named stage and a named artifact:

| construct                   | stage               | artifact                                             |
| --------------------------- | ------------------- | ---------------------------------------------------- |
| module                      | load                | declaration AST                                      |
| `import`                    | link                | alias-scoped symbols                                 |
| module-level name           | link                | symbol table entry                                   |
| reference                   | link                | resolved edge — hover and go-to-definition           |
| form and type rules         | check               | diagnostics                                          |
| match pair                  | select              | branch kept or pruned                                |
| `workflow`                  | emit                | `<name>/charter.md` and `<name>/launch.json`         |
| `block`                     | emit                | delimiter-wrapped charter section                    |
| `step` with `inline = true` | emit                | `<step name order inline="true">` with sealed body   |
| `step` without `inline`     | emit                | `<step name order/>` and `<name>/steps/<step>.md`    |
| `cycle`                     | emit                | `<cycle name each until carry limit overflow>`       |
| `condition`, guard forms    | emit                | `<condition>`, `<when>`, `<default>` XML             |
| `condition`, match forms    | select              | spliced content only — no wrapper reaches the flight |
| `order`                     | emit                | per-container sequence from list position            |
| `param`                     | check, select, emit | launch params schema                                 |
| condition name, when label  | link                | symbol table only — not emitted                      |
| `spawn` target              | check               | warning when unresolvable; the name passes through   |

Nothing in the table requires an evaluator. Guard semantics — first true guard wins, the default runs otherwise — are preserved by emitting branches in declared order; the flight does the evaluating. Match semantics — first full pair match wins — are the compiler's one evaluation, run on declared, typed params.

### Order by construction

The source has no `order` attribute. Composition position is the order; emit numbers children per container, 1-based. The grammar needed the `order` lever because XML children and attribute values can disagree; a list cannot disagree with itself. The ordering-drift failure mode is removed by construction, not checked after the fact.

### Loud failures move earlier

The grammar fails loudly at flight time — a missing dynamic instruction aborts the step. The compiler fails loudly at compile time: a step without a body is an error, so the flight never gets the chance to miss. Every join the old format left to the runtime — name to file, order consistency, preset names, param keys — becomes a stage that checks it.

### The blindness argument

Non-inline step bodies compile to separate artifacts, delivered when the control plane loads the step's instruction. The flight reads the charter — control map, inline bodies, charter blocks — and receives each remaining body just in time. Future bodies exist in the source, in the symbol table, and in the output tree; they never enter the flight's prompt. Authoring locality costs the runtime nothing it was not already paying.

## Static invariants

1. One flat namespace per module: a module-level name is unique across all kinds.
2. Every reference resolves to a declaration in the module or through an import alias.
3. The import graph is acyclic; import paths resolve; aliases are unique per module.
4. A condition declares exactly one of `guard` or `match`; guarding and selecting shapes never mix; selecting shapes require `default`.
5. No cycle appears in another cycle's flow closure, conditions included.
6. `flow` lists hold step, cycle, or condition references; `blocks` lists hold block or match-condition references; charter slots hold block references.
7. Every step carries a body; a workflow's `flow` and every cycle's `flow` are non-empty; branch lists may be empty — explicit nothing.
8. A workflow declares `kind` and `description`.
9. Match keys are params of every workflow referencing the condition; match values are members of declared `values` sets.
10. Param types, `values`, and `default` are type-consistent.
11. Levers sit on their kinds: `halt`, `inline`, `spawn` on steps; `each`, `until`, `carry`, `resume`, `limit`, `overflow` on cycles.
12. Warnings, never errors: absent `forbidden` slot; unresolvable `spawn` target; a non-workflow declaration referenced nowhere in the import closure; a declared param no match pair or launch consumer reads.

## The symbol table and LSP

The flat table is the language's primary product for tooling: one entry per module-level declaration, with kind, name, span, levers, and body; one edge per reference, crossing import boundaries.

| operation        | mechanism                                                                                                            |
| ---------------- | -------------------------------------------------------------------------------------------------------------------- |
| hover            | kind, name, levers, body preview                                                                                     |
| go-to-definition | reference edge to declaration span, crossing import edges                                                            |
| rename           | declaration plus every reference in the import closure                                                               |
| completion       | context-typed: `flow` positions offer control symbols; `blocks` positions offer blocks; match keys offer param names |
| diagnostics      | the invariant list, at check                                                                                         |

Because references are structural — not stringly-typed prose — rename is a table walk, not a text search. The old format's name joins are exactly the references this table holds.

## The GUI argument

Every construct is structural: declarations, attributes, reference lists. No computed paths, no expression fragments, no control flow buried in prose. A GUI renders the declaration graph, edits it, and serializes back losslessly, because the surface contains no fragment only an interpreter can produce.

Match branches enumerate the valid variants, so a mode picker is a form over declared pairs — each pick is one compilation. Presets are a palette of blocks, not a path field. The `flow` list is the control map: ordered, rearrangeable, checkable on drop.

## Reasoning

One module holds the whole workflow: control map, bodies, boundary, variants. Reading a flow is reading the list; reading a step is reading its declaration; shared declarations appear once. The costs the old format paid in cross-file hops and copy drift move to the compiler, which pays them in checks.

## Outside the language

| surface               | stays as             | reason                                                                                                                                                                                                                          |
| --------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cmds.toml`, `_cmds/` | sidecar files        | runtime resolver data; read-time resolution self-heals when a tree moves, and baked compile-time paths go stale — the cmds design rejected baking for exactly this reason; the warn-never-drop contract belongs to the resolver |
| `probes.yaml`         | sidecar file         | flight-invisible by extension: `scan()` indexes `.qtm` and `.md` only; absorbing probes into `.qtm` would expose them to the flight, and the eval charter forbids a flight seeing its probes                                    |
| `spawn` rendering     | interpreter contract | named non-goal; the language declares the lever and its target                                                                                                                                                                  |
| expression evaluation | absent               | no evaluator exists; match is exact equality on declared params                                                                                                                                                                 |
| template slots        | absent               | bodies are literal prose; composition is structural                                                                                                                                                                             |

## Open questions

- The delimiter shape for emitted block sections — bare named tags match the control grammar's style; unconfirmed against the runtime's charter reader.
- Canonical string forms for number and boolean match pairs.
- Whether condition names and when labels should emit as charter comments for flight-side traceability; this design keeps them symbol-table only.
- Rename semantics when the renamed module is imported by modules outside the current compilation.

## Worked example

`examples/01-compiler-design/` holds the control grammar's unified example transcribed to one module and compiled with no caller params: the emitted charter's `<workflow>` section round-trips the grammar's XML — self-closing steps for dynamic loads, bodies to just-in-time files, order from list position — plus four step prompts and launch metadata.
