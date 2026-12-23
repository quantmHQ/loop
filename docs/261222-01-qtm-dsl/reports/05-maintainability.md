---
title: 'qtm dsl — maintainability'
description: 'A .qtm module language designed from the control grammar, the cmds extension, and the probe extension: flat named declarations, one reference skeleton per workflow, compile-time match separated from prompt-time instructions.'
---

# qtm dsl — maintainability

## The reader the design serves

The reader is the engineer who arrives two years late, with no context and a deadline. Every construct below is chosen so that reader can answer three questions in one sitting: what does this workflow do, where does each instruction live, and what can I change without reading the runtime.

The four structural flaws, priced as reader costs:

| Flaw                                                                  | What the reader pays                                                                                                             |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| control map in `charter.md`, prompts in `steps/*.md`                  | a cross-file join held only by name; the charter's `<step>` bodies are discarded at runtime, so the file the reader trusted lies |
| conditional `{% include %}` and `'presets/' + name + '.njk'` in prose | valid targets are unknowable from the source; a typo surfaces at render time, mid-flight                                         |
| one charter per folder, multi-mode via `{% if %}`/`{% elif %}`        | an N-mode workflow carries N `<workflow>` copies; a shared edit must land N times, or lands once and silently diverges           |
| untyped `kind` and `params` at the boundary                           | the launch surface is folklore — which params exist, what values they accept, who launches inline                                |

Boundary lines:

- qtm is a prompt compiler, not an execution engine. This design defines the source language and its checkable shape; how the compiler renders a prompt is out of scope.
- Compiled output preserves flight blindness. The charter prompt carries the control map — names, guards, position — and never the upcoming steps' prompts. Those compile to just-in-time step prompts, loaded one per step.
- There is no runtime, no interpreter, and no expression evaluator in this design. Selection is declared, never computed.

## The module

A module is a single `*.qtm` file or a directory of `*.qtm` files. The two forms are semantically identical: one flat namespace, no file scoping, file names carry no meaning. Splitting a module across files is an editorial act, not a structural one.

The module's slug is the terminal path stem — folder name or file name. A single-file module and a directory module claiming the same slug at one resolution root collide and fail loudly. Modules resolve from installed homes only, unchanged: `{project}/.agents/quantm/workflows` wins over `~/.agents/quantm/workflows`.

Data sidecars attach to the directory form:

| Sidecar                   | Role                                 | Visibility                                                    |
| ------------------------- | ------------------------------------ | ------------------------------------------------------------- |
| `_cmds/`                  | script files named by `cmd.filename` | engine-resolved fact; never prompt content                    |
| `_probes/` + probe tables | eval fixtures, oracles, intent       | flight-invisible by `_` prefix; unreachable from the language |
| `fixtures/`               | probe working directories            | runner only                                                   |

A single-file module is sidecar-free by definition: sidecars need a module directory to live in. The file/dir equivalence holds for declarations, namespace, and outputs — sidecar residency is a property of the folder form.

## Declarations

One shape everywhere: `kind "name" { ... }`. Blocks hold attributes (`name = value`) and nested blocks. Values are quoted strings, numbers, `true`/`false`, string lists, and heredocs (`<<EOF`, indented `<<-EOF`). Comments start with `#`.

There are no expressions. A reference is a block label, never a computed string.

| Declaration                      | Declares                                          | Compiles toward                                               |
| -------------------------------- | ------------------------------------------------- | ------------------------------------------------------------- |
| `workflow`                       | the launch boundary and the ordered flow skeleton | launch metadata + the `<workflow>` map in the charter prompt  |
| `step`                           | one instruction: prompt, routing, halt, commands  | JIT step prompt, or sealed body in `<workflow>` when inline   |
| `cycle`                          | guarded repetition and its levers                 | the `<workflow>` map                                          |
| `condition` / `when` / `default` | declared selection, prompt-time or compile-time   | the `<workflow>` map; `match` branches prune before it exists |
| `block` / `entry`                | charter prompt sections and their wrapped units   | charter prompt, delimiter-wrapped                             |
| `param`                          | one typed launch parameter                        | launch metadata                                               |
| `import`                         | a foreign module's symbols, qualified             | the symbol table only                                         |
| `cmd`                            | one command alias inside a step                   | the step's compiled surface                                   |

### workflow

One `workflow` per module. Its label is the module's launchable symbol and a valid `spawn` target. It carries the launch boundary — `kind`, `description`, `param` children — and its body is the ordered reference skeleton: the control map, nothing else.

`kind` is `"inline"` or `"agent"`, default `"agent"`, matching today's frontmatter semantics. `description` is the launch surface shown by `loops`; absent is a warning, not an error.

### step

A step declares its instruction once: `prompt` (required), `inline` (bool, default `false`), `halt` (charter-language reason), `cmd` children, and optionally `spawn`.

Routing: with `inline` omitted, the prompt compiles to a just-in-time step prompt — one file per step, loaded when the step runs, the step's name as load key. With `inline = true`, the prompt seals into the charter's `<workflow>` as the complete instruction.

Today's default discards the `<step>` body and loads `steps/<name>.md` by name, so the charter body the reader reads is dead weight. Here the declaration is the single source; the `inline` lever only chooses where it lands. The grammar's failure pair — chatty body overriding the dynamic prompt, silent fallback on a missing prompt — collapses into one rule: a step without `prompt` is a compile error; missing instructions fail loudly.

### cycle

Attribute names are unchanged from the grammar: `each`, `until`, `carry`, `resume`, `limit` (number), `overflow`. All are prompt-time instructions, compiled into the map verbatim for the flying LLM. Cycles must not nest within cycles, directly or through conditions — a static invariant.

### condition

The grammar's two forms are kept, plus one compile-time twin:

- Guarding form: `guard = "..."` plus direct child references. No `when`, no `default`. The guard is one checkable statement in charter language, evaluated by the flying LLM.
- Selecting form: `when` children plus `default`, no direct children, no own `guard`. First true guard runs its branch; otherwise `default` runs. Exactly one branch runs.
- Compile-time twin: `match { param = "value" }` — exact param equality, evaluated by the compiler against launch params. A branch that does not match is pruned from the compiled prompt entirely. Two attributes in one `match` must both equal; conjunction is the block's shape, not an operator.

Rules: a selector — a guarding condition or a `when` — carries exactly one of `guard` or `match`, never both. All `when` children of one selecting condition use the same mechanism. `match` keys must reference declared `param` symbols, and values must fall inside the param's `values` set when one is declared.

`match` replaces the template branch: the multi-mode workflow that today duplicates `<workflow>` inside `{% if %}`/`{% elif %}` declares one workflow whose matched branches share flat step references.

### when / default

`when "label"` carries a selector and child references. `default` carries child references only; it is structural, unnamed, at most one per selecting condition. Labels exist for diagnostics — a branch that can never be reached can be named in the error.

### block / entry

`persona`, `objective`, and `forbidden` are reserved block names — the charter's fixed slots, at most one each. Freeform blocks compile after them, in declaration order. A block holds either `text` (heredoc) or `entry` children, never both.

An `entry` is one unit the compiler wraps in a delimiter tag — the atomic item of a section. Named, so a diagnostic can cite it: `forbidden.scope` is ambiguous, `entry "scope"` in block `"forbidden"` is a place a reader can jump to.

### param

One typed launch parameter: `type` is `string`, `number`, `bool`, or `list`; `values` is an optional closed set; `default` is a literal of the type. Params are the typed boundary: launch params are checked against declarations before any prompt exists — unknown param, wrong type, value outside `values` — and fail loudly.

A `match` that references a param with no value supplied and no default fails the compile rather than silently missing every branch.

### import

`import "presets" { source = "./presets" }` — the path resolves against the module root. Imported symbols join the flat table qualified by the import's label: `presets.lint-docs`.

This is flaw two's fix. The include-and-concatenate pattern — `'presets/' + name + '.njk'` buried in prose — is replaced by declared targets: the set of valid references is the imported module's declarations, enumerable in the editor, checked at compile. An unresolved qualified reference is a compile error, not a render-time miss in flight.

### cmd

The cmds extension's table shape, relocated from `cmds.toml` into the step it belongs to:

```hcl
step "build" {
  prompt = "build the affected targets"
  cmd "quick" {
    command = "tsc -p . --noEmit"
  }
  cmd "full" {
    command  = "nx"
    filename = "affected-build.mjs"
    args     = ["--all"]
  }
}
```

`command` is required; `filename` names a file in the module's `_cmds/`; `args` are hints, traveling verbatim for the flying LLM to resolve. The string shape collapses into `command`-only. The stage 03 boundary holds: engine-held facts resolve where the engine holds them, hints stay hints, anomalies warn loudly and never drop an entry. When path and token resolution happens — read time or compile time — is compiler territory and stays out of scope here. The join is what the language fixes: the alias lives inside its step, so the step and its commands cannot drift apart by a name mismatch.

### spawn

A step attribute whose value is a workflow symbol reference, local or imported. The compiler checks the reference resolves; everything else — rendering, execution, parametrization — is the interpreter's, out of scope. The language's whole job for `spawn` is making its valid targets declarable and checkable, the same move `import` makes for includes.

## Compile-time vs prompt-time

The separation is the design's spine:

| Layer        | Constructs                                                                        | Effect                                                                   |
| ------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| compile-time | `import`, `block`, `param` matching via `match`, symbol resolution, invariants    | decides what exists in the compiled prompt                               |
| prompt-time  | `guard`, `until`, `each`, `carry`, `resume`, `limit`, `overflow`, `halt`, `spawn` | instructions the flying LLM evaluates; compiled into the prompt verbatim |

`inline` is the routing lever between the layers: a compile-time placement decision about prompt-time content.

One sentence each: `match` prunes; `guard` instructs. A branch eliminated by `match` never exists in any prompt; a guard-eliminated branch exists in the map and instructs the LLM not to take it.

The compiler's ordering is given: resolve references, check invariants, evaluate matches, wrap entries. The consequence is load-bearing: pruned branches are still fully checked. A mode that did not launch in this flight must still parse, resolve, and nest legally — the two-years-late reader editing an unflown mode gets the same diagnostics as the flown one.

## The symbol table

Flat addressables: `workflow`, `step`, `cycle`, `condition`, `block`, `param`, `import` — module-global, one namespace across all files. Parent-scoped leaves: `when` (inside a condition), `entry` (inside a block), `cmd` (inside a step), addressed `parent.label` — the same qualification `cmds.toml` uses for `[step.alias]`. No file scoping anywhere.

| LSP operation    | Mechanism                                                                             |
| ---------------- | ------------------------------------------------------------------------------------- |
| hover            | label plus declaration attributes at the definition site                              |
| go-to-definition | reference label resolved through the flat table                                       |
| rename           | symbol rename rewrites every reference label; the `cmd` join rides along structurally |
| completion       | declared symbols plus import-qualified symbols — enumerable, no string conventions    |

## Static invariants

| Check                                                                                                | Severity            |
| ---------------------------------------------------------------------------------------------------- | ------------------- |
| duplicate flat symbol names, module-wide                                                             | error               |
| unresolved reference, including import-qualified                                                     | error               |
| `import` source that is not a module                                                                 | error               |
| `workflow` count other than one per module                                                           | error               |
| `cycle` nested in `cycle`, directly or through conditions                                            | error               |
| guarding form holding `when`/`default`, or selecting form holding direct children or its own `guard` | error               |
| selector with both `guard` and `match`, or with neither                                              | error               |
| selecting condition mixing `guard`-whens and `match`-whens                                           | error               |
| `match` key not a declared param, or value outside declared `values`                                 | error               |
| `step` without `prompt`                                                                              | error               |
| `param` shape mismatch — type, values, default                                                       | error               |
| `block` holding both `text` and `entry` children                                                     | error               |
| `cmd.filename` absent from the module's `_cmds/`                                                     | warning, entry kept |
| declaration never referenced                                                                         | warning             |
| `workflow` without `description`                                                                     | warning             |

## The four flaws, resolved

| Flaw                                                   | Mechanism                                                                                                                      | Reader gain                                                                            |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| control map and prompts split across files             | one declaration per step; the workflow block is a reference skeleton; `prompt` is the single source both surfaces compile from | the map fits one screen; every prompt is one jump away, and what is read is what flies |
| includes and path concatenation in prose               | `import` plus qualified flat references; valid targets are declarations                                                        | targets enumerable and compile-checked; no render-time misses                          |
| one charter per folder, duplicated `<workflow>` blocks | module = file or directory; shared steps declared once, referenced per matched branch                                          | an N-mode flow declares each step once; modes differ by reference lists, not copies    |
| untyped `kind` and `params`                            | `kind`, `description`, `param` declared on the workflow; checked before any prompt exists                                      | the launch surface is readable from the source, and wrong launches fail before flight  |

## Worked example

`05-maintainability-example/code-review.qtm` is the control grammar's unified example ported whole. Nothing was added beyond names the design requires: a workflow label, labels for the two anonymous conditions, a label for the one `when`. All prompts, guards, levers, and the halt reasons are verbatim from the grammar's spec.

| XML today                                               | `.qtm`                                                                          |
| ------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `<workflow>` with `order` attributes                    | `workflow "code-review"` block; position replaces `order`                       |
| `<step name="ingest" order="1">` plus `steps/ingest.md` | `step "ingest" { prompt = ... }` plus a `step "ingest"` reference at position 1 |
| body discarded at runtime (inline omitted)              | the prompt compiles to the JIT step prompt — nothing is discarded               |
| `inline="true"`                                         | `inline = true`; the prompt seals into the charter's map                        |
| `halt="..."`                                            | `halt = "..."`                                                                  |
| `<condition guard="...">` with children                 | `condition "label" { guard = ..., child references }`                           |
| `<condition>` with `<when guard>` + `<default>`         | `condition "label" { when "label" { guard = ... }, default { ... } }`           |
| `<cycle each/until/carry/limit/overflow>`               | `cycle "name"` with the same attributes and child references                    |
| name-matched join to `steps/*.md`                       | structural: the reference resolves in the flat table                            |

The example is one file deliberately: flaw one's fix is visible — control map and every prompt in one source, joined structurally. Splitting the module across files is available when bulk demands it, and costs nothing semantically.

## What the language refuses

- No expression evaluator: no `${...}`, no `{% ... %}`, no arithmetic, no boolean operators. Conjunction exists only as a `match` block's shape.
- No template slot injection: prompt strings are literal. The compiler wraps and places; it never fills.
- No runtime semantics: `guard`, `until`, `each`, `carry`, `halt`, `spawn` are declarations the interpreter renders. This design fixes their names, their carriers, and their checkable shape — nothing more.
- Probes are unreferenceable: no declaration kind reaches `_probes/`. Flight-invisibility is structural — the gamification failure the probe extension exists to prevent cannot be authored from the language.
- No backward compatibility: Nunjucks templates and XML-in-markdown charters compile out. Migration is a port, not a bridge.

## Open questions

- `match` sits on both the guarding condition and the `when`; one carrier may be enough.
- `spawn` parametrization is deferred to the interpreter design, where its rendering already lives.
- Freeform block order across files is declaration order — deterministic but positional; untested beyond small counts.
- Whether the `list` param type is needed is unresolved from the sources; `leap({probes})` suggests one param whose value is a selection.
- Reserved block names fix the charter's slots; whether a module may rename them is unasked and unanswered.
