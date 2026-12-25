---
title: 'qtm DSL — consolidated design'
description: 'Consolidated .qtm design from the six 03-improved lenses: an authoring language for readable workflows, safe refactoring, GUI composition, and just-in-time step loading'
---

# qtm DSL — consolidated design

`.qtm` is a proposed source language for authoring workflows. The language makes a workflow readable in one place, referenceable for editor tooling, composable in a GUI, and separable into a control map plus just-in-time step prompts.

## Problem

The current workflow format splits one workflow across `charter.md`, `steps/*.md`, template includes, and sibling data files. The split makes workflows hard to read, edit, and validate.

| Problem                                                                                              | Authoring cost                                                                                    |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Control flow lives in `charter.md`; step prompts live in `steps/*.md`; the join is `step.name`       | Reading one workflow requires file hopping; rename breaks silently until a flight misses the step |
| Default steps carry a charter body that runtime discards and a separate step file that runtime loads | Two bodies drift; the wrong one can look authoritative                                            |
| Variants use `{% if %}` / `{% elif %}` blocks or duplicated workflow folders                         | Shared flow is copied; edits land in one branch and drift from others                             |
| Includes and preset targets are computed (`'presets/' + name + '.njk'`)                              | Valid targets are undeclared; completion, hover, and rename cannot follow them                    |
| `kind` and params are undeclared caller inputs                                                       | Wrong calls fail late; tooling cannot show the workflow contract                                  |
| `cmds` keys and probe addresses use step names/order numbers as conventions                          | Refactors break bindings without a local error                                                    |

Sources: [01-compiler-design.md](03-improved/01-compiler-design.md), [02-language-design.md](03-improved/02-language-design.md), [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md), [05-maintainability.md](03-improved/05-maintainability.md), [06-dx.md](03-improved/06-dx.md).

## Design goals

- Keep control flow, dataflow, step payloads, and launch contract in one module.
- Make every cross-reference a named symbol that tooling can resolve, rename, and preview.
- Keep prompt-time judgment as prose; keep compile-time selection as declared exact matches.
- Preserve just-in-time step loading: source may contain all bodies, delivery loads default step bodies on demand.
- Keep the declaration model structural so a GUI can render and edit the same graph the author writes.

## Constraints

- `Boundary`: no expression evaluator, no template slots, no string interpolation in prose.
- `Boundary`: guards, `until`, `each`, `carry`, `resume`, `overflow`, and `halt` are checkable charter statements, not executable expressions.
- `Boundary`: `cmds` and `probes` remain sibling data files with their existing resolver and visibility contracts.
- `Choice`: compile-time selection uses exact string equality over declared params.

## Proposed design

### Module

A module is one `.qtm` file or a directory of `*.qtm` files. Both forms are one authoring unit with one flat namespace. The module path is the workflow address.

Module-level names are unique across declaration kinds. A module owns its workflow source and its sibling `cmds`/`probes` data; a workflow is not assembled from mixed owners.

`#` starts a line comment.

### Declarations and references

Every declaration uses `kind "name" { ... }`.

| Kind        | Purpose                                         |
| ----------- | ----------------------------------------------- |
| `workflow`  | Launch contract, params, charter sections, flow |
| `step`      | One instruction unit                            |
| `condition` | Guarded or selected branch                      |
| `cycle`     | Bounded repetition                              |
| `block`     | Named charter prose section                     |
| `param`     | Workflow input contract (inside `workflow`)     |
| `spawn`     | Declared delegation target and request          |
| `import`    | Selected symbols from another module            |

`"name"` binds a declaration. A bare name references it.

```qtm
step "ingest" {
  Gather the diff and the target specification.
}

step ingest
```

A declaration may be nested inside a workflow or declared at module scope. A bare reference places a module-scope declaration. A nested declaration defines and places at the same position.

Imports are selective and relative:

```qtm
import "./shared" {
  block "persona"
  step "ingest"
}
```

Rules:

- Import paths are relative; the import graph is acyclic.
- Selected symbols enter module scope; collisions are errors.
- Workflows are launch boundaries, not importable fragments.

### Workflow

```qtm
workflow "review" {
  kind = "agent"
  description = "Audit a diff against the charter."

  param "mode" {
    type = "string"
    values = ["docs", "code"]
    default = "code"
  }

  block persona
  block forbidden
  block objective

  step ingest
  condition diff-kind
  step publish
}
```

Rules:

- `kind` is `"inline"` or `"agent"`. Default: `"agent"`.
- `description` is required.
- `param` is a string. `values` defines a closed domain; omitted `values` means open string. `default` makes the param optional; omitted `default` means required.
- `persona`, `forbidden`, and `objective` are reserved block slot names.
- Flow entries are step/cycle/condition/spawn references or nested declarations in execution order.

### Step

A step has one payload. Attributes come before prose.

```qtm
step "lint-docs" {
  inline = true
  halt = "documentation-only change verified"
  Run markdown checks on changed files and report the result.
}

step "index-targets" {
  List code files in scope and record the review order.
}
```

| Lever                 | Meaning                                                                |
| --------------------- | ---------------------------------------------------------------------- |
| `inline = true`       | Seal body into the charter at this position                            |
| omitted/`false`       | Emit body as a JIT step prompt; charter carries name and position only |
| `halt = "..."`        | Placement lever; stop the workflow after this step completes           |
| `description = "..."` | Author/tool metadata                                                   |

A step without a body is an error. Default steps have one payload, not a charter copy plus a step-file copy.

### Condition

A condition uses one phase. Arms in one condition are all `guard` arms or all `match` arms.

Guarding (prompt time):

```qtm
condition "has-findings" {
  guard = "findings exist in the carry"
  step draft-remediation
}
```

Selecting by guard (prompt time, `default` required):

```qtm
condition "diff-kind" {
  when "docs-only" {
    guard = "the diff only touches documentation"
    step lint-docs
  }
  default {
    step index-targets
  }
}
```

Matching (compile time, exact equality on declared params):

```qtm
condition "mode-docs" {
  match mode = "docs"
  step lint-docs
}
```

Selecting by match (compile time, `default` required):

```qtm
condition "mode-route" {
  when "docs" {
    match mode = "docs"
    step lint-docs
  }
  when "code" {
    match mode = "code"
    step index-targets
  }
  default {
    step index-targets
  }
}
```

A failed match prunes the branch before delivery. A held match splices its children and removes the wrapper.

### Cycle

```qtm
cycle "audit-files" {
  each = "every code file in scope"
  until = "a blocking defect is confirmed"
  carry = "accumulated findings across files"
  limit = 20
  overflow = "escalate remaining files to a human reviewer"
  step inspect-file
}
```

Rules:

- Levers: `each`, `until`, `carry`, `resume`, `limit`, `overflow`.
- `until` is required when `each` is absent.
- `limit` requires `overflow`.
- A cycle does not contain a cycle, directly or through references.
- `resume` names the re-entry point inside the cycle.

### Block

```qtm
block "forbidden" {
  Never edit files outside the diff.
  Never approve a change you did not inspect.
}
```

Blocks are charter prose sections referenced by workflows. `persona`, `forbidden`, and `objective` map to fixed charter slots.

### Spawn

```qtm
spawn "audit-child" {
  target = review
  request = "Audit the selected diff with mode=code."
}
```

`target` resolves to a workflow symbol. `request` is prompt-time prose. Launch rendering remains outside the DSL.

## Delivery

The source compiles into three artifact classes.

| Artifact        | Contains                                                  | Cost                               |
| --------------- | --------------------------------------------------------- | ---------------------------------- |
| Charter prompt  | Control map, reserved/declared blocks, inline step bodies | Rent: present for the whole flight |
| JIT step prompt | Body of a non-inline step                                 | Once: loaded at that step          |
| Launch metadata | Workflow `kind`, `description`, params                    | Free: never enters flight context  |

Position is order. Source carries no `order` attribute; emitted order is derived per container. Match-pruned branches emit nothing.

## Tooling and GUI fit

The flat declaration model is the tooling surface.

| Need                          | DSL property                                                                                                                  |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Hover / preview               | A symbol resolves to one declaration with kind, attributes, and body                                                          |
| Go-to-definition / references | Bare references point to quoted declarations; imports are explicit edges                                                      |
| Rename                        | Renaming a declaration updates references through the symbol table                                                            |
| Completion                    | Position expects a kind (`step`/`condition`/`cycle`/`block`); `match` keys come from declared params                          |
| GUI composition               | Each construct is a typed node with named fields and ordered child references; no prose parsing is required to draw the graph |
| JIT loading                   | Default step bodies are separate emitted prompts addressed by step name                                                       |

`cmds` step keys are validated against declared step names. Probe coverage can address symbol paths (`lint-docs.halt`, `audit-files.overflow`) instead of numeric order addresses.

## Rationale across the six lenses

The base is [04-distributed-systems.md](03-improved/04-distributed-systems.md): one module owns the workflow, references resolve before use, and the emitted surface is closed.

| Decision                                   | Source                                                                                                                                                                                                                           | Reason                                                                      |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Quoted name binds, bare name refers        | [02-language-design.md](03-improved/02-language-design.md)                                                                                                                                                                       | Bind/use is lexical; rename and reference lookup are direct                 |
| Position is order                          | [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md), [06-dx.md](03-improved/06-dx.md)                                   | Removes manual renumbering drift                                            |
| String params with optional domain/default | [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md)                                                                     | Exact equality is the only param operation; optional inputs remain possible |
| `match` prunes before delivery             | [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md)                                                             | Unselected variants do not enter the charter                                |
| One step payload, JIT by default           | [01-compiler-design.md](03-improved/01-compiler-design.md), [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md)         | Preserves blind JIT loading without dead/drifting charter bodies            |
| `halt` is a placement lever                | [02-language-design.md](03-improved/02-language-design.md), [06-dx.md](03-improved/06-dx.md)                                                                                                                                     | Shared steps remain reusable                                                |
| `cmds`/`probes` stay sibling data files    | [02-language-design.md](03-improved/02-language-design.md), [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md) | Preserves existing resolver and visibility rules                            |
| Selective imports                          | [02-language-design.md](03-improved/02-language-design.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md)                                                                                                   | Makes dependencies visible and checkable                                    |

## Trade-offs and omissions

- No expression evaluator or template interpolation. Structure is declared; judgment stays in prose.
- No source `order` attribute. Reordering is a source edit.
- No numeric/boolean/structured params. The DSL needs exact string matching, not a type system.
- No default substitution for missing required params. Missing input is an author/caller error.
- No `cmd`/`probe` declarations in `.qtm`. Sibling data keeps existing contracts; step-name joins are validated.
- No dual step bodies. Inline is explicit; default is JIT.
- No whole-module/star import. The import list names dependencies.

## Validation

| Rule                                                                                     | Severity |
| ---------------------------------------------------------------------------------------- | -------- |
| Declaration name unique within module across kinds                                       | Error    |
| Reference resolves to expected kind                                                      | Error    |
| Import target resolves; import graph acyclic; selected symbol exists                     | Error    |
| Step has a body; workflow/cycle flow is non-empty                                        | Error    |
| Condition uses one form; selecting condition has `default`                               | Error    |
| `match` key names a declared param; value is in param domain                             | Error    |
| Caller supplies required params; caller params are declared and in domain                | Error    |
| `until` present when `each` absent; `limit` requires `overflow`; `halt` reason non-empty | Error    |
| No cycle nested in a cycle, directly or through references                               | Error    |
| `spawn.target` resolves to a workflow                                                    | Error    |
| Cmds step key names a declared step                                                      | Error    |
| Dead declaration never referenced                                                        | Warning  |
| `_cmds` filename referenced by cmds data is missing                                      | Warning  |

Diagnostics carry construct, symbol, location, and remedy.

## Example

```qtm
# review.qtm

block "persona" {
  You are a careful code reviewer.
}

block "forbidden" {
  Never edit files outside the diff.
  Never approve a change you did not inspect.
}

block "objective" {
  Review the diff and emit a verdict.
}

step "ingest" {
  Gather the diff and the target specification.
}

step "lint-docs" {
  inline = true
  halt = "documentation-only change verified"
  Run markdown checks on changed files and report the result.
}

step "index-targets" {
  List code files in scope and record the review order.
}

step "inspect-file" {
  Audit the current file against the charter.
  Record defects and carry forward unresolved findings.
}

step "publish" {
  Emit the verdict and the carried findings.
}

condition "diff-kind" {
  when "docs-only" {
    guard = "the diff only touches documentation"
    step lint-docs
  }
  default {
    step index-targets
  }
}

cycle "audit-files" {
  each = "every code file in scope"
  until = "a blocking defect is confirmed"
  carry = "accumulated findings across files"
  limit = 20
  overflow = "escalate remaining files to a human reviewer"
  step inspect-file
}

workflow "review" {
  kind = "agent"
  description = "Audit a diff against the charter."

  param "mode" {
    type = "string"
    values = ["docs", "code"]
    default = "code"
  }

  block persona
  block forbidden
  block objective

  step ingest
  condition diff-kind
  cycle audit-files
  step publish
}
```

## Open questions

- The `_`-prefixed engine import namespace is proposed, not validated.
- Cross-module step sharing through selective import is designed, not exercised.
- `resume` label/delta emission format is a renderer choice.
- Compiled block delimiter tag shape must be confirmed against the charter reader.
- `spawn` rendering and target formatting remain outside the DSL.
- Probe coverage addressing by symbol path (`step.halt`, `cycle.overflow`) is proposed, not settled.

## References

- [01-compiler-design.md](03-improved/01-compiler-design.md)
- [02-language-design.md](03-improved/02-language-design.md)
- [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md)
- [04-distributed-systems.md](03-improved/04-distributed-systems.md)
- [05-maintainability.md](03-improved/05-maintainability.md)
- [06-dx.md](03-improved/06-dx.md)
- Control grammar baseline: [docs/261210-01-control-grammer/01-spec.md](../../261210-01-control-grammer/01-spec.md)
- Cmds extension baseline: [docs/261215-02-cmds-tools-dir/03-cmds-tables-design.md](../../261215-02-cmds-tools-dir/03-cmds-tables-design.md)
- Eval/probes baseline: [docs/261214-02-loop-eval/03-design-run-3.md](../../261214-02-loop-eval/03-design-run-3.md)
