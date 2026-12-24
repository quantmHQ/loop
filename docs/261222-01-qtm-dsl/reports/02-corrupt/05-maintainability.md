---
title: 'qtm dsl — maintainability design'
description: 'a .qtm module language — flat named declarations, compile-time reference integrity, param-matched mode branches, a typed launch boundary; the workflow reads in one module and an edit touches one line'
---

# qtm dsl — maintainability design

## The problem, designed

The four flaws share one shape: workflow facts — control flow, instruction targets, mode branches, the launch contract — are encoded as strings inside prose, outside any checked namespace.

| Flaw                                                        | Cost to the reader                                                    | When it fails                                                                         |
| ----------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| control in `charter.md`, prompts in `steps/*.md`            | one workflow is N files joined by step-name strings                   | a rename edits charter, steps file, and `cmds.toml` keys; a miss fails at flight time |
| `{% include 'presets/' + name + '.njk' %}`                  | valid targets are undeclared; the include graph exists only at render | a typo'd name is a flight-time miss                                                   |
| one charter per folder, modes via `{% if %}` / `{% elif %}` | the `<workflow>` block is duplicated per mode with small deltas       | branch edits diverge; the mode axis is invisible                                      |
| untyped launch boundary                                     | `kind` and `params` are implicit                                      | wrong params fail at render, or silently mis-select a branch                          |

The reader this design serves is the engineer two years late: no context, a deadline. They need one module that carries the whole workflow, names that resolve, errors that fire at author time, and edits that touch one place. Everything below is chosen for that reader; nothing is chosen for the authoring session that produces the file once.

Boundary: qtm is a prompt compiler, not a deterministic execution engine. The compiled output preserves Quantm's core constraint — agents fly blind to upcoming steps — and this design strengthens it: the compiler becomes the single gate between authoring and the charter. What passes the gate is exactly what was declared; nothing else enters the prompt.

## The module

A module is a `.qtm` file, or a directory whose immediate children include `.qtm` files and none of its subdirectories is itself a module. The two forms are the same module: `lean/code.qtm` and `lean/code/` resolve to one identity, `lean/code`.

- A directory that holds module subdirectories is a container, not a module. `workflows/lean/` grouping `code/` and `bugfix/` is a container; a loose `.qtm` file in a container is a library module.
- A directory module is the union of its files' declarations — one namespace, no intra-module imports, any valid split compiles byte-identically. Order never comes from file names or file order; it comes from reference lists.
- A module declares at most one `workflow`. Zero declarations make a library: importable, never launchable. Importing a module that declares a workflow is an error — entry points are not libraries.
- A module path must resolve to at most one module. `code.qtm` and `code/` side by side is an ambiguity error, not a silent shadow.
- Workflow identity is the module path, and nothing else. The workflow block carries no name attribute; a second name is a second truth that drifts.
- Datafiles are not source. `cmds.toml`, `probes.yaml`, and `_cmds/` keep their landed contracts — read-time resolution, the `project ?? machine ?? bundled` roots walk, toml over yaml — beside the module directory. A workflow that carries datafiles uses the directory form; a file module has no directory for the resolver to walk, and the engine's `no_commands` / `no_probes` answers stand.

## The surface

Declarations are `kind "name" { ... }` at module level, HCL in spirit: freeform prose bodies for prompts, attributes for levers, braces for grouping.

| Kind        | Role                     | Compiles to                             |
| ----------- | ------------------------ | --------------------------------------- |
| `workflow`  | boundary and composition | launch metadata; charter assembly       |
| `step`      | named instruction        | charter body (inline) or JIT prompt     |
| `condition` | declared selection       | charter control tag, or nothing (match) |
| `cycle`     | guarded repetition       | charter control tag                     |
| `spawn`     | agent launch site        | prompt-time instruction                 |
| `block`     | named prompt section     | delimiter-wrapped charter section       |
| `import`    | namespace merge          | nothing — resolved and gone             |

The referenceable namespace is flat: every `step`, `condition`, `cycle`, `spawn`, and `block` name is unique module-wide, after imports merge. Composition is by reference list — `flow`, `body`, `blocks` — never by nesting. Two constructs nest and are never list-referable: `param` inside the workflow, `branch` / `default` inside a condition. Branch order is declaration order inside the condition block, which is one syntactic unit in one file, so order is deterministic by construction.

References are `kind.name`:

```hcl
flow = [step.ingest, condition.change-class, cycle.audit-files]
```

Order is list position. There is no `order` attribute anywhere in source; the compiler derives the compiled control map's order from the lists. Inserting a step is one new declaration plus one list entry — no renumbering, ever.

## The two times

The surface separates what the compiler resolves from what the flying agent reads. This is the anti-template move: Nunjucks mixed both times in one prose surface; the DSL never does.

| Time         | Members                                                                                               | Fate                      |
| ------------ | ----------------------------------------------------------------------------------------------------- | ------------------------- |
| compile-time | `import`, symbol references, `condition.match`, `inline` routing, order derivation, static invariants | resolved; never in output |
| prompt-time  | `guard`, `until`, `each`, `carry`, `resume`, `limit`, `overflow`, `halt`, `spawn`                     | emitted into the charter  |

Rule: nothing is both. `match` never reaches the charter; `guard` is never evaluated at compile time. The grammar's contract stands — guards are checkable statements in charter language, and there is no evaluator.

## The workflow boundary

```hcl
workflow {
  kind        = "inline"
  description = "Audit a diff against its target specification."

  param "mode" {
    type    = "string"
    values  = ["docs", "code"]
    default = "code"
  }

  blocks = [block.context]
  flow   = [step.ingest, condition.by-mode, step.publish]
}
```

- `kind` is `"inline"` or `"agent"` — the launch mode. Required, stated, not defaulted.
- `description` is required; it is the one line the MCP surface advertises.
- `param` declares the caller contract: `type` (`string`, `number`, `bool`), optional `values`, optional `default`, required otherwise. No operators exist; params select branches by exact match and never interpolate into prose.
- Launch metadata compiles without params — discovery lists workflows without flying them. The charter compiles with them.
- `leap` params are validated strictly, the schema discipline the engine already holds: unknown names, type mismatches, and missing required params fail the compile, not the flight.

## Conditions: three forms, never mixed

Prompt-time guarding — guard holds, branch runs; no match, flow continues:

```hcl
condition "findings-exist" {
  guard = "findings exist in the carry"
  body  = [step.draft-remediation]
}
```

Prompt-time selecting — branches in declaration order, first true guard runs, `default` required:

```hcl
condition "change-class" {
  branch "docs-only" {
    guard = "the diff only touches documentation"
    body  = [step.lint-docs]
  }
  default {
    body = [step.index-targets]
  }
}
```

Compile-time matching — `match` holds param names and their required exact values; several attributes mean all must match, conjunction by co-presence, not evaluation:

```hcl
condition "by-mode" {
  branch "docs" { match { mode = "docs" } body = [step.lint-docs] }
  default       { body = [step.index-targets] }
}
```

- On a condition, `match` includes the body or skips it — the compile-time guarding form, replaced by nothing when the params do not match.
- On branches, `match` selects one; `default` is required, so a no-match never strands the flow.
- A condition is entirely prompt-time or entirely compile-time. `guard` and `match` on the same condition or branch is an error. A branch with neither is an error. A `match` value outside the param's `values` is an author-time error.

This is the flaw-3 fix. One source holds one workflow; the compiler emits the per-mode charter. The duplicated `<workflow>` blocks across `{% if %}` / `{% elif %}` have nothing to diverge, because there is nothing duplicated.

## Steps: one body, two destinations

```hcl
step "ingest" {
  gather the diff and target specification
}
```

The prose body is the instruction — the only instruction. There is no second file and no discarded summary: the grammar's split body (chatter in the charter, truth in `steps/*.md`) collapses into one declared body with one meaning.

- `inline = true` seals the body into the charter — the grammar's inline semantics, no dynamic load.
- Omitted, the body compiles to a JIT step prompt keyed by the step name, and the charter's `<step>` carries name and order with no body.
- `halt = "reason"` passes through as prompt-time termination.
- The step name is the JIT key — the grammar's "identity and dynamic instruction key" — but now a symbol with checked references instead of a stringly-typed join across three files.

## Cycles

All grammar levers pass through as prompt-time attributes: `each`, `until`, `carry`, `resume`, `limit`, `overflow`. The body is a reference list, so the grammar's MUST NOT — no cycle inside a cycle, directly or through a condition — is a reachability check on the reference graph, not a hope about indentation.

Two hardenings beyond the grammar, deliberate:

- `limit` is required on every cycle. Runaway is an author-time defect; the overflow lever deserves a number to fire at.
- At least one of `each` or `until` is required. A cycle with no closure authority and no bound is a spin waiting for `overflow`.

## spawn

```hcl
spawn "fan-out" {
  target = "lint/subrepo"
  params = { strict = true }
}
```

`spawn` is a flow element the flying agent executes — its rendering is the interpreter's, out of scope here. What the compiler owns: the target resolves against known launch metadata, the target's `kind` is `"agent"`, and the bound params match the target's declared params in name and type. The `{% include 'presets/' + name + '.njk' %}` failure class — an unreachable target discovered mid-flight — becomes an author-time error.

## blocks

`persona`, `forbidden`, and `objective` are reserved block names; they compile to the charter's fixed sections. Custom blocks are named sections, emitted in the `blocks` list order, each wrapped in delimiter tags. A `match` on a block includes or skips it at compile time — today's `{% if %}` inside prompt prose, now a declared, checked selection.

Imports are the `{% include %}` replacement: static string paths, named symbols, transitive merge, collision errors that name both sites, import cycles rejected. Path concatenation does not exist in the language. `#` comments are authoring notes, stripped at compile — guaranteed never in any output.

## The compilation contract

Input: one module, plus leap params for a flight compile or none for discovery.

```text
*.qtm module + leap params
         │
         ▼
   qtm compiler
     - resolves imports and flat symbol references
     - checks static invariants
     - evaluates exact param matches via condition.match
     - wraps block entries in delimiter tags
         │
         ├──► Charter prompt (persona, <forbidden>, objective, blocks, <workflow>)
         ├──► JIT step prompts (one prompt per step with inline = false)
         └──► Launch metadata (kind, description, params)
```

Outputs land in the slots the engine already resolves — the charter slot, the per-step instruction slot, and the metadata the MCP surface lists. The engine's resolution paths are unchanged; the sources feeding the compiler replace charter templates and `steps/`.

Author-time invariants, checked at every compile:

| Invariant                                              | Failure it kills                               |
| ------------------------------------------------------ | ---------------------------------------------- |
| flat names unique after import merge                   | ambiguous references, accidental shadowing     |
| every list reference resolves, kind agrees             | unknown target at author time, not flight time |
| at most one workflow; imports target libraries         | entry-point/library confusion                  |
| import graph acyclic                                   | non-terminating resolution                     |
| no cycle reachable inside a cycle                      | the grammar's MUST NOT, machine-checked        |
| condition form discipline; selecting carries `default` | form confusion, silent fallthrough             |
| match values within param `values`; strict leap params | untyped boundary                               |
| step bodies non-empty; cycles bounded and closable     | author-time spin and closure defects           |
| spawn targets resolve, kind `agent`, params match      | mid-flight unreachable target                  |
| unreferenced symbols warn                              | dead declarations drifting from the map        |

Blind-flight invariants, checked at every compile:

- A non-inline step body appears in exactly one output — its own JIT prompt — and never in the charter.
- Param values select structure; no param value ever enters prose.
- Comments, whitespace, and file organization never enter output. Prose in the compiled prompt is exactly the declared bodies.
- The compiler never reads `probes.yaml`. Flight-invisibility is enforced in the toolchain, the same way the extension list enforces it in the engine — by construction, not by politeness.

Determinism: identical module and params compile to identical output. The file-or-directory split is authoring convenience and cannot change a byte of it.

## How each flaw dies

| Flaw                                 | Mechanism                                                                                                                                                         |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| control split from prompts           | one module; the step body lives in the step declaration; the compiler routes it to the charter (inline) or the JIT prompt (default)                               |
| branching and path building in prose | `import` takes static string paths to declared symbols; selections are declared conditions; unknown references are author-time errors                             |
| workflow duplication per mode        | `param` + `condition.match` select branches at compile time — one source, per-mode charters; directory modules and imports share symbols across sibling workflows |
| untyped boundary                     | the workflow block declares `kind`, `description`, `params` and compiles to launch metadata; `leap` validates strictly; `spawn` targets are checked against it    |

## The two-years-late engineer

Reading: open the module. The workflow block is the contract — kind, description, params. The `flow` list is the map. Drill into declarations for prompts. One namespace, no cross-file reconstruction, and the control grammar's names mean what they meant.

| Change          | Operation                                                 | What catches the mistake                                                                              |
| --------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| insert a step   | declare it, add one list entry                            | kind agreement; dead-symbol warning if the entry is forgotten                                         |
| add a mode      | add a `values` entry, add a `match` branch                | no-branch-match error; values check                                                                   |
| share a step    | move the declaration to a library module, import it twice | flat collision error on a name clash                                                                  |
| rename a step   | rename the symbol                                         | references and the JIT key follow; a stale `cmds.toml` key warns — never drops, per the cmds contract |
| remove a branch | delete the block                                          | the selecting form still carries `default`; orphan warnings find leftovers                            |
| call it wrong   | `leap` with a typo'd param                                | the typed boundary rejects it at compile                                                              |

Every diagnostic names a file and a span. Go-to-definition is a map lookup in a flat table; rename touches symbols, not string literals scattered through prose. The `cmds` cross-check is the one bridge out of the language, and it follows the landed contract: warn loudly, still return, let the flight agent judge.

## Refusals and hardenings

Refusals, held:

- No expression evaluator. `match` is exact-equality records; conjunction is attribute co-presence. No `${...}`, no `{% ... %}`, no arithmetic, no boolean operators.
- No template slots in prompt strings. Params select structure; they never interpolate text.
- No runtime, no interpreter. Outputs only; scheduling, guard evaluation, and `spawn` rendering stay out of scope. The LLM remains the state machine.
- No backward compatibility with Nunjucks templates or XML-in-markdown charters. The source language is new; the compiled artifacts land in the slots the engine already resolves.

Hardenings beyond the grammar, owned:

- `limit` and a closure authority required on cycles; empty step bodies rejected.
- Non-inline steps are bodyless in the charter. The grammar permitted a discarded body; the compiler never places it, so no instruction text can leak ahead of its turn.
- The strictness costs author-time noise. It buys flight-time certainty, and the two-years-late reader is the one who pays for flight-time surprises.

## Open questions

- Container layout at scale: loose library files beside module directories (`lean/shared.qtm` next to `lean/code/`) is convenient and slightly accident-prone — a mistyped module becomes a library silently. A dedicated `_lib/` convention may earn its rule.
- `spawn` param bindings are compile-time literals and checked; whether the interpreter should also resolve free-form hints at flight time — the `cmds` args pattern — is a rendering question left to it.
- Discovery compiles metadata without params; how often and how cached is the compiler's performance business, not this design's.

References: `docs/261210-01-control-grammer/01-spec.md` (control grammar, unified example); `docs/261215-02-cmds-tools-dir/03-cmds-tables-design.md` and `04-cmds-config-paths-design.md` (cmds extension); `docs/261214-02-loop-eval/05-probes-changelog.md` (probe extension); worked example at `reports/run-2/05-maintainability-example/`.
