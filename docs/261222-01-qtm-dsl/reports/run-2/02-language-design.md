---
title: 'the .qtm module language'
description: 'A first-principles language design for workflow source: HCL-shaped flat declarations, two vocabularies split by consuming machine, exact-param match containers, and diagnostics as the product'
---

# The .qtm module language

A workflow source language for the qtm compiler. One module holds the control map and every step prompt; the compiler resolves, checks, and emits the charter prompt, the JIT step prompts, and the launch metadata. The runtime, the interpreter, and prompt rendering are out of scope.

Sources: the control grammar (`261210-01-control-grammer/01-spec.md`), the cmds extension (`261215-02-cmds-tools-dir/`), the probe extension (`261214-02-loop-eval/`). The worked example is `02-language-design-example/review.qtm`, built only from the control grammar's unified example.

## The problem in language terms

| Flaw in today's authoring                                        | Pressure on the language                                                                        |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Control flow in `charter.md`, prompts in `steps/*.md`            | The unit of reading must equal the unit of writing: one source carries the map and every prompt |
| Branching inside `{% include %}` and path concatenation in prose | Every target must be a declared symbol, resolved and checked before anything flies              |
| One charter per folder; modes duplicate `<workflow>` blocks      | Modes must be parameters of one module, not copies of its structure                             |
| `kind` and `params` untyped at the boundary                      | The launch contract must be declared, closed, and checked from both sides                       |

Boundary: qtm is a prompt compiler. The language's product is its static contract — what checks, what resolves, what names. Scheduling, guard evaluation, cycle cursors, and state belong to the runtime; judgment belongs to the flying LLM. Compiled output preserves the blind-flight constraint: the charter carries the map; non-inline step prompts are served one at a time, never previewed.

## Two vocabularies, one file

Every token in a module classifies by which machine consumes it. This is the design's spine — the reader can always tell what the compiler evaluates and what the flight will see.

| Vocabulary   | Words                                                                                                                     | Evaluated by                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Compile-time | `import`, `block`, `param`, `match`, `source`, `type`, `values`, `required`, `kind`                                       | The compiler, against declared params, before anything flies |
| Prompt-time  | `step`, `cycle`, `condition`, `guard`, `when`, `default`, `each`, `until`, `carry`, `resume`, `overflow`, `halt`, `spawn` | The flying LLM and the control plane, at flight time         |

The grammar's constructs keep their names. Compile-time constructs are new: they replace template mechanics, not control semantics.

## Typing discipline: facts and hints

The cmds extension draws a boundary — the engine states mechanical facts it already holds; hints travel verbatim for the flying LLM to resolve. The language generalizes that boundary into its typing rule:

- A value consumed by a machine is a fact: typed, checked, resolved at compile time.
- A value consumed by judgment is a hint: opaque prose, carried verbatim into the compiled prompt.

| Lever                                                                         | Class                                               | Type                                                           |
| ----------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------- |
| `kind`, `type`, `values`, `required`, `default`                               | fact                                                | closed enums, literals                                         |
| `limit`, `inline`                                                             | fact                                                | integer, boolean — read by the control plane                   |
| `match` tables                                                                | fact                                                | exact literals, compared by equality only                      |
| `name` labels                                                                 | fact                                                | identity keys for dynamic lookup, cmds tables, probe addresses |
| `guard`, `when` prose, `until`, `each`, `carry`, `resume`, `overflow`, `halt` | hint                                                | one checkable charter-language statement each                  |
| `prompt` bodies, `persona`, `forbidden`, `objective`                          | hint                                                | prose, verbatim                                                |
| `description`                                                                 | fact                                                | one line, for MCP launch metadata                              |
| braced words in cmds entries (`{okf}`, `{adrs}`, `{anything}`)                | fact for the two config tokens, hint for all others | unchanged from the cmds design                                 |

Choice: no expression evaluator exists anywhere in the language. `match` compares literals for equality; guards and closure statements are prose the compiler never parses. This holds the non-goal and keeps every value readable by both machines and humans.

## The module

A module is one `.qtm` file, or all `.qtm` files directly inside a directory. The two forms are identical: same declarations, same flat names, same compiled output. File granularity is an editorial choice, like Terraform's folder-level module.

- Module address = path below the workflows root. `workflows/lean/code.qtm` and `workflows/lean/code/*.qtm` both address `lean/code`.
- A directory's subdirectories are separate modules, addressable and importable.
- Sidecars ship beside the `.qtm` source and are not module surface: `_cmds/` (real files, copied as-is on install), `_probes/` (probe files and fixtures, flight-invisible).
- One `workflow` declaration per module. Its name must equal the module's last path segment; the compiler checks the echo.

Choice: one workflow per module. Modes were never separate addresses — they are param variants of one address, so they compile as `match` containers inside the one workflow. Routines that are genuinely distinct addresses (`lean/code` beside `lean/code/eval`) are nested modules that import what they share. This kills the ambiguity between `module/routine` as path and as declaration, and it keeps the address space and the symbol space in 1:1.

Choice: names are unique per kind, module-wide — across files, and across `match` variants. A name never merges namespaces because params change per launch; a symbol table that flips with params is useless to a reader and to an LSP. Step names carry the load: they key dynamic instruction lookup, `cmds` tables, and probe `writeAt` addresses. One name, one prompt, every param-set.

## Declarations

All declarations are flat and named: `kind "name" { ... }`. HCL-shaped — labels in quotes, attributes as `key = value`, heredocs for prose, single-line blocks allowed, `#` comments.

| Kind        | Scope                             | Holds                                                                 | Compiled destination                                             |
| ----------- | --------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `workflow`  | module, exactly one               | boundary attrs, prose channels, the control map                       | charter prompt + launch metadata                                 |
| `step`      | module pool, or inline in the map | `inline`, `halt`, `spawn`, `prompt`                                   | JIT step prompt, or sealed into the charter when `inline = true` |
| `cycle`     | module pool, or inline in the map | `each`, `until`, `carry`, `resume`, `limit`, `overflow`, map elements | the `<workflow>` map                                             |
| `condition` | module pool, or inline in the map | guarding or selecting form (below)                                    | the `<workflow>` map                                             |
| `block`     | module pool                       | `text`                                                                | delimiter-wrapped entries in the charter                         |
| `param`     | inside the workflow               | `type`, `values`, `required`, `default`                               | launch metadata                                                  |
| `cmds`      | module pool                       | alias entries                                                         | the step's command table at leap time                            |
| `import`    | module, any number                | `source`                                                              | nothing — it widens reference scope                              |

The control map is the ordered run of element declarations, references, and `match` containers inside the workflow body, cycle bodies, `when`/`default` bodies, and nested conditions. Source position is sequence position; prose attributes do not occupy map positions.

## Prose channels

A prose channel is an attribute whose value is either a heredoc or a block reference — never both, never composed.

| Channel                             | Owner    | Value                                      |
| ----------------------------------- | -------- | ------------------------------------------ |
| `prompt`                            | step     | heredoc or `block.name`                    |
| `text`                              | block    | heredoc                                    |
| `persona`, `forbidden`, `objective` | workflow | heredoc or `block.name`                    |
| `blocks`                            | workflow | list of block references, in charter order |

Choice: exactly one source per channel. Composition — a shared preamble plus a local body — is the include problem reborn and stays out; template slot injection is a non-goal. Sharing factors into a `block`, referenced by name, checked at compile time. This is the replacement for `{% include 'presets/' + name + '.njk' }}`: the preset becomes a named block in an imported module, and the reference resolves or the compile fails.

The compiler wraps block-sourced entries in delimiter tags carrying the block's name. Naming is the source's job; the tag format is the compiler's.

## The boundary

The workflow's first job is the launch contract:

```hcl
workflow "code" {
  kind        = "inline"
  description = "deterministic code changes with a grounded verify exit"

  param "request" {
    type     = "string"
    required = true
  }

  param "mode" {
    type    = "enum"
    values  = ["lean", "full"]
    default = "lean"
  }
```

- `kind` is required: `inline` or `agent`. The launch mode is a declared fact, not a convention held by callers.
- Param types are a closed set: `string`, `enum`, `bool`, `number`. An enum declares its values; a default fills an unsupplied param before matching.
- The leap contract is closed in both directions. Extra param keys are errors, not hints — the caller referenced a contract that does not exist. Missing required params are errors. Values outside an enum are errors.

Diagnostics at the boundary, as they read:

```text
qtm/boundary/param-undeclared  leap supplied param `verbose`
  workflow `code` (code.qtm:1) declares: request, mode
  fix: declare `param "verbose"` or drop it from the call

qtm/boundary/kind-missing  workflow `code` (code.qtm:1) declares no `kind`
  fix: `kind = "inline"` or `kind = "agent"` — the launch mode is required
```

## Match containers

The compile-time conditional. It gates map elements at the assembly site — visible in the map, exactly where a reader tracks the flow:

```hcl
workflow "code" {
  kind        = "inline"
  description = "deterministic code changes with a grounded verify exit"

  param "request" { type = "string", required = true }
  param "mode"    { type = "enum", values = ["lean", "full"], default = "lean" }

  step "ingest" {
    prompt = <<-EOT
      read the request and the working tree; state what would satisfy it
    EOT
  }

  match { mode = "lean" } {
    step "verify" {
      inline = true
      halt   = "the request is already satisfied"
      prompt = block.verify-discipline
    }
  }

  match { mode = "full" } {
    step "test-gate" {
      prompt = <<-EOT
        state the test plan before writing code; a whole new file needs no test
      EOT
    }
  }

  step "publish" {
    prompt = <<-EOT
      emit the change summary and the verification evidence
    EOT
  }
}
```

Semantics, all of it:

- A `match` table is a conjunction of `param = literal` pairs. It holds when every named param's effective value (leap param, else default) equals the literal. Equality only.
- Containers are independent gates, not a chain. There is no `else`; the ungated map is the shared spine, and each container adds its contents when it holds.
- Containers hold map elements and references only. Charter prose channels are mode-invariant; a mode that needs a different persona is a different module, sharing blocks by import.
- Match keys must be declared params of the workflow; match literals must fit the param's type. Both are compile errors, not silent no-matches.

```text
qtm/match/unknown-param  match key `mode` (code.qtm:26) names no param of workflow `code`
  declared params: request
  fix: declare `param "mode"` at the boundary, or gate on a param that exists

qtm/match/value-type  match value "docs" (code.qtm:26) is not a value of param `mode`
  declared values: lean, full
```

This is the flaw-3 fix in full: the modes share one workflow, one pool of declarations, one boundary; only the gated spans differ; and the gating vocabulary is disjoint from the control grammar's, so compile-time selection and prompt-time branching never borrow each other's words.

## The control map

Mapping from the grammar's XML to `.qtm`:

| Grammar                                     | Language                                                  | Change                                                                                                   |
| ------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `<step name="ingest" order="1">body</step>` | `step "ingest" { prompt = <<-EOT ... }`                   | `order` dropped — source position is the sequence; the compiler synthesizes `order` for the compiled map |
| `inline="true"`                             | `inline = true`                                           | unchanged lever, new meaning below                                                                       |
| `halt="..."`                                | `halt = "..."`                                            | unchanged prose                                                                                          |
| `<condition guard="..." order="...">`       | `condition "name" { guard = "..." ... }`                  | gains a name                                                                                             |
| `<condition order="..."><when>…<default>`   | `condition "name" { when "..." { ... } default { ... } }` | gains a name                                                                                             |
| `<cycle name="..." each… overflow>`         | `cycle "name" { each = "..." ... }`                       | unchanged levers                                                                                         |
| step bodies in `steps/*.md`                 | the step's `prompt` channel                               | unified — see below                                                                                      |
| `<workflow>`                                | the workflow's map                                        | one per module, at the boundary                                                                          |

Conditions get names because the flat table needs keys and probe coverage needs rename-safe addresses. Names derive from the guard when the author wants them to.

Step bodies are single-sourced. The grammar's dual rule — default steps discard their body and load `steps/{name}.md`; inline steps seal the body — was an artifact of the file split. In the language every step has exactly one prompt in source; `inline` only selects the compiled channel: sealed into the charter, or emitted as a JIT page served one step at a time. The "chatty body overrides dynamic prompt" and "silent fallback on missing prompt" failure modes cannot occur — there is no second source to conflict with, and a missing prompt is a compile error.

Cycles must not nest, directly or through conditions — now a compiler check, including across references:

```text
qtm/cycle/nested  cycle `retry` nests inside cycle `audit-files`
  path: cycle `audit-files` (map.qtm:40) → condition `route` (escalation.qtm:12) → cycle `retry`
  rule: repetition spanning boundaries is written one arc per module, joined by carry payloads
```

`spawn` is a step attribute whose value is a workflow reference — the target's module surface is imported, the reference resolves like any other, and the target's declared params are the typed payload contract the caller's prose carries values for:

```hcl
import "review" { source = "../review" }

step "fly" {
  spawn = review.workflow.review
  prompt = <<-EOT
    launch the review workflow with the request unchanged; keep the session it returns
  EOT
}
```

What is checked: the module exists, the workflow resolves, its params are known. What is not: how the launch renders, how the payload formats — interpreter territory, a non-goal. The fact/hint split holds to the end: target and contract are facts; what to pass is judgment in prose.

## cmds in the module

The cmds table lifts from `cmds.toml` into a declaration, because its binding is a symbol reference and its bug class is a name mismatch:

```hcl
step "net-state" { ... }

cmds "net-state" {
  lint {
    command  = "python3"
    filename = "mechanical.py"
    args     = ["--wiki", "{okf}", "--changed"]
  }
}
```

- The `cmds` label binds a step by name; the compiler resolves it against `step.*`. Unknown binding is a compile error with candidates — the rebinding failure the cmds changelog recorded (`mechanical` was not a charter step) becomes a diagnostic instead of a flight-time miss.
- Entry shapes are unchanged: string aliases, and table entries with `command`, `filename`, `args`.
- `filename` resolves against the module's `_cmds/` — read-time, self-healing paths, exactly as shipped.
- `{okf}` and `{adrs}` stay engine facts; every other braced word stays a verbatim hint. Unknown braced words produce no diagnostic — being hints is their job.
- Both serializations retire; the declaration is the one shape.

Choice: compile-time strict, leap-time forgiving. The compiler errors on a `filename` with no file in `_cmds/` — the author is standing right there. The leap resolver keeps the shipped warn-and-never-drop contract — a tree may have moved or gained files since compile. The gap between the two is exactly the drift diagnostics exist to surface.

## Probes outside the module

Probes stay out of `.qtm` source, deliberately. Flight-invisibility in the probe design is enforced by what the engine scans, not by politeness; in the language it is enforced by what the compiler reads. The compiler never ingests `_probes/` into the module surface or any compiled output.

The compiler does check the addresses probes use, without lifting their format:

- `writeAt` names a step — checked against the flat table.
- `covers` addresses elements. The language moves addresses from order-based (`4`, `4.overflow`) to name-based (`cycle.audit-files`, `escalate-unreadable`), so coverage survives insertion and rename. Legacy order addresses lint as deprecated.

Name-based addresses are why elements are named at all levels — conditions included. Rename is then a workspace-wide mechanical edit, and probe files participate as reference sites, not declarations.

## Imports

```hcl
import "shared" { source = "../shared" }
```

- `source` is module-relative; it must resolve to a `.qtm` file or a directory of them. Missing source is a compile error; import cycles are compile errors with the full path named.
- References are kind-qualified: `step.publish` locally, `shared.step.publish` through an import label. The kind and module sit inside the reference syntax, so tools classify a reference before resolving it.
- A module's surface is its own declarations; imports are not transitive.
- Two imports sharing a label collide — the label is a namespace, enforced.

One mechanism carries all cross-module coupling: import plus a flat, kind-qualified reference. Includes, computed path concatenation, and spawn-target strings all become the same checked move.

## The static pass

Static invariants are param-independent — LSP diagnostics never flip when a leap param changes. The match pass runs per launch, on top of a symbol table that is already whole.

| Rule                               | Error id                                            | Message shape                                                    |
| ---------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------- |
| one workflow per module            | `qtm/module/duplicate-workflow`                     | both sites named; split routines into nested modules             |
| workflow name = module segment     | `qtm/module/name-mismatch`                          | declared name and module path; rename one                        |
| names unique per kind, module-wide | `qtm/name/duplicate`                                | both sites; names are stable keys for instructions, cmds, probes |
| references resolve                 | `qtm/ref/unresolved`                                | the reference, its site, nearest declared candidate              |
| condition forms never mix          | `qtm/condition/form-mix`                            | which form tokens appear; the two legal shapes restated          |
| selecting form carries `default`   | `qtm/condition/default-missing`                     | the condition; first-match-with-default restated                 |
| guard prose non-empty              | `qtm/condition/guard-empty`                         | the site                                                         |
| no cycle nesting, through any path | `qtm/cycle/nested`                                  | full element path                                                |
| step has exactly one prompt        | `qtm/step/prompt-missing`, `qtm/step/prompt-double` | the step; heredoc or one block reference                         |
| match keys are declared params     | `qtm/match/unknown-param`                           | declared param list                                              |
| match literals fit types           | `qtm/match/value-type`                              | declared values                                                  |
| cmds label binds a real step       | `qtm/cmds/unknown-step`                             | declared step names, nearest candidate                           |
| cmds `filename` exists in `_cmds/` | `qtm/cmds/missing-file`                             | the module's `_cmds/` listing                                    |
| imports resolve; no cycles         | `qtm/import/missing`, `qtm/import/cycle`            | the path; the cycle chain                                        |
| attributes are a closed set        | `qtm/attr/unknown`                                  | the attribute, nearest legal name — `inlline` suggests `inline`  |
| boundary complete and closed       | `qtm/boundary/*`                                    | see the boundary section                                         |

Closed-world attributes make nothing inert: every word in a module is either load-bearing or an error with a suggested fix. Comments are the sanctioned exception.

Error messages are the product. Each diagnostic carries site, construct, the rule in one sentence, and the fix. The grammar's spec sentences — never mix forms, cycles must not nest, the selecting form carries default — become error ids instead of prose a reviewer has to remember.

## The symbol table

One flat map. Key = dotted path; value = kind, name, site (file, range), one-line summary, reference sites.

| Key                                                                              | Declares                                      |
| -------------------------------------------------------------------------------- | --------------------------------------------- |
| `workflow.code`                                                                  | the module's workflow                         |
| `step.ingest`, `condition.route`, `cycle.audit-files`, `block.verify-discipline` | module-pool and inline declarations alike     |
| `param.mode`                                                                     | workflow boundary                             |
| `cmds.net-state`, `cmds.net-state.lint`                                          | command bindings and alias entries            |
| `review.step.publish`                                                            | an imported module's surface, under its label |

| LSP feature      | Backed by                                                                                     |
| ---------------- | --------------------------------------------------------------------------------------------- |
| hover            | kind, name, site, prompt first line, reference count                                          |
| go-to-definition | reference site → declaration site, cross-file, cross-module                                   |
| rename           | declaration + every reference, workspace-wide; probe addresses participate as reference sites |
| diagnostics      | the static pass, param-independent                                                            |
| outline          | the module's declarations in file order                                                       |

## Compilation contract

What each construct contributes — the mapping the compiler (out of scope) implements:

| Source                                            | Compiled destination                                                      |
| ------------------------------------------------- | ------------------------------------------------------------------------- |
| workflow boundary (`kind`, `description`, params) | launch metadata for the MCP surface                                       |
| `persona`, `forbidden`, `objective`, `blocks`     | charter prompt sections; block entries delimiter-wrapped                  |
| the map, post-match                               | the charter's `<workflow>` block, orders synthesized from source position |
| each step's `prompt`, `inline` unset              | one JIT step prompt, served one at a time — the blind-flight constraint   |
| each step's `prompt`, `inline = true`             | sealed into the charter's map                                             |
| `cmds` declarations                               | the leap-time command table, read-time `_cmds/` resolution unchanged      |
| `import`, `match`, `param`                        | nothing emitted — compile-time only                                       |

## Non-goals, held

| Non-goal                                      | How the design holds it                                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| deterministic runtime execution               | no constructs describe execution; guards, cycles, halts compile into prompt text for the runtime to fly |
| Nunjucks / XML-in-markdown compatibility      | clean cut; the grammar's semantics carry over, the syntax does not                                      |
| interpreter rendering for `spawn` and targets | spawn is a checked reference; rendering is unnamed                                                      |
| expression evaluator                          | `match` is literal equality tables; no operators exist anywhere                                         |
| template slot injection                       | one prompt per channel, heredoc or single block reference                                               |
| the runtime, the interpreter                  | the compiler is the only machine this design defines; it emits prompts and metadata                     |

## Open questions

- Reference verbosity for workflows: `review.workflow.review` is uniform but repeats the module name when labels match modules. An elided `review.workflow` form is on the table.
- Upward imports (`source = ".."`) are legal but unproven as a convention for nested routines sharing a parent pool.
- Probe address migration: order-based to name-based needs a one-time rewrite tool across existing `_probes/`, and the coverage semantics of `4.overflow` (a lever, not an element) need a settled name form.
- File naming conventions inside multi-file modules (`main.qtm` first, per-construct files?) are a style question the language should eventually answer with a lint, not a rule.
- Whether `description` should also accept a block reference, for workflows sharing a persona-and-identity kit across modes.
