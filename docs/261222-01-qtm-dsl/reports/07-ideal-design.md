---
title: 'qtm DSL — ideal design'
description: 'Proposed .qtm workflow language: module scope, declarations, compile-time and prompt-time control, JIT delivery, and static invariants'
---

# qtm DSL — ideal design

Proposed: `.qtm` is a declarative module language for authoring workflows. One module holds the control map, step instructions, dataflow anchors, and launch boundary that are currently split across charters, step files, templates, and caller metadata.

## Problem

Workflows authored as markdown charters with XML control tags and Nunjucks templates have four structural problems:

- Control flow lives in `charter.md` while step prompts live in `steps/*.md`; reading one workflow requires crossing files, and renaming a step breaks the join silently.
- Template includes and computed paths (`'presets/' + name + '.njk'`) bury branching and valid targets in prose instead of declaring them.
- One charter per folder forces multi-mode workflows to duplicate `<workflow>` blocks across `{% if %}` and `{% elif %}` branches.
- Launch mode (`inline` or `agent`) and caller parameters are undeclared at the workflow boundary.

Boundary: `.qtm` is a marker language and prompt compiler, not a deterministic runtime. Compiled output preserves Quantm's blindness constraint: the charter does not expose future step bodies.

## Goals and boundaries

### Goals

- Keep the control map and step instructions in one module; a single `.qtm` file and a directory of `*.qtm` files behave as identical modules.
- Let one module declare multiple workflows that share steps, blocks, state, and params.
- Expose a flat, kind-qualified symbol table so editor and GUI tooling can resolve, rename, and preview declarations and render the static workflow graph.
- Separate compile-time parameter selection from prompt-time judgment.
- Preserve just-in-time loading: default step bodies are withheld from the charter and emitted as separate prompts; inline steps embed their body.

### Non-goals

- Deterministic runtime execution or runtime guarantees for workflows, cycles, guards, or state.
- Backward compatibility with Nunjucks templates or XML-in-markdown charters.
- Harness or MCP prompt-rendering syntax for `spawn` or target formatting.
- An expression evaluator (`${...}`, `{% ... %}`, arithmetic, or boolean operators).
- Template slot injection inside prompt strings.
- Typed or structured params; workflow params are strings.

## Module and names

`.qtm` uses HCL-style blocks (`kind "name" { ... }`), Python-style triple-quoted strings (`"""..."""`), `#` or `//` comments, and list literals (`[...]`).

A module is one `.qtm` file or a directory of `*.qtm` files. All `*.qtm` files in one directory share one flat namespace: splitting a module into `workflow.qtm`, `steps.qtm`, `blocks.qtm`, and `state.qtm` in the same directory produces identical output.

A quoted name binds a declaration. Inside a module, references use `kind.name`; across modules, references use `mod.<name>.<kind>.<symbol>`. Every `(kind, name)` pair is unique per module.

| Kind | Role |
| --- | --- |
| `mod` | Namespaces another `.qtm` file or directory module |
| `param` | Compile-time input supplied by the caller |
| `state` | Typed vocabulary anchor shared across steps, cycles, and spawns |
| `block` | Reusable prose chunk with optional XML delimiter tags |
| `step` | Atomic work unit holding its instruction and delivery mode |
| `condition` | Prompt-time guard or selection, or compile-time `param` match |
| `cycle` | Prompt-time guarded repetition |
| `spawn` | Named delegation node (`workflow`, `agent`, `model`, `params`, `requires`) |
| `workflow` | Charter frame, launch contract, and ordered flow map |

## Compilation and delivery

`qtm` compiles a module and caller params into a charter prompt per workflow, separate prompts for steps with `inline = false`, and launch metadata (`kind`, `description`, exposed `params`).

| Concern | Resolved by | Behavior |
| --- | --- | --- |
| `mod` | `qtm` compiler | Resolves symbols from another file or directory module |
| `block` | `qtm` compiler | Wraps `prompt` in `<delimiter>...</delimiter>`, or emits raw text when `delimiter = ""` |
| `state` | `qtm` compiler | Emits declared anchors into the charter; renders markers where referenced |
| `step.inline` | `qtm` compiler | `false` withholds step instructions from the charter and emits a JIT prompt; `true` embeds them |
| `condition.match` | `qtm` compiler | Emits only the branch matching `param.<name>` |
| `guard`, `until`, `each`, `overflow`, `halt` | Agent at prompt time | Emitted verbatim as charter-language statements |
| `spawn` | Agent at prompt time | Emitted as delegation markers naming target workflow, agent, model, and passed params |

| Artifact | Contains | Delivery cost |
| --- | --- | --- |
| Charter prompt | `persona`, `<forbidden>`, `objective`, state anchors, `blocks`, `<workflow>` control map, inline step bodies | Present for the whole flight |
| JIT step prompt | Body of a step with `inline = false` | Loaded at that step |
| Launch metadata | `kind`, `description`, exposed params | Never enters flight context |

Source order in a `flow` list is execution order. Emitted elements receive generated `order` attributes per container; source never carries an `order` attribute. A branch removed by `condition.match` emits nothing.

## Constructs

### `mod`

Declares an explicit dependency on another `.qtm` file or directory module.

| Attribute | Required | Type | Compiler behavior |
| --- | :---: | --- | --- |
| `src` | Yes | string | Relative path from the declaring module to another `.qtm` file or directory module |

Cross-module references use `mod.<name>.<kind>.<symbol>`, such as `mod.os.block.interpreter` or `mod.shared.workflow.lint`. The module dependency graph is acyclic.

### `param`

Boundary: `param` is an immutable compile-time input supplied at launch. It is not `state`.

| Attribute | Required | Type | Behavior |
| --- | :---: | --- | --- |
| `description` | No | string | Surfaced in launch metadata and tooling hover |
| `options` | No | list of strings | Closes the parameter domain; values outside the list are errors |
| `default` | No | string | Used when the caller omits the param; must be in `options` when `options` is set |

Rules:

- Param values are strings.
- A param with `default` is optional; a param without `default` is required.
- The caller supplies only declared params, supplies every required param, and stays within `options`.
- Missing required params, undeclared params, and out-of-domain values are compile errors.

### `state`

Declares a shared vocabulary anchor so the agent uses consistent names and shapes across steps, cycles, and spawns.

| Attribute | Required | Type | Behavior |
| --- | :---: | --- | --- |
| `type` | Yes | type expression | `string \| number \| bool \| any \| list(T) \| map(T) \| set(T) \| object({...})` |
| `description` | No | string | Emitted into charter anchors and shown in tooling hover |
| `default` | No | literal | Checked against `type` at compile time |

Choice: `state` carries no runtime store. Declared `state` anchors listed in `workflow.requires` emit into the charter; references such as `cycle.carry` or `spawn.params` render as prompt markers for the agent.

### `block`

Unifies reusable prompt fragments and arbitrary XML blocks (`<frame>`, `<tone>`, `<engine>`, `<pages>`) under one construct.

| Attribute | Required | Type | Behavior |
| --- | :---: | --- | --- |
| `prompt` | Yes | string | Plain text or `"""..."""` content |
| `delimiter` | No | string | Wrapper tag name, defaulting to the block name; `""` emits unwrapped text |

Unique block names may share a delimiter such as `"frame"`; multiple blocks can emit the same XML tag without symbol collisions. Blocks are referenced by `block.<name>` in `workflow.blocks`, `step.blocks`, and blocks-producing matching conditions.

### `step`

Holds one unit of work and declares whether it loads just in time or embeds inline in the charter.

| Attribute | Required | Type | Default | Behavior |
| --- | :---: | --- | --- | --- |
| `inline` | No | bool | `false` | `false` withholds the body from the charter and emits a separate JIT prompt; `true` embeds the body |
| `prompt` | Conditional | string | None | Instruction text; mutually exclusive with `blocks` |
| `blocks` | Conditional | list of `block.*` or blocks-producing `condition.*` refs | None | Ordered blocks forming the instruction; mutually exclusive with `prompt` |
| `requires` | No | list of `param.*` or `state.*` refs | `[]` | Anchors referenced by this step |

Rules:

- Every step defines exactly one non-empty payload: `prompt` or `blocks`, never both and never neither.
- Shared step variants compose through `blocks`; empty stubs and `extends` inheritance do not exist.
- `requires` anchors every `param.*` or `state.*` used by the step; each entry closes at every reaching `workflow.requires`.
- `halt` is a placement lever, not a step attribute. Proposed placement syntax: `step.finalize { halt = "the document is handed back" }` on a flow entry. A halt placement stops all subsequent steps, rounds, and outer flows without preventing reuse of the same step elsewhere.
- A flow item trailing an unconditional halt placement triggers a diagnostic.

### `condition`

Three mutually exclusive forms separate prompt-time judgment from compile-time parameter selection. One condition uses one form and produces one output kind.

| Form | Header | Branches | Resolution time |
| --- | --- | --- | --- |
| Guarding | `guard`, `flow`, optional `requires` | None | Prompt time; emitted as `<condition guard="...">` |
| Selecting | No top-level `guard` or `match`, optional `requires` | `when "<name>" { guard, flow }` and one `default { flow }` | Prompt time; emitted as `<condition>` with `<when>` and `<default>` |
| Matching | `match = param.<name>`, optional `requires` | `when "<value>" { flow or blocks }` plus optional `default` | Compile time; compiler substitutes only the matching branch |

Rules:

- Forms are never mixed within one condition.
- Every branch of one condition produces the same kind: all `blocks` or all `flow`. Blocks-producing conditions sit in `workflow.blocks` or `step.blocks`; flow-producing conditions sit in `workflow.flow` or `cycle.flow`.
- Charter `guard` statements are prose, never expressions. A `match` accepts only a declared `param.<name>` and exact literal values; when `options` is set, every `when` key belongs to the option list.
- Matching arms resolve in declared order; the first matching arm wins.
- A selecting condition requires `default`.
- A matching condition emits only its matching arm. Unmatched arms never reach delivery. If no arm matches and no `default` is given, the condition emits nothing; `default` catches unmatched values.
- Any `condition.match` `param.*` appears in `condition.requires` when set and in every reaching `workflow.requires`.

### `cycle`

Compiles into a guarded `<cycle>` prompt block. Cycles never nest inside another cycle directly or transitively through a condition or workflow.

| Attribute | Required | Type | Behavior |
| --- | :---: | --- | --- |
| `each` | Conditional | string | Emitted as an `each="..."` charter statement |
| `until` | Conditional | string | Emitted as an `until="..."` closure statement; required when `each` is absent |
| `carry` | No | `state.*` ref or string | Renders a `state` marker or description, or passes the charter string verbatim |
| `resume` | No | string | Emitted as a `resume="..."` re-entry rule |
| `limit` | Conditional | integer | Integer `>= 1`; required when `each` is absent or `overflow` is set |
| `overflow` | Conditional | string | Required when `limit` is set; fires at the limit |
| `requires` | No | list of `param.*` or `state.*` refs | Anchors referenced by this cycle |
| `flow` | Yes | list of refs | Compiled into inner cycle elements with sequential `order` |

Rules:

- A cycle defines `each` or `until`.
- A cycle without `each` defines `until`, `limit`, and `overflow`.
- `limit` and `overflow` are paired; `overflow` requires `limit`.
- A cycle bounded by `each` may omit `until`, `limit`, and `overflow`.
- `carry` is optional on all cycles. A `state.*` carry appears in `cycle.requires` and in every reaching `workflow.requires`.

### `spawn`

Declares an isolated sub-agent delegation node inside a `flow` list.

| Attribute | Required | Type | Role |
| --- | :---: | --- | --- |
| `workflow` | Yes | local or `mod.*` workflow ref | Target workflow node for graph edges and navigation |
| `agent` | No | string | Harness-registered agent name |
| `model` | No | string | Model override for the delegated run |
| `params` | No | object of literals, `param.*`, or `state.*` | Arguments rendered as values or markers for the agent to pass on spawn |
| `requires` | No | list of `param.*` or `state.*` refs | Anchors referenced by `spawn.params` |

```qtm
spawn "audit" {
  workflow = workflow.audit
  agent    = "code-auditor"
  model    = "sonnet"
  requires = [ state.findings ]
  params   = {
    diff = state.findings
    mode = "strict"
  }
}
```

Literal values in `spawn.params` render directly into the prompt; `state.*` and `param.*` entries render as markers so the agent substitutes the current value when calling the spawn tool. Every `state.*` or `param.*` in `spawn.params` appears in `spawn.requires` and in every reaching `workflow.requires`.

Boundary: Trigger location determines execution isolation. Direct launches from the harness or MCP follow `workflow.kind` (`"inline"` or `"agent"`). Inside a `flow` list, `workflow.<name>` stays inline while `spawn.<name>` delegates to a fresh agent context.

### `workflow`

Declares the launch contract, charter frame, anchored vocabulary, and ordered control map compiled into a charter prompt.

| Attribute | Required | Type | Behavior |
| --- | :---: | --- | --- |
| `kind` | Yes | `"inline"` or `"agent"` | Emitted into launch metadata |
| `description` | Yes | string | Emitted into launch metadata |
| `persona` | No | string | Role or vantage the workflow operates under |
| `forbidden` | No | list of strings | Constraints emitted before `<workflow>` inside `<forbidden>` |
| `objective` | No | string | Job definition and success criteria |
| `requires` | No | list of `param.*` or `state.*` refs | Exposes `param.*` in launch metadata and emits `state.*` anchors into the charter |
| `blocks` | No | list of `block.*` or blocks-matching `condition.*` refs | Emitted in declared order before `<workflow>` |
| `flow` | Yes | list of refs | Compiled sequentially with generated `order` attributes |

Rules:

- One module may declare multiple workflows sharing steps, blocks, state, and params.
- Every entry in a reachable node's `requires` appears in every enclosing `workflow.requires`.
- Keeping blocks-producing conditions in `blocks` and flow-producing conditions in `flow` ensures `<workflow>` contains only control nodes.

Charter emission order:

1. `persona`
2. `forbidden`, wrapped in `<forbidden>...</forbidden>`
3. `objective`
4. `state` anchors listed in `requires`
5. `blocks` entries in declared list order, with blocks-producing `condition.match` conditions resolved in place
6. `<workflow>` compiled from `flow`, containing only `step`, `condition`, `cycle`, `spawn`, and nested `workflow` nodes

## Static invariants

| Rule | Severity | Reason |
| --- | --- | --- |
| Every `(kind, name)` pair is unique per module | error | Unambiguous resolution, rename, and `mod` namespacing |
| Every reference resolves to a declared symbol of the expected kind | error | Prevent broken references in emitted prompts and graphs |
| `mod` and `workflow` dependency graphs are acyclic | error | Guarantee compilation terminates |
| No `cycle` is reachable from another `cycle`, directly or transitively | error | Keep each prompt to at most one active cycle |
| `condition` forms are never mixed inside one declaration | error | Keep prompt-time guards and compile-time matches distinct |
| Every branch of one `condition` produces the same kind, all `blocks` or all `flow` | error | Keep container output types consistent |
| `cycle` defines `each` or `until` | error | Prevent unbounded cycles with no exit condition |
| `cycle` without `each` defines `until`, `limit`, and `overflow` | error | Guarantee closure and runaway bounds without a cursor |
| `cycle` with `limit` defines `overflow`, and `overflow` requires `limit` | error | Keep limit and overflow action paired |
| Every `step` defines non-empty `prompt` or non-empty `blocks`, never both | error | Prevent empty stubs and ambiguous composition |
| `state.default` conforms to `state.type` | error | Reject invalid state defaults before emission |
| `param.default` belongs to `param.options` when `options` is set | error | Reject out-of-domain defaults before emission |
| Caller supplies every param in `workflow.requires` that lacks `default`, supplies no undeclared params, and stays within `options` | error | Validate the launch boundary |
| `condition.match` names a declared `param.*`, and every `when` key is a legal value of that param | error | Prevent dead or out-of-domain match arms |
| Every option of a param with `options` and no `default` has a `when` branch in any condition matching on it | error | Prevent unhandled required inputs |
| Any `condition.match` `param.*` appears in `condition.requires` when set and in every reaching `workflow.requires` | error | Anchor matched params at the workflow boundary |
| Any `cycle.carry` `state.*` appears in `cycle.requires` when set and in every reaching `workflow.requires` | error | Anchor carried state at the workflow boundary |
| Every `state.*` or `param.*` in `spawn.params` appears in `spawn.requires` and in every reaching `workflow.requires` | error | Anchor spawn arguments at the workflow boundary |
| Every entry in a reachable node's `requires` appears in every enclosing `workflow.requires` | error | Close node anchor dependencies at the workflow boundary |
| Flow items trailing an unconditional halt placement trigger a diagnostic | warning | Flag unreachable flow items |

## Example

```qtm
param "mode" {
  description = "Review lens"
  options     = [ "code", "docs" ]
  default     = "code"
}

state "findings" {
  description = "Confirmed defects recorded during review"
  type        = list(string)
  default     = []
}

block "frame" {
  delimiter = "frame"
  prompt    = "Review the diff against the charter."
}

block "lens_docs" {
  delimiter = "preset"
  prompt    = "Focus on documentation claims."
}

block "lens_code" {
  delimiter = "preset"
  prompt    = "Focus on executable behavior."
}

condition "lens" {
  match = param.mode

  when "docs" {
    blocks = [ block.lens_docs ]
  }

  when "code" {
    blocks = [ block.lens_code ]
  }
}

step "inspect" {
  prompt = "Inspect each changed file and record confirmed defects."
}

step "publish" {
  inline = true
  prompt = "Emit the verdict and the recorded findings."
}

step "report" {
  prompt = "Report structural and charter violations without editing the loop."
}

cycle "files" {
  each     = "every changed file"
  until    = "a blocking defect is confirmed"
  carry    = state.findings
  requires = [ state.findings ]
  limit    = 20
  overflow = "escalate the remaining files to a human reviewer"
  flow     = [ step.inspect ]
}

spawn "lint" {
  workflow = workflow.lint
  agent    = "charter-linter"
  model    = "sonnet"
  requires = [ param.mode ]
  params   = {
    mode = param.mode
  }
}

workflow "review" {
  kind        = "agent"
  description = "Audit a diff and emit a verdict."
  persona     = "You are a careful code reviewer."
  objective   = "Review the diff and emit a verdict."
  forbidden   = [ "Never edit files outside the diff." ]

  requires = [ param.mode, state.findings ]
  blocks   = [ block.frame, condition.lens ]

  flow = [
    cycle.files,
    spawn.lint,
    step.publish { halt = "the review is complete" },
  ]
}

workflow "lint" {
  kind        = "agent"
  description = "Check a written loop against Quantm rules."
  objective   = "Report structural and charter violations without editing the loop."
  forbidden   = [ "Never edit the source files directly." ]

  requires = [ param.mode ]
  flow     = [ step.report ]
}
```

With `mode = "docs"`, `review` emits a charter containing `<frame>`, the `lens_docs` `<preset>`, the `findings` state anchor, the inline `publish` body, and a `<workflow>` map with `cycle.files` and `spawn.lint`. `step.inspect` and `step.report` load as separate JIT prompts; `spawn.lint` emits a delegation marker; launch metadata carries `kind`, `description`, and `mode`.

## Open questions

- Proposed: `halt` placement uses `step.<name> { halt = "..." }` on a flow entry. Alternative placement forms remain open.
- Exact prompt marker syntax for `state` anchors and `state.*` or `param.*` references is renderer-owned; this design fixes only the anchor and reference semantics.
