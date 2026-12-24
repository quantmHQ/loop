---
title: 'the .qtm language — design'
description: 'First-principles DSL design for workflow source: the problems named from the control grammar and its extensions, a flat named-declaration language, its statics and diagnostics, the LSP and GUI mapping, and the compilation contract'
---

# The `.qtm` language

Workflow source today is three languages in one document — markdown prose, XML control tags, Nunjucks templates — and every named flaw lives on a seam between them. This design replaces the three with one flat, named-declaration language in `.qtm` files that `qtm` compiles into charter prompts, just-in-time step prompts, and MCP launch metadata.

## The problems

### P1 — the unit of comprehension is not the unit of storage

A workflow is one object: what runs, in what order, under which declared conditions. Storage splits it across `charter.md` (the control map), `steps/*.md` (the prompts), and Nunjucks (the assembly). The join is `name` — a stringly-typed foreign key from a control attribute into a file system. Nothing checks it. A rename edits one side; the other side surfaces at flight time as a missing-prompt failure, in front of the agent. The control grammar's own defense — "missing instructions fail loudly rather than falling back to the body" — is the right runtime behavior, but a runtime failure for a static fact is the design error. The reference should have failed at compile, before a flight existed to fail in front of.

### P2 — static facts are computed, not declared

`{% include 'presets/' + name + '.njk' %}` computes the set of valid targets at render time, by string concatenation, inside prompt prose. Three consequences follow. No tool can enumerate the targets — no completion, no go-to-definition, no edge for a GUI to draw. A bad value is a render-time miss, not a compile error. And the charter gains a second control-flow vocabulary the engine knows nothing about, so the same reader question — "which branch runs?" — has two answers in two languages, one checked, one not. The cmds design already states the law this violates: mechanical facts the engine holds are declared and resolved; judgment travels as hints. Include targets are mechanical facts; computing them in prose inverts the law.

### P3 — variance has no declaration site

Multi-mode workflows duplicate the `<workflow>` block across `{% if %}` / `{% elif %}` branches because the folder is the module and the charter is one-per-folder. The varying axis — a mode — has no declaration site, so variance is expressed by copy. Copies drift: a step added to one branch is silently absent from its sibling. This is the `#ifdef` platform-fork disease at prompt scale.

### P4 — the boundary is untyped

What a caller passes — launch mode and params — is convention, not contract. Launch mode is inferred from frontmatter shape; params arrive as untyped text; nothing at the declaration site states the interface. The error surfaces at flight time in the callee's face, where the costliest reader meets it: an agent improvising around a malformed call, adjacent to the gamification the engine exists to counter. The probes design's boundary discipline applies to workflow entry as much as to probe requests: the interface is data, declared where it is defined, checked where it is called.

### P5 — phase is invisible in form

The charter interleaves two semantic strata. Compile-time resolution: includes, template conditionals, param substitution — decided before a flight exists. Prompt-time instructions: `guard`, `until`, `each`, `carry`, `halt`, `spawn` — decided by the flight or the control plane. Both strata express "if", and both look like conditionals in one text soup. A reader cannot tell which phase a branch belongs to without parsing two embedded languages, and the distinction is not cosmetic: compile-time branches select structure before the blindness contract begins; prompt-time branches are the blindness contract. Confusing the phases is confusing what the flight is allowed to know.

### Constraints that shape any answer

Boundary: `qtm` is a prompt compiler. Conditions are checkable statements in charter language, never expressions; there is no evaluator; the LLM is the judge of every guard.

Boundary: flights fly blind to upcoming step instructions. The charter carries the map; bodies load just-in-time. A source language for this system must preserve the blindness structurally, not by discipline.

The sources add two disciplines. Facts versus hints (cmds tables): the engine resolves the mechanical facts it holds — paths, filenames, config tokens — and judgment travels verbatim for the flying LLM to resolve; the resolver never drops an entry, it warns. Visibility by structure (probes): what a flight must not see is kept invisible by mechanism — extension, prefix — never by politeness.

The last constraint is the lens itself: this language is read a hundred times more than it is written — by authors refining, by reviewers diffing, by tools hovering, by GUIs rendering — and its error messages are the product.

## Design principles

1. One grammar owns the document. Every line is a declaration, an attribute, a reference, or prompt prose. Nothing else.
2. The quotation marks the binder. `step "ingest" {}` defines; `step ingest` refers. Bind and use are lexically distinct, so the reference graph is ground truth.
3. Position is order. Declaration order is execution order; the compiler synthesizes `order` attributes. The source never restates what position already says.
4. Phase is a keyword from a closed vocabulary. `match` is the compile-time if; `guard` is the prompt-time if; they never share a construct. Every attribute belongs to one phase.
5. Facts resolve; hints travel. Compile-time values are checked literals and symbol references. Prompt-time values are verbatim prose — never interpreted, never substituted.
6. Warn, never drop. Broken references and forms are errors. Dead symbols and suspicious values are warnings. The artifact builds unless it cannot.
7. Errors name the next action. Every diagnostic carries the construct, the symbol, the location, and the remedy.

## The language

### Modules

A module is one `.qtm` file, or a directory's direct `*.qtm` children in lexical filename order — identical semantics, HCL-style. Nested directories are separate modules, importable, never merged. `_`-prefixed entries and non-`.qtm` files are datafiles — `cmds.toml`, `probes.yaml`, `_cmds/` — outside the module, invisible to the symbol table, consumed by their own resolvers unchanged.

The module's path is its address; sub-directories extend it. A workflow inside `workflows/lean/code/` is launchable at `lean/code`.

### The binder and the reference

Two name forms, one rule: quoted names bind, bare names refer.

```qtm
step "ingest" {
  gather the diff and target specification
}

step ingest
```

The first line binds the symbol; the last places it. A bare reference that resolves to nothing is a compile error, not a flight-time miss. A quoted name that rebinds a live symbol is a duplicate error. This single rule retires P1's stringly-typed foreign key: the grammar's "lookup mismatch" failure mode becomes unauthorable.

### Declarations

```qtm
# workflows/review/code-review.qtm

block "forbidden" {
  Never read the sealed design before the retro step.
}

import "presets/common"

step "ingest" {
  description = "Map the change surface before any judgment."
  gather the diff and target specification
}

workflow "code-review" {
  description = "Audit a diff against the charter."
  mode = agent

  param "mode" {
    type = string
    values = ["full", "docs"]
    default = "full"
  }

  step ingest

  condition {
    when match mode = "docs" {
      step lint-docs
    }
    default {
      step ingest
    }
  }

  cycle "audit-files" {
    each = "every code file in the diff"
    until = "a blocking defect is confirmed"
    carry = "accumulated findings across files"
    limit = 20
    overflow = "escalate remaining unreviewed files to human reviewer"

    step "inspect-file" {
      audit the current file against charter rules
    }
  }

  step "publish" {
    inline = true
    Emit the final review summary and verdict from the carry.
  }
}
```

| Declaration   | Scope               | Owns                             | Compiles to                           |
| ------------- | ------------------- | -------------------------------- | ------------------------------------- |
| `workflow`    | module              | the boundary and the control map | charter prompt plus launch metadata   |
| `step "n" {}` | module or container | the step's prompt                | charter step entry and the JIT prompt |
| `step n`      | container           | flow behavior (`halt`)           | charter step entry                    |
| `cycle "n"`   | module or container | guarded repetition               | charter cycle entry                   |
| `condition`   | container           | selection, one phase             | charter condition entry               |
| `block "n"`   | module              | a charter region                 | delimiter-wrapped region              |
| `param "n"`   | workflow            | a typed boundary value           | launch metadata and match checking    |
| `import "p"`  | module              | an edge to another module        | spliced declarations                  |

Workflows, blocks, and imports are module-level only. Params are workflow-level only. A module-scope step or cycle is the sharing unit: two workflows in one module — or two modes of one workflow — place the same definition.

### The two ifs

`match` and `guard` are the pair. One is decided by the compiler against caller params; the other is decided by the flight against the world.

```qtm
condition {
  when match mode = "docs" {
    step lint-docs
  }
  default {
    step index-targets
  }
}

condition {
  when guard "the diff only touches documentation" {
    step "lint-docs" {
      inline = true
      halt = "documentation-only change verified; no code audit required"
      Run the markdown link checker on changed files and emit the report.
    }
  }
  default {
    step index-targets
  }
}
```

The one-armed guarding forms:

```qtm
condition guard "findings exist in the carry" {
  step draft-remediation
}

condition match mode = "docs" {
  step lint-docs
}
```

Rules, carried from the control grammar and enforced by shape:

- `match param = literal` is exact equality between a param reference and a literal. It is the language's only equality — no operators, no arithmetic, no boolean logic.
- `guard "…"` is one checkable statement in charter language, verbatim, judged by the flight.
- A condition's arms are all `match` or all `guard`. Mixing is an error; nest conditions to compose phases.
- The selecting form requires a `default`; the guarding forms skip by construction.
- Named conditions — `condition "docs-dispatch" { … }` at module scope — are shareable; `condition docs-dispatch` places one.

### Phase vocabulary

| Keyword                                                                                           | Phase        | Consumed by                                                 |
| ------------------------------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------- |
| `import`, `block`, `param`, `type`, `values`, `default`, `mode`, `match`, `inline`, `description` | compile-time | the compiler; never reaches a prompt                        |
| `guard`, `until`, `each`, `carry`, `resume`, `limit`, `overflow`, `halt`, `spawn`                 | prompt-time  | verbatim into the charter; read by flight and control plane |

Both vocabularies are closed. The checker rejects an attribute outside its construct's set, and editors render the two phases as distinct semantic tokens — phase is visible without memorization.

Cycle levers map one-to-one onto the grammar: `each`, `until`, `carry`, `resume`, `overflow` are checkable-statement prose; `limit` is an integer. `halt` is a placement attribute — the flow's behavior, not the prompt's. `inline` is a definition attribute — the delivery channel. A local definition, being its own placement, may carry both in one header; a module-scope definition carrying `halt` is rejected with the remedy in the message.

### Bodies: attribute header, then verbatim prose

A declaration's braces hold an attribute header then prose.

- Header: zero or more `lever = literal` lines, levers drawn from the construct's closed set.
- Prose: everything after the first non-attribute line, verbatim, until the closing brace. No escapes, no slots, no substitution — what the author writes is what the flight reads.

Boundary: prose has no comment syntax. A `#` line inside prose is a markdown heading delivered to the flight; authorial notes live in `description`, which tools read and prompts never carry. Comments (`#`) exist at module level, between declarations.

Choice: the header cannot reopen once prose starts — a `halt = …` line after prose is prose. The ambiguity window is one line, and the unknown-attribute diagnostic catches it with the remedy in the message.

### Grammar

```
module        = { comment | declaration } ;
declaration   = import | block | workflow | step-def | cycle-def | condition ;

import        = "import" STRING ;
block         = "block" STRING body ;

workflow      = "workflow" STRING wf-body ;
wf-body       = "{" { attribute } { param | child } "}" ;
param         = "param" STRING "{" { attribute } "}" ;

step-def      = "step" STRING body ;
step-ref      = "step" IDENT [ "{" { attribute } "}" ] ;
cycle-def     = "cycle" STRING cycle-body ;
cycle-ref     = "cycle" IDENT ;
cycle-body    = "{" { attribute } { child } "}" ;

condition     = "condition" [ STRING | IDENT ] intro cond-body ;
intro         = "guard" STRING | "match" IDENT "=" literal ;
cond-body     = "{" { arm | child } "}" ;
arm           = ( "when" ( "guard" STRING | "match" IDENT "=" literal ) arm-body )
              | "default" arm-body ;
arm-body      = "{" { child } "}" ;

child         = step-def | step-ref | cycle-def | cycle-ref | condition ;

body          = "{" { attribute } [ prose ] "}" ;
attribute     = IDENT "=" literal ;
literal       = STRING | INTEGER | BOOLEAN | ENUM ;
```

Lexical rules the EBNF does not carry: prose is any run of lines that are not attributes and not the closing brace, opened by the first such line and closed by a brace-led line; `condition IDENT` (bare) is a placement of a named condition, `condition STRING` (quoted) its definition.

## Statics

### The symbol table

One flat table per module: name to kind, declaration site, attributes. Kinds: `workflow`, `step`, `cycle`, `condition` (named), `block`, `param` (workflow-scoped). Directory modules merge their files' tables in lexical order; a name colliding across files is a duplicate error. Imports splice the imported module's table at the import's position; workflows are not importable — a workflow is a launch boundary, not a fragment.

Flat is a choice, not a default. At workflow scale — tens of symbols — nesting buys hiding, not safety, and every consumer reads one table: hover, rename, the GUI, search later.

### Resolution

- `step n`, `cycle n`, `condition n` resolve in the module table — own declarations plus imported ones.
- `match n = …` resolves `n` as a param of the enclosing workflow.
- Placement order is document position; the compiler synthesizes `order` per container.
- `import "p"` resolves to `p.qtm` or `p/*.qtm`, relative to the importing file's directory.

### Invariants

Each invariant kills a named failure mode — the grammar's own tables, made static, plus the four flaws:

| Invariant                                                                  | Diagnostic                                                          | Failure mode killed                     |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------- |
| Every placement resolves                                                   | `error[undefined-symbol]`                                           | lookup mismatch (P1)                    |
| One name, one declaration, imports included                                | `error[duplicate-symbol]`                                           | copy drift (P3)                         |
| A `cycle` never contains a `cycle`, even through a condition               | `error[cycle-nesting]`                                              | unbounded repetition composition        |
| Guarding form carries children; selecting form carries arms plus `default` | `error[condition-form]`, `error[missing-default]`                   | form confusion, silent fallthrough      |
| A condition's arms are one phase                                           | `error[phase-mix]`                                                  | dual control flow (P5)                  |
| `match` literals belong to the param's `values`                            | `error[match-value]`                                                | undeclared dispatch targets (P2)        |
| Match dispatch with no `default` and an unmatched caller param             | `error[unmatched-param]`                                            | unbuildable charter (P3)                |
| Every step resolves to a prompt body                                       | `error[missing-body]`                                               | silent fallback on missing prompts (P1) |
| `mode` and `description` declared on every workflow                        | `error[boundary]`                                                   | untyped boundary (P4)                   |
| Caller params match the declared contract                                  | `error[unknown-param]`, `error[param-type]`, `error[missing-param]` | callee-facing surprises (P4)            |
| Import paths resolve                                                       | `error[unresolved-import]`                                          | include misses (P2)                     |
| Defined symbols are placed somewhere                                       | `warning[unused-symbol]`                                            | orphaned-prompt drift (P1)              |
| Declared params are read by some `match`                                   | `warning[unused-param]`                                             | dead interface (P4)                     |

## Diagnostics

Message form: `severity[code]: construct "symbol" — fact — remedy`, with locations. Every message names the next action; that is the product.

```
error[undefined-step]: step "ingest" is placed but never defined
  at code-review.qtm:23:3
  declare step "ingest" { … } or import a module that defines it

error[duplicate-symbol]: "ingest" is declared twice
  at code-review.qtm:12:1 and common.qtm:4:1 (imported at code-review.qtm:6:1)
  one name, one declaration — rename one or drop the import

error[phase-mix]: condition arms mix match and guard
  at code-review.qtm:30:3
  compile-time and prompt-time selection cannot share one condition; nest a condition instead

error[cycle-nesting]: cycle "audit-files" contains cycle "retry"
  at code-review.qtm:41:5
  repetition never nests; write one arc per document joined by handoff payloads

error[missing-default]: selecting condition has no default arm
  at code-review.qtm:30:3
  add a default arm or use a guarding condition

error[unmatched-param]: param mode = "quick" matches no arm and this condition has no default
  at code-review.qtm:30:3
  add the arm, add a default, or narrow the param's values

error[match-value]: "docs-only" is not a value of param "mode"
  at code-review.qtm:31:9
  declared values: full, docs

error[missing-body]: step "ingest" has no prompt
  at code-review.qtm:12:1
  the body is the instruction — inline seals it into the charter, dynamic loads it just-in-time

error[unresolved-import]: module "presets/common" not found
  at code-review.qtm:6:1
  searched presets/common.qtm, presets/common/*.qtm

error[unknown-param]: param "route" is not declared by workflow "code-review"
  at leap params
  declared: mode

warning[unused-step]: step "draft-remediation" is defined but placed by no workflow
  at code-review.qtm:16:1
  a prompt nothing places is drift; place it or delete it
```

The severity line follows the cmds resolver's law: errors are for what cannot compile — broken references, forms, boundaries; warnings are for what compiles wrongly — dead symbols, unused edges. Nothing is dropped silently.

## Tooling

### LSP

- Hover on a bare reference: kind, name, `description`, declared `inline`/`mode`, definition site. Hover on a quoted name: the same, plus "defined here".
- Definition: reference to declaration, cross-file through import edges and directory merges — one lookup per hop in the flat table.
- Rename: safe by construction. The reference set is statically known; the duplicate invariant protects the target name.
- Completion: after `step` / `cycle` / `condition`, the in-scope symbols of that kind; after `match`, the enclosing workflow's params; after `match mode =`, the param's declared values; attribute names per construct.
- Semantic tokens: the two phases render differently, binders and references render differently — phase and role visible without memorizing.
- Incremental: position-keyed declarations in a flat table make re-analysis proportional to the edited declaration; import graphs cache per module.

### GUI

The GUI reads the same table and placements: a node per declaration, an edge per placement, import edges across modules. Match arms draw as compile-time switches — param menus with the declared values. Guard arms draw as flight-time branches. No GUI operation requires parsing prose, and every GUI edit lands on a declaration the checker can validate.

## Compilation mapping

What compiles where; the renderer's exact conventions are out of scope.

| Source                                                                            | Output                                                              |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| module blocks, declaration order, imports spliced at their position               | charter prompt regions, delimiter-wrapped                           |
| workflow control map (placements)                                                 | the charter's `<workflow>` map, `order` synthesized                 |
| step with `inline = true`                                                         | body sealed into the charter at the placement site                  |
| step dynamic (default)                                                            | one JIT prompt keyed by name; the charter carries the name only     |
| workflow `mode`, `description`, `param`                                           | MCP launch metadata: `kind`, `description`, `params`                |
| `match` arms                                                                      | only the arm the caller's params select; the others compile nowhere |
| `guard`, `until`, `each`, `carry`, `resume`, `limit`, `overflow`, `halt`, `spawn` | charter attributes, verbatim, never interpreted                     |

The blindness contract: the charter carries the whole map and every inline body; dynamic bodies exist only as JIT prompts, invisible until their step is current. Unmatched match arms exist in no output at all — the flight cannot see alternate modes even as structure. The engine's blindness is preserved by the compilation's shape, not by read-time discipline: the probes lesson, applied at the source.

## What the language refuses

- No expressions: no arithmetic, no boolean operators, no interpolation, no `${…}` or `{% … %}`. Equality exists exactly once, as the `match` arm pattern between a param reference and a literal.
- No template slots in prose: prose is verbatim or it is not prose; authorial metadata lives in attributes.
- No runtime: guards are never evaluated by tooling — the LLM is the judge; the control plane's mechanical bounds (`limit`, the `each` cursor) travel as declared values.
- No backward compatibility with Nunjucks charters or XML-in-markdown: the compiler emits the charter; authors write `.qtm`.
- No `spawn` target resolution: the value is an opaque target in the interpreter's domain — out of scope. The compiler may warn on suspicious targets; it never drops them.

## Settled and open

Settled:

- One grammar owns the document; quoted binds, bare refers; position is order.
- `match`/`guard` as the two ifs, one phase per condition, no mixing.
- Compile-time versus prompt-time as closed attribute vocabularies, checker-enforced, token-rendered.
- Flat module symbol tables; directory modules merge lexically; imports splice blocks at position and symbols into scope; workflows are not importable.
- Bodies are attribute header then verbatim prose; `inline` selects the charter channel, default selects the JIT channel; both require a body.
- Params typed by `type`, `values`, `default` at the workflow boundary; caller params validated against the contract; launch metadata generated from it.
- Diagnostics follow facts-hints and warn-never-drop; errors carry remedies.

Open:

- Prose variance across modes of one workflow — current answer is shared blocks plus match dispatch in the map. If charter prose itself must vary by param, a module-level match filter over blocks is the candidate extension.
- Search integration: `description` serves hover and metadata; whether compiled modules index the way pages do is a registry question, not a language one.
- Selective import — declined; one fragment per file is the idiom. Revisit on real collision pain.
- Placement-level `inline` override — declined; delivery is a definition property. Revisit when a real step is inline in one workflow and dynamic in another.
- `spawn` target checking — warn-only, mirroring the cmds resolver.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar: constructs, levers, failure-mode tables, worked example
- `docs/261215-02-cmds-tools-dir/01-install-first-design.md` — module homes and datafiles beside pages
- `docs/261215-02-cmds-tools-dir/03-cmds-tables-design.md` — facts versus hints; warn-never-drop
- `docs/261215-02-cmds-tools-dir/04-cmds-config-paths-design.md` — engine-held fact resolution
- `docs/261214-02-loop-eval/01-design-run-1.md` — probe file model and request discipline
- `docs/261214-02-loop-eval/02-design-run-2.md` — invisibility by structure
- `docs/261214-02-loop-eval/05-probes-changelog.md` — landed probes resolver, datafile duality
