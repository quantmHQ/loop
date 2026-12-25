---
title: 'qtm DSL — design'
description: 'Design for a .qtm workflow source language: problem, constraints, proposed syntax and semantics, rationale across the six 03-improved reports, and trade-offs'
---

# qtm DSL — design

`.qtm` is a proposed source language for workflow authoring. It compiles a workflow module into the artifacts the runtime already consumes: a charter prompt, just-in-time step prompts, and launch metadata.

## Problem

The current workflow format splits one workflow across `charter.md`, `steps/*.md`, template includes, and sibling data files. The split creates joins that are only checked at flight time.

| Problem                                                                                                            | Effect                                                                                     |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Step identity is a string join between `<step name="...">` and `steps/<name>.md`                                   | Rename/mismatch fails mid-flight; discarded charter bodies drift from real step prompts    |
| Preset/variant selection uses template expressions (`{% include 'presets/' + name + '.njk' %}`, `{% if %}` blocks) | Valid targets and modes are undeclared; wrong values fail late or render the wrong variant |
| One charter per folder duplicates `<workflow>` blocks across modes                                                 | Shared flow drifts by copy; mode identity is implicit                                      |
| Launch boundary (`kind`, params) is undeclared                                                                     | Wrong caller params fail in-flight, after context is loaded                                |
| Cross-file joins (`cmds` step keys, probe `covers`/`writeAt` addresses) are string/integer conventions             | Routine edits break bindings silently or late                                              |
| A workflow module can resolve from mixed roots by file                                                             | Charter, cmds, and probes can come from different owners                                   |

Sources: [01-compiler-design.md](03-improved/01-compiler-design.md), [02-language-design.md](03-improved/02-language-design.md), [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md), [05-maintainability.md](03-improved/05-maintainability.md), [06-dx.md](03-improved/06-dx.md).

## Constraints

- `Boundary`: the compiler emits prompts and metadata; it is not a runtime or evaluator.
- `Boundary`: guards, `until`, `each`, `carry`, `resume`, `overflow`, and `halt` remain checkable charter statements interpreted by the flight/control plane.
- `Boundary`: future step bodies remain just-in-time. A source file may contain them; compiled delivery must not.
- `Boundary`: `cmds` and `probes` keep their existing resolver/visibility contracts. The DSL does not absorb them.
- `Choice`: compile-time selection is exact string equality over declared params. No expression language, no template slots, no interpolation in prose.

## Proposed design

### Module

A module is one `.qtm` file or a directory of `*.qtm` files. Both forms are one compilation unit with one flat namespace. A module-level name is unique across declaration kinds.

The module path is the workflow address (`name`, `routine`). Root precedence selects the whole module. The first root containing the module path owns `.qtm` source and sibling data (`cmds.toml`/`cmds.yaml`, `probes.toml`/`probes.yaml`, `_cmds/`, `_probes/`). Mixed root resolution is invalid.

`#` starts a line comment.

### Declarations and references

Every declaration uses `kind "name" { ... }`.

| Kind        | Purpose                                            |
| ----------- | -------------------------------------------------- |
| `workflow`  | Launch boundary, params, charter composition, flow |
| `step`      | One instruction unit                               |
| `condition` | Guarded or selected branch                         |
| `cycle`     | Bounded repetition                                 |
| `block`     | Named charter prose section                        |
| `param`     | Workflow input contract (inside workflow)          |
| `spawn`     | Declared delegation target and request             |
| `import`    | Selected symbols from another module               |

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

Import rules: relative path, acyclic graph, selected symbols only, no whole-namespace merge, no workflow import. A selected name that collides with a local name is an error.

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
- Block references place charter sections in source order. `persona`, `forbidden`, and `objective` are reserved slot names.
- Flow entries are step/cycle/condition/spawn references or nested declarations in execution order.
- Unknown caller params, missing required params, and out-of-domain values are compile-time errors.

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

| Lever                 | Meaning                                                                  |
| --------------------- | ------------------------------------------------------------------------ |
| `inline = true`       | Seal body into the charter at this position; no JIT prompt file          |
| omitted/`false`       | Emit body as JIT step prompt; charter carries name/position only         |
| `halt = "..."`        | Placement lever; stop workflow after the step completes with this reason |
| `description = "..."` | Author/tool metadata                                                     |

A step without a body is an error.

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

`target` resolves to a workflow symbol at compile time. `request` is prompt-time prose. Launch rendering is interpreter-owned.

## Delivery

Compilation emits exactly three artifact classes.

| Artifact        | Contains                                                  | Cost                               |
| --------------- | --------------------------------------------------------- | ---------------------------------- |
| Charter prompt  | Control map, reserved/declared blocks, inline step bodies | Rent: present for the whole flight |
| JIT step prompt | Body of a non-inline step                                 | Once: loaded at that step          |
| Launch metadata | Workflow `kind`, `description`, params                    | Free: never enters flight context  |

Position is order. The compiler assigns dense per-container order numbers during emission; source contains no `order` attribute. Match-pruned branches emit nothing. `cmds` and `probes` remain sibling data files and are not emitted into charter or step prompts.

## Rationale

The base is [04-distributed-systems.md](03-improved/04-distributed-systems.md) because it closes the system boundary: atomic module ownership, pure compile over `(module, params)`, variant identity, a closed emission surface, and static invariants for every join.

Corrections applied from the other reports:

| Decision                                                            | Source                                                                                                                                                                                                                           | Reason                                                                                    |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Quoted name binds, bare name refers                                 | [02-language-design.md](03-improved/02-language-design.md)                                                                                                                                                                       | Makes bind/use lexically distinct; supports rename and reference checks                   |
| Position is order; no `order` attribute                             | [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md), [06-dx.md](03-improved/06-dx.md)                                   | Removes ordering drift at source                                                          |
| Params are strings with optional closed domain and optional default | [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md)                                                                     | Exact equality is the only param operation; optional params remain expressible            |
| `match` prunes before delivery                                      | [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md)                                                             | Unselected branches cost zero flight tokens and cannot leak structure                     |
| `halt` is a placement lever                                         | [02-language-design.md](03-improved/02-language-design.md), [06-dx.md](03-improved/06-dx.md)                                                                                                                                     | Avoids surprising shared-definition behavior                                              |
| `cmds`/`probes` stay sibling data files; cmds step keys validated   | [02-language-design.md](03-improved/02-language-design.md), [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md) | Preserves resolver and flight-invisibility contracts while making the step join checkable |
| Artifact separation over one mega-charter                           | [01-compiler-design.md](03-improved/01-compiler-design.md)                                                                                                                                                                       | Preserves JIT blindness without splitting authoring into stringly-joined files            |

## Trade-offs and refusals

- No expression evaluator. Conditions are structural; judgment stays in charter prose.
- No template interpolation in prose. Param-dependent structure uses `match`; param-dependent wording requires separate blocks/steps.
- No duplicated discarded step body. A default step has one payload, emitted as JIT.
- No file-mixed module ownership. One root owns the whole module.
- No probe/cmd DSL constructs. Sibling data files keep their contracts; only the step-name join is validated.
- Selective imports over star imports. The import list is the dependency surface.
- String-only params. Numeric/boolean params add type surface without a consumer beyond equality.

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

Compiled result:

- charter prompt with control map, three blocks, and the inline `lint-docs` body;
- JIT step prompts for `ingest`, `index-targets`, `inspect-file`, and `publish`;
- launch metadata with `kind`, `description`, and `mode` param schema.

## Open questions

- `_`-prefixed engine import namespace is proposed, not validated.
- Cross-module step sharing through selective import is designed, not exercised.
- `resume` label/delta emission format is a renderer choice.
- Compiled block delimiter tag shape must be confirmed against the charter reader.
- `spawn` rendering and target formatting remain interpreter-owned.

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
