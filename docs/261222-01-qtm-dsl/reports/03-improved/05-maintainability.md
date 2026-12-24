# Maintainability

Lens: maintainability. The reader of this design is the engineer who arrives two years after the authors left, with no context and a deadline. They open a workflow they have never seen, must change one behavior, and ship the same day.

Three questions decide whether that day succeeds:

| Question                      | What answering it requires                 |
| ----------------------------- | ------------------------------------------ |
| What is this workflow?        | one readable source, not a folder tour     |
| What does it join to?         | declared targets, not string conventions   |
| What breaks if I change this? | a tool that answers before the flight does |

Maintainability, for this reader, is edit-time answers. The current format answers all three at flight time.

## The problem, from the sources

### The map and the prompts live in different files

`charter.md` holds the `<workflow>` control map. `steps/*.md` hold the step instructions. The join key is `step.name` — the control grammar gives `name` the dual role of identity and dynamic instruction key. Nothing checks the join: a rename in the charter orphans a steps file, and the orphan surfaces when the control plane loads the instruction mid-flight.

Each default step also carries two texts: the charter body, which the grammar discards at execution time, and the steps file, which is the real instruction. Nothing keeps them consistent. The discarded body is documentation that rots.

Reading cost: one workflow is N+1 files joined by an implicit key. The late maintainer greps a step name and finds either nothing or several near-matches.

### Branching lives in the assembler, not in the grammar

The control grammar declares runtime branching: `condition` with named guards, two forms, never mixed. Which files compose the charter is decided by Nunjucks instead — conditional `{% include %}` tags with computed paths such as `'presets/' + name + '.njk'`.

The set of possible charters is therefore declared nowhere. Only rendering reveals it, and rendering happens in flight. A wrong preset name fails at render time. The maintainer cannot enumerate the variants without executing the template in their head. The grammar governs the flight's shape, not the build's.

### Mode variants duplicate the whole workflow block

One charter per folder forces multi-mode workflows to repeat the `<workflow>` block inside `{% if %}` and `{% elif %}` branches. The copies drift: a step lands in one branch only, order numbers diverge, a guard is edited on one side.

The mode delta itself becomes an XML diff between near-identical blocks — unreviewable. The two copies share no identity: renaming a step in one branch leaves the other untouched.

### The launch contract is undeclared

Launch mode (`inline` or `agent`) and caller `params` are consumed — templates dereference them, callers pass them — but never declared. A typo'd parameter renders empty output instead of an error. No tool can display the contract, and the maintainer cannot find valid params or callers by reading the workflow.

### The workflow folder is five formats with five join conventions

From the two extensions, a workflow folder is `charter.md` (XML in markdown plus Nunjucks), `steps/*.md`, `cmds.toml` (`[step.alias]` tables keyed by step name, `filename` resolved against `_cmds/`), and `_probes/` (probe pages with `covers` order addresses into the `<workflow>` block, `writeAt` step names, `_fixtures/` trees).

Every cross-file join is a string or an integer. None is checked. Each fails silently or at flight time. The sharpest: probe `covers` is an order address (`3`, `4.overflow`) into a block keyed by names. Inserting a step renumbers the block and silently mis-aims every probe in the suite — the eval's ground truth breaks on the most routine edit.

### The shared disease

Every problem above is one problem: the charter is simultaneously source and artifact. The agent should receive one resolved charter; the maintainer needs the whole design — variants, shared fragments, joins, the launch contract. One format serves both audiences badly. The agent reads authoring machinery — template conditionals, include paths, both mode branches — as noise. The maintainer reads agent-bound prose with no symbols.

### The constraint the design must preserve

Boundary: agents fly blind to upcoming steps; compiled output must preserve that. The maintainer's format must therefore carry strictly more information than the agent's. The compiler is a one-way valve: the full graph is visible at compile time; exactly one resolved variant is emitted.

## The language

### Stance

`qtm` separates source from artifact. A module of flat named declarations compiles into the artifacts the runtime already consumes — a charter prompt per workflow, one prompt per step with `inline = false`, structured launch metadata — plus `cmds.toml`, absorbed from the cmds extension.

Choice: HCL is the register. Freeform enough for prose bodies, strict enough for a single-pass parser, folder-level modules, flat namespace. Declarations are `kind "name" { ... }`; bodies are heredocs; composition is by reference.

### Module model

- One `*.qtm` file is a module. A directory of `*.qtm` files is the same module: names are unique per kind across the directory, and declaration order is free.
- Imports are module-relative paths, nothing else. The installed tree copies as-is — the cmds extension's install rule — so relative imports survive install and moves; read-time resolution self-heals where baked paths go stale.
- The import graph must be acyclic. Cycles are diagnostics.

### Declarations

| Kind        | Attributes                                              | Body                                        | Emits                                                                           |
| ----------- | ------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------- |
| `workflow`  | `kind` (inline or agent), `description`                 | `param`, block refs, control refs, `match`  | charter prompt, launch metadata                                                 |
| `block`     | —                                                       | prompt heredoc                              | charter section; `persona`, `forbidden`, `objective` reserved, presence checked |
| `step`      | `inline`, `halt`, `spawn` (workflow ref)                | prompt heredoc, `cmd`                       | just-in-time prompt, or inline map body                                         |
| `condition` | `guard` (guarding form only)                            | `when` arms plus `default` (selecting form) | `<condition>` element                                                           |
| `cycle`     | `each`, `until`, `carry`, `resume`, `limit`, `overflow` | control refs, `match`                       | `<cycle>` element                                                               |
| `import`    | `source`                                                | —                                           | symbols under `alias/name`                                                      |

Nested declarations: `param` (`values`, `default`) inside `workflow`; `cmd` (`command`, `filename`, `args`) inside `step`.

The control grammar's construct names and lever semantics carry over unchanged: `name`, `order`, `inline`, `halt`, `each`, `until`, `carry`, `resume`, `limit`, `overflow`, `guard`, `when`, `default`. The grammar keeps its name and can be defined outside the workflow: every declaration lives at module top level, and workflows compose them by reference.

A step referenced from two workflows or two branches is one symbol with two references — the reuse the one-charter-per-folder format cannot express, expressed.

Order is derived from statement position within each container, numbered per container, matching the grammar's per-container `order`. Position is the source; numbers are emission. Ordering drift stops being possible in source.

The mode-duplication fix and the launch contract, in one screen (illustration, not the worked example):

```qtm
import "os" {
  source = "../_os"
}

block "persona" {
  body = <<-EOF
    You are the flywheel's code reviewer.
  EOF
}

workflow "audit" {
  kind        = "agent"
  description = "Audit a diff against charter rules."

  param "mode" {
    values  = ["lean", "full"]
    default = "lean"
  }

  block os/forbidden
  block persona
  block objective

  step ingest
  match mode {
    lean {
      step quick-check
    }
    full {
      condition triage
      cycle audit-files
    }
  }
  step publish
}
```

A step that launches another workflow:

```qtm
step "fan-out" {
  spawn = lint-suite
  body = <<-EOF
    Split the targets and launch the lint suite.
  EOF
}
```

### References and the flat symbol table

Flow bodies are ordered lists of reference statements: `step ingest`, `condition triage`, `cycle audit-files`. References are kind-qualified; names are unique per kind per module; imported symbols are `alias/name`.

The symbol table is one flat map — (module, kind, name) → declaration — plus a reference index per declaration. It is the whole backing store for tooling; no second representation exists.

### The two times

| Construct                                               | Resolved     | Effect on the emitted charter                                                   |
| ------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------- |
| `import`                                                | compile time | symbols enter the table; no trace in prompts                                    |
| `block`                                                 | compile time | body emitted as a charter section                                               |
| `match` on `param`                                      | compile time | one arm's references enter the flow; other arms never emit                      |
| `guard`                                                 | prompt time  | emitted as `condition`/`when` guard attribute; the agent evaluates it in flight |
| `each`, `until`, `carry`, `resume`, `limit`, `overflow` | prompt time  | emitted as `cycle` attributes                                                   |
| `halt`                                                  | prompt time  | emitted as `step` attribute                                                     |
| `spawn`                                                 | prompt time  | declared launch edge; rendering out of scope                                    |

Boundary: everything the agent receives passes through emission. Compile-time constructs resolve away before emission, so the author's powers — imports, params, variants, sharing — cannot reach the flight. `match` is invisible selection: the agent sees the selected steps, never the alternatives. `guard` is visible selection: the agent sees and evaluates the branch in flight. Confusing the two is the one deep misuse the language cannot prevent; it is named here instead.

Params are enums — `values` plus optional `default` — and nothing else. Choice: the only consumer of a param is exact-match selection, and template injection into bodies is a non-goal; a type wider than a closed set has no consumer. `default` makes the param optional. Omitting it makes the param required, and compiling without a required param is a diagnostic.

### Emission rules

1. Section order is fixed by the compiler: `persona`, `forbidden`, `objective`, other blocks in reference order, then the `<workflow>` map. Presence of the three reserved blocks is checked per workflow.
2. A step without `inline` emits its body to `steps/<name>.md` and an empty map element. The grammar's discard rule becomes vacuous for compiled charters — the discarded body is deleted from the language. Choice: the map the agent reads carries names, guards, and control shape; the instruction arrives just in time; superseded prose stops costing flight tokens; the charter-body-versus-steps-file drift becomes impossible because both emissions come from one text.
3. A step with `inline = true` emits its body as the map element's text and no steps file.
4. Order numbers are computed from statement position, per container.
5. `match` arms resolve at compile; unmatched arms leave no trace.
6. `cmd` declarations emit to `cmds.toml` in the extension's two shapes. `filename` still resolves against the module's `_cmds/` at read time, `{okf}` and `{adrs}` still resolve from config paths, other `{braced}` words remain hints, and a missing `_cmds` file still warns without dropping — the cmds extension's contract, carried over.
7. Launch metadata emits per workflow: `kind`, `description`, `params` with values and defaults.

### Diagnostics

The control grammar made failures loud at flight time. `qtm` makes them early at edit time.

| Failure mode                                                            | Diagnostic                              | Severity      |
| ----------------------------------------------------------------------- | --------------------------------------- | ------------- |
| rename misses a reference                                               | undeclared symbol at the reference site | error         |
| two declarations, one name                                              | duplicate symbol in module              | error         |
| condition mixes `guard` with `when` arms                                | mixed condition forms                   | error         |
| selecting condition without `default`                                   | missing default arm                     | error         |
| `cycle` referenced inside a cycle body, directly or through a condition | nested cycle                            | error         |
| reference resolves to the wrong kind                                    | wrong kind for symbol                   | error         |
| default step without a body                                             | missing just-in-time prompt             | error         |
| `match` on an undeclared param                                          | unknown param                           | error         |
| match arm value outside the param's `values`                            | arm value not declared                  | error         |
| caller omits a required param                                           | missing required param                  | error         |
| import cycle between modules                                            | import cycle                            | error         |
| `spawn` target missing                                                  | unknown workflow                        | error         |
| workflow spawns itself transitively                                     | spawn cycle                             | error         |
| declaration referenced nowhere                                          | unreferenced declaration                | warning       |
| `cmd` filename missing from `_cmds/`                                    | missing `_cmds` file                    | warning       |
| probe `covers` names no live symbol                                     | unresolved probe coverage               | error at lint |

### Tool surfaces

| LSP capability   | Backing                                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| hover            | symbol table entry: kind, name, attributes, first body line                                                                           |
| go-to-definition | reference to declaration, cross-module through the import chain                                                                       |
| rename           | declaration plus reference index; kind-qualified names keep renames unambiguous; `_probes/` frontmatter edits are an opt-in text pass |
| completion       | after a kind keyword, the kind's symbols in module and imports                                                                        |
| diagnostics      | the table above, single pass                                                                                                          |

Single-pass parsing suffices: no macro expansion, no template evaluation, no expression evaluation. The import graph is acyclic, so load order is trivial. New declaration kinds join a kind registry without touching the resolver; new prompt-time attributes are new emissions only.

GUI: every declaration is one form (attributes) plus one ordered child list (references and match arms). The symbol table is the palette; the reference list is a drag-to-reorder column; match arms render as radio groups over the param enum; diagnostics are decorations; the compiled charter is a preview pane. No construct requires a formula editor, because the language has no formulas.

### The extension joins

The `cmds.toml` `[step.alias]` key becomes a `cmd` declaration nested in the step, so the join is structural:

```qtm
step "verify" {
  cmd "quick" = "tsc -p . --noEmit"
  cmd "full" {
    command  = "nx"
    filename = "affected-build.mjs"
    args     = ["--all", "{okf}"]
  }
  body = <<-EOF
    Verify the build before publishing.
  EOF
}
```

`_probes/` stays sibling markdown. Flight-invisibility by `_` prefix and folder is the eval design's sharpest rule, and this design does not touch it. What changes is addressing: probe `covers` and `writeAt` reference symbol names with dotted sub-paths — `lint-docs.halt`, `audit-files.overflow` — instead of order addresses, and the lint resolves them against the symbol table. Inserting a step stops renumbering the eval's ground truth.

### What the language refuses

- No expressions, no evaluator: every reference resolves by table lookup, so every tool question is decidable in one pass. This is also the grammar's own rule — conditions are checkable statements, never expressions.
- No template injection into bodies: bodies are literal, and a diff on a step is a diff on its prompt. A mode that needs different prose declares two blocks and selects by `match`.
- No runtime semantics: the language promises emission, not execution. Scheduling, state, and handoff payloads remain the harness's.

## Worked example

`examples/05-maintainability/` holds `diff-review.qtm` — the control grammar's unified example translated into `qtm` — and `compiled/`: the charter prompt, the four just-in-time step prompts, and the launch metadata. The emitted `<workflow>` element carries the same steps, guards, cycle levers, and halt reasons as the grammar's own example.

## Boundary decisions

| Decision                                           | Rationale                                           | Reversal cost                                                          |
| -------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------- |
| discarded charter bodies deleted from the language | superseded prose costs flight tokens and rots       | re-emit bodies into map elements; one emission rule                    |
| params are enums only                              | exact match is a param's only consumer              | widen the param schema; match syntax unchanged                         |
| probes stay sibling markdown                       | flight-invisibility by physics, not by promise      | move probe pages into `qtm`; the join check already exists             |
| `cmd` absorbed into steps, emitted as `cmds.toml`  | the `[step.alias]` join becomes structural          | keep authored `cmds.toml`; drop `cmd` declarations                     |
| imports relative only                              | installed trees copy as-is; relative survives moves | add root tokens; the cmds extension's stale-baked-path warning applies |
| names unique per kind, references kind-qualified   | renames stay unambiguous                            | merge namespaces; qualify references by context                        |

## What this design does not solve

- Guard prose remains judgment. Whether a guard is checkable is an authoring discipline the language can lint for shape, not for truth.
- `spawn` rendering and target formatting are out of scope by the given boundary.
- Body variance across modes is reference-grained — two blocks selected by `match`, never parametrized prose — the direct cost of refusing template injection.
- The eval's comparability keys, noise floors, and judge rubrics are untouched; this design changes their addressing, not their semantics.

References: `261210-01-control-grammer/01-spec.md` (grammar, levers, unified example), `261215-02-cmds-tools-dir/01,03,04` (installed homes, cmds tables, config paths), `261214-02-loop-eval/01,03` (probe files, covers addresses, flight-invisibility), the `qtm` DSL problem statement.
