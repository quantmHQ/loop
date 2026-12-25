---
title: 'qtm DSL — ideal design'
description: 'Ideal .qtm workflow language design: module scope, declarations, compile-time and prompt-time control, JIT delivery, and static invariants'
---

# qtm Control Language — ideal design

Proposed: A declarative `.qtm` module language and prompt compiler replacing Nunjucks templates and markdown-embedded XML charters.

## Problem

Workflows authored as markdown charters with XML control tags and Nunjucks templates suffer from four structural flaws:

- Control flow lives in `charter.md` while step prompts live in separate `steps/*.md` files, forcing readers across files to understand one workflow.
- Conditional `{% include %}` tags bury branching and dynamic path concatenation (`'presets/' + name + '.njk'`) inside prompt prose instead of declaring valid targets.
- One-charter-per-folder constraints force multi-mode workflows to duplicate `<workflow>` blocks across `{% if %}` and `{% elif %}` branches.
- Launch mode (`inline` or `agent`) and caller parameters lack a typed declaration at the workflow boundary.

Boundary: `qtm` is a marker language and prompt compiler, not a deterministic execution engine. Compiled output preserves Quantm's core constraint: agents fly blind to upcoming steps to counter recency bias and instruction gamification.

## Scope and Boundaries

### Goals

- Translate `.qtm` declarations into LLM prompts containing structured markers for control flow and MCP tool calls.
- Expose a flat, kind-qualified symbol table for LSP hover, go-to-definition, find references, and rename.
- Represent workflows as a static node-and-edge graph suitable for GUI visualization.
- Keep the control map and step prompts inside `.qtm` source instead of external `steps/*.md` files.
- Treat a single `.qtm` file and a directory of `*.qtm` files as identical modules, supporting multiple workflows per module.

### Non-Goals

- Deterministic runtime execution or runtime guarantees for workflows, cycles, guards, or state.
- Backward compatibility with Nunjucks templates or XML-in-markdown charters.
- Defining harness or MCP prompt-rendering syntax for `spawn` or target formatting conventions.
- An expression evaluator (`${...}`, `{% ... %}`, arithmetic, or boolean operators).
- Template slot injection inside prompt strings.
- Typed or structured params; workflow params are strings.

## Compilation Model

Proposed: `qtm` compiles a module and caller `params` into a charter prompt per `workflow`, separate prompts for steps with `inline = false`, and launch metadata (`kind`, `description`, `params`).

```text
*.qtm module + leap params
         │
         ▼
   qtm compiler
     - resolves mod references and flat symbols
     - checks static invariants and requires rules
     - resolves exact param matches via condition.match
     - wraps block entries and emits state anchors
         │
         ├──► Charter prompt (persona, <forbidden>, objective, state anchors, blocks, <workflow>)
         ├──► JIT step prompts (one prompt per step with inline = false)
         └──► Launch metadata (kind, description, params)
```

### Compile Time vs. Prompt Time

| Concern                                      | Resolved By          | Behavior                                                                                                       |
| :------------------------------------------- | :------------------- | :------------------------------------------------------------------------------------------------------------- |
| `mod`                                        | `qtm` compiler       | Resolves symbols from another file or directory module                                                         |
| `block`                                      | `qtm` compiler       | Wraps `prompt` in `<delimiter>...</delimiter>` or emits raw text when `delimiter = ""`                         |
| `state`                                      | `qtm` compiler       | Emits declared anchors into the charter and renders markers where referenced                                   |
| `step.inline`                                | `qtm` compiler       | `false` withholds step instructions from the charter and emits a JIT prompt; `true` embeds them in the charter |
| `condition.match`                            | `qtm` compiler       | Emits only the branch matching `param.<name>`                                                                  |
| `guard`, `until`, `each`, `overflow`, `halt` | Agent at prompt time | Emitted verbatim as charter-language statements                                                                |
| `spawn`                                      | Agent at prompt time | Emitted as delegation markers naming target workflow, agent, model, and passed `params`                        |

### Delivery

| Artifact        | Contains                                                                 | Delivery cost                |
| --------------- | ------------------------------------------------------------------------ | ---------------------------- |
| Charter prompt  | Control map, reserved/declared blocks, inline step bodies, state anchors | Present for the whole flight |
| JIT step prompt | Body of a step with `inline = false`                                     | Loaded at that step          |
| Launch metadata | Workflow `kind`, `description`, exposed `params`                         | Never enters flight context  |

Source flow position is execution order. Emitted order is generated per container; source carries no `order` attribute. A branch pruned by `condition.match` emits nothing.

### Syntax and Module Scope

`qtm` uses HCL-inspired blocks (`kind "name" { ... }`), Python-style triple-quoted strings (`"""..."""`), `#` or `//` comments, and list literals (`[...]`).

All `*.qtm` files in one directory share a single flat namespace. Splitting one file into `workflow.qtm`, `steps.qtm`, `blocks.qtm`, and `state.qtm` inside the same directory produces identical output.

### Reserved Kinds

All kinds share one module scope, and every `(kind, name)` pair is unique per module.

| Kind        | Role                                                                       |
| :---------- | :------------------------------------------------------------------------- |
| `mod`       | Namespaces another `.qtm` file or directory module                         |
| `param`     | Compile-time input supplied by caller                                      |
| `state`     | Typed vocabulary anchor shared across steps, cycles, and spawns            |
| `block`     | Reusable prose chunk with optional XML delimiter tags                      |
| `step`      | Atomic work unit holding its instruction and delivery mode                 |
| `condition` | Prompt-time guard/selection, or compile-time `param` match                 |
| `cycle`     | Prompt-time guarded repetition                                             |
| `spawn`     | Named delegation node (`workflow`, `agent`, `model`, `params`, `requires`) |
| `workflow`  | Charter frame, launch contract, and ordered flow map                       |

### Charter Emission Order

Proposed emission order for a compiled `workflow` charter:

1. `persona`
2. `forbidden` wrapped in `<forbidden>...</forbidden>`
3. `objective`
4. `state` anchors listed in `requires`
5. `blocks` entries in declared list order, with any `condition.match` blocks resolved in place
6. `<workflow>` block compiled from `flow`, containing only `step`, `condition`, `cycle`, `spawn`, and nested `workflow` nodes

Choice: Keeping `blocks`-producing match conditions inside `blocks` and `flow`-producing match conditions inside `flow` ensures `<workflow>` contains only control nodes.

## Construct Design

### `mod`

Declares an explicit dependency on another `.qtm` file or directory module using the same `kind "name" {}` syntax as every other block.

| Attribute | Required | Type   | Compiler Behavior                                                                     |
| :-------- | :------: | :----- | :------------------------------------------------------------------------------------ |
| `src`     |   Yes    | string | Relative path from the declaring module directory to another `.qtm` file or directory |

Cross-module references use `mod.<name>.<kind>.<symbol>`, such as `mod.os.block.interpreter` or `mod.shared.workflow.lint`.

### `param`

Boundary: `param` is an immutable compile-time input supplied on launch. It must not be conflated with `state`.

| Attribute     | Required | Type            | Compiler Behavior                                                                 |
| :------------ | :------: | :-------------- | :-------------------------------------------------------------------------------- |
| `description` |    No    | string          | Surfaced in launch metadata and LSP hover                                         |
| `options`     |    No    | list of strings | Rejects values outside the list at compile time                                   |
| `default`     |    No    | string          | Used when the caller omits an optional `param`; must belong to `options` when set |

Param values are strings. A param with `default` is optional; a param without `default` is required. The caller supplies only declared params, supplies every required param, and stays within `options`; missing required params, undeclared params, and out-of-domain values are compile errors.

### `state`

Declares a shared vocabulary anchor so the LLM uses consistent names and shapes across steps, cycles, and spawns.

| Attribute     | Required | Type            | Compiler Behavior                                                                 |
| :------------ | :------: | :-------------- | :-------------------------------------------------------------------------------- |
| `type`        |   Yes    | type expression | `string \| number \| bool \| any \| list(T) \| map(T) \| set(T) \| object({...})` |
| `description` |    No    | string          | Emitted into charter anchors and shown on LSP hover                               |
| `default`     |    No    | literal         | Checked against `type` at compile time                                            |

Choice: `state` carries no runtime store. Declared `state` anchors listed in `workflow.requires` emit into the charter, and references such as `cycle.carry` or `spawn.params` render as prompt markers for the LLM.

### `block`

Choice: Unify reusable prompt fragments and arbitrary XML blocks (`<frame>`, `<tone>`, `<engine>`, `<pages>`) into one `block` construct.

| Attribute   | Required | Type   | Compiler Behavior                                                        |
| :---------- | :------: | :----- | :----------------------------------------------------------------------- |
| `prompt`    |   Yes    | string | Plain text or `"""..."""` content                                        |
| `delimiter` |    No    | string | Wrapper tag name defaulting to the block name; `""` emits unwrapped text |

Unique symbol names paired with `delimiter = "frame"` let multiple blocks emit identical XML tags without symbol collisions.

| Failure Mode                                             | Construct                             |
| :------------------------------------------------------- | :------------------------------------ |
| Repeated rules drifting across charters or step variants | Single `block` referenced by name     |
| Hidden `include` paths inside prose                      | Explicit `blocks = [ block.* ]` lists |
| Symbol collisions on common XML tags like `<frame>`      | Optional `delimiter` override         |

### `step`

Holds one unit of work and declares whether it loads just in time or embeds inline in the charter.

| Attribute  |  Required   | Type                                                       | Default | Compiler Behavior                                                                                   |
| :--------- | :---------: | :--------------------------------------------------------- | :------ | :-------------------------------------------------------------------------------------------------- |
| `inline`   |     No      | bool                                                       | `false` | `false` emits a self-closing tag in `<workflow>` plus a separate JIT prompt; `true` embeds the body |
| `prompt`   | Conditional | string                                                     | None    | Instruction text, mutually exclusive with `blocks`                                                  |
| `blocks`   | Conditional | list of `block.*` or `blocks`-producing `condition.*` refs | None    | Ordered blocks forming the instruction, mutually exclusive with `prompt`                            |
| `requires` |     No      | list of `param.*` or `state.*` refs                        | `[]`    | Anchors referenced by this step                                                                     |

Boundary: Every `step` defines either `prompt` or `blocks`, never both and never neither. Empty step stubs and `extends` inheritance do not exist; shared step variants compose through `blocks`.

Placement: `halt` is a flow-entry lever, not a step attribute. Proposed syntax: `step.<name> { halt = "..." }`. A halt placement stops all subsequent steps, rounds, and outer flows, so a shared step can be halted at one placement and not another.

| Failure Mode                                         | Construct                                                             |
| :--------------------------------------------------- | :-------------------------------------------------------------------- |
| Control map separated from step instructions on disk | `prompt` or `blocks` lives inside `step`                              |
| Future instructions appearing in the charter         | `inline = false` withholds step content from `<workflow>`             |
| Over-fetching on trivial steps                       | `inline = true` embeds content directly in `<workflow>`               |
| Ambiguous merging of `blocks` and `prompt`           | `step.prompt` and `step.blocks` are mutually exclusive                |
| Copy-paste drift across step variants                | Shared `block` composition via `blocks`                               |
| Referencing state or params without anchoring them   | Declared `requires = [ ... ]` checked against `workflow.requires`     |
| Post-halt fallthrough                                | Flow-entry `halt` stops all subsequent steps, rounds, and outer flows |

### `condition`

Three mutually exclusive forms separate prompt-time judgment from compile-time parameter selection. Never mix forms within one `condition`.

| Form      | Header                                               | Branches                                                    | Resolution Time                                                      |
| :-------- | :--------------------------------------------------- | :---------------------------------------------------------- | :------------------------------------------------------------------- |
| Guarding  | `guard`, `flow`, optional `requires`                 | None                                                        | Prompt time — emitted as `<condition guard="...">`                   |
| Selecting | No top-level `guard` or `match`, optional `requires` | `when "<name>" { guard, flow }` and one `default { flow }`  | Prompt time — emitted as `<condition>` with `<when>` and `<default>` |
| Matching  | `match = param.<name>`, optional `requires`          | `when "<value>" { flow or blocks }` plus optional `default` | Compile time — compiler substitutes only the matching branch         |

Boundary: Charter `guard` statements are never expressions. Compile-time `match` accepts only a declared `param.<name>` and exact literal keys; when the param has `options`, every `when` key belongs to the option list.

Every branch of one `condition` produces the same kind: all `blocks` or all `flow`. Conditions producing `blocks` sit in `workflow.blocks` or `step.blocks`; conditions producing `flow` sit in `workflow.flow` or `cycle.flow`.

Matching arms resolve in declared order; the first matching arm wins. A matching condition emits only its matching arm; unmatched arms never reach delivery. When no arm matches and no `default` is present, the condition emits nothing.

| Failure Mode                                         | Construct                                                       |
| :--------------------------------------------------- | :-------------------------------------------------------------- |
| Emitting unused branches for known leap params       | `match = param.<name>` pruned at compile time                   |
| Dynamic path concatenation for per-option blocks     | Explicit `when` branch referencing a named `block`              |
| Non-control prose tags appearing inside `<workflow>` | `blocks`-producing match conditions sit in `blocks`, not `flow` |
| Improvised branching or silent fallthrough           | Named guards and mandatory `default` on selecting form          |
| Ambiguous branch precedence                          | First match in declared order                                   |

### `cycle`

Compiles into a guarded `<cycle>` prompt block. Cycles must not nest inside another cycle directly or transitively through `condition` or `workflow`.

| Attribute  |  Required   | Type                                | Compiler Behavior                                                          |
| :--------- | :---------: | :---------------------------------- | :------------------------------------------------------------------------- |
| `each`     | Conditional | string                              | Emitted as `each="..."` charter statement                                  |
| `until`    | Conditional | string                              | Emitted as `until="..."` closure statement, required when `each` is absent |
| `carry`    |     No      | `state.*` ref or string             | Renders `state` marker or description, or passes charter string verbatim   |
| `resume`   |     No      | string                              | Emitted as `resume="..."` re-entry rule                                    |
| `limit`    | Conditional | integer                             | Integer `>= 1`. Required when `each` is absent or `overflow` is set        |
| `overflow` | Conditional | string                              | Required when `limit` is set; fires at limit                               |
| `requires` |     No      | list of `param.*` or `state.*` refs | Anchors referenced by this cycle                                           |
| `flow`     |     Yes     | list of refs                        | Compiled into inner cycle elements with sequential `order`                 |

Boundary: Cycles bounded by `each` may omit `until`, `limit`, and `overflow`. `carry` is optional on all cycles.

| Failure Mode                                 | Construct                                            |
| :------------------------------------------- | :--------------------------------------------------- |
| Early exit or agent self-termination         | Closure authority named in `until`                   |
| Spin or vague exit criteria                  | Single checkable statement in `until`                |
| Skipped or double-processed items            | Explicit `each` cursor instruction                   |
| Referencing carry state without anchoring it | `carry = state.<name>` checked against `requires`    |
| Blind redo on subsequent rounds              | `resume` delta rule                                  |
| Runaway repetition on open-ended loops       | `limit` paired with `overflow` when `each` is absent |

### `spawn`

Declares an isolated sub-agent delegation node inside a `flow` list.

| Attribute  | Required | Type                                        | Role                                                                 |
| :--------- | :------: | :------------------------------------------ | :------------------------------------------------------------------- |
| `workflow` |   Yes    | local or `mod.*` `workflow` ref             | Target workflow node for graph edges and navigation                  |
| `agent`    |    No    | string                                      | Harness-registered agent name                                        |
| `model`    |    No    | string                                      | Model override for the delegated run                                 |
| `params`   |    No    | object of literals, `param.*`, or `state.*` | Arguments rendered as values or markers for the LLM to pass on spawn |
| `requires` |    No    | list of `param.*` or `state.*` refs         | Declares anchors referenced by `spawn.params`                        |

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

Literal values in `spawn.params` render directly into the prompt, while `state.*` and `param.*` entries render as markers so the LLM substitutes the current value when calling the spawn tool.

Boundary: Trigger location determines execution isolation. Direct launches from the harness or MCP follow `workflow.kind` (`"inline"` or `"agent"`), while `flow` lists keep `workflow.<name>` inline and delegate `spawn.<name>` to a fresh agent context.

| Failure Mode                                           | Construct                                                            |
| :----------------------------------------------------- | :------------------------------------------------------------------- |
| Session noise carried into review or lint steps        | `spawn` draws an explicit fresh-context boundary                     |
| Agent or model selection buried in prose               | Declared `agent` and `model` attributes on `spawn`                   |
| Referencing state in spawn params without anchoring it | `requires` lists every `state.*` or `param.*` used in `spawn.params` |
| Local calls confused with delegated runs               | Distinct `workflow.*` vs. `spawn.*` references                       |

### `workflow`

Declares the launch contract, charter frame, anchored vocabulary, and ordered control map compiled into a charter prompt.

| Attribute     | Required | Type                                                      | Compiler Behavior                                                                 |
| :------------ | :------: | :-------------------------------------------------------- | :-------------------------------------------------------------------------------- |
| `kind`        |   Yes    | `"inline"` or `"agent"`                                   | Emitted into launch metadata                                                      |
| `description` |   Yes    | string                                                    | Emitted into launch metadata                                                      |
| `persona`     |    No    | string                                                    | Role or vantage the workflow operates under                                       |
| `forbidden`   |    No    | list of strings                                           | Constraints emitted before `<workflow>` inside `<forbidden>`                      |
| `objective`   |    No    | string                                                    | Job definition and success criteria                                               |
| `requires`    |    No    | list of `param.*` or `state.*` refs                       | Exposes `param.*` in launch metadata and emits `state.*` anchors into the charter |
| `blocks`      |    No    | list of `block.*` or `blocks`-matching `condition.*` refs | Emitted in declared order before `<workflow>`                                     |
| `flow`        |   Yes    | list of refs                                              | Compiled sequentially with generated `order` attributes                           |

Boundary: One `.qtm` module may declare multiple `workflow` blocks sharing steps, blocks, state, and params.

| Failure Mode                                       | Construct                                                           |
| :------------------------------------------------- | :------------------------------------------------------------------ |
| Caller guessing inline vs. agent launch mode       | Required `kind` attribute                                           |
| Manual `order` renumbering errors                  | Generated sequential `order` from `flow` list position              |
| Role, boundary, or goal drift across steps         | `persona`, `forbidden`, and `objective` declared once               |
| Referencing state or params without requiring them | `requires` checked statically across `workflow` and reachable nodes |
| Duplicated branches for distinct jobs              | Multiple `workflow` blocks sharing common declarations              |

## Static Invariants

| Rule                                                                                                                                         | Severity | Reason                                                            |
| :------------------------------------------------------------------------------------------------------------------------------------------- | :------- | :---------------------------------------------------------------- |
| Every `(kind, name)` pair is unique per module                                                                                               | error    | Unambiguous resolution, rename, and `mod` namespacing             |
| Every reference resolves to a declared symbol of the expected kind                                                                           | error    | Prevent broken references in emitted prompts and GUI graphs       |
| `mod` and `workflow` dependency graphs are acyclic                                                                                           | error    | Guarantee compilation terminates                                  |
| No `cycle` is reachable from another `cycle`, directly or transitively                                                                       | error    | Ensure each prompt contains at most one active cycle              |
| `condition` forms are never mixed inside one declaration                                                                                     | error    | Keep prompt-time guards and compile-time matches distinct         |
| Every branch of one `condition` produces the same kind, all `blocks` or all `flow`                                                           | error    | Keep container output types consistent                            |
| `cycle` defines `each` or `until`                                                                                                            | error    | Prevent unbounded cycles with no exit condition                   |
| `cycle` without `each` defines `until`, `limit`, and `overflow`                                                                              | error    | Guarantee closure and runaway bounds when cursor is absent        |
| `cycle` with `limit` defines `overflow`, and `overflow` requires `limit`                                                                     | error    | Keep limit and overflow action paired                             |
| Every `step` defines non-empty `prompt` or non-empty `blocks`, never both                                                                    | error    | Prevent empty stubs and ambiguous composition                     |
| `state.default` conforms to `state.type`                                                                                                     | error    | Reject invalid state defaults before emission                     |
| `param.default` belongs to `param.options` when `options` is set                                                                             | error    | Reject out-of-domain defaults before emission                     |
| Caller supplies every param in `workflow.requires` that lacks `default`, supplies no undeclared params, and stays within `options`           | error    | Validate the launch boundary                                      |
| `condition.match` names a declared `param.*`, and every `when` key is a legal value of that param                                            | error    | Prevent dead or out-of-domain match arms                          |
| Every option of a required `param` with `options` has a `when` branch in any `condition` matching on it unless the condition has a `default` | error    | Prevent unhandled required inputs                                 |
| Any `condition.match` `param.*` appears in `condition.requires` when set, and in every reaching `workflow.requires`                          | error    | Guarantee matched params are declared at the workflow boundary    |
| Any `cycle.carry` `state.*` appears in `cycle.requires` when set, and in every reaching `workflow.requires`                                  | error    | Guarantee carried state is anchored at the workflow boundary      |
| Every `state.*` or `param.*` in `spawn.params` appears in `spawn.requires` and in every reaching `workflow.requires`                         | error    | Guarantee spawn arguments are anchored at the workflow boundary   |
| Every entry in a reachable node's `requires` appears in every enclosing `workflow.requires`                                                  | error    | Guarantee node anchor dependencies close at the workflow boundary |
| Flow items trailing an unconditional halt placement trigger a diagnostic                                                                     | warning  | Flag unreachable flow steps                                       |

## Examples

### `handoff.qtm`

```qtm
param "lens" {
  description = "Artifact expectation preset to load"
  options     = [ "changelog", "diagnosis", "none" ]
  default     = "none"
}

block "handoff_frame" {
  delimiter = "frame"
  prompt    = """
    A document exists to serve the business. What a document is not:
    - Story of the context window.
    - Story of your quest.

    A document exists to quickly appraise the next reader on what was decided.
    A document exists as a load bearing artifact so that the next user can make informed decisions.

    - Requirements and contents of the document shape the structure of the document.
    - Requirements and contents of the document shape the size of the document.
    - The contents of the discovery shape the document.
    - State the load-bearing fact once.
  """
}

block "lens_changelog" {
  delimiter = "preset"
  prompt    = "Expectations for changelog artifacts."
}

block "lens_diagnosis" {
  delimiter = "preset"
  prompt    = "Expectations for diagnosis artifacts."
}

block "lens_missing" {
  delimiter = ""
  prompt    = """
    Release again with a named lens to load the artifact expectations:

    - changelog
    - diagnosis

    Otherwise, continue with your own lens.
  """
}

condition "preset" {
  match = param.lens

  when "changelog" {
    blocks = [ block.lens_changelog ]
  }

  when "diagnosis" {
    blocks = [ block.lens_diagnosis ]
  }

  default {
    blocks = [ block.lens_missing ]
  }
}

step "draft" {
  inline = true
  prompt = """
    Draft the complete document in memory.
    Apply the forbidden acts as constraints and the frame as guidance.
  """
}

step "references" {
  prompt = "Attach exact file paths, symbols, and artifact links referenced in the draft."
}

step "checklist" {
  prompt = "Verify every load-bearing claim against source artifacts before handoff."
}

step "finalize" {
  prompt = "Return the verified handoff document untouched."
}

workflow "handoff" {
  kind        = "inline"
  description = "handoff documents without losing fidelity."
  persona     = "You are a technical documentation specialist. You demand clarity and fidelity from the artifacts you produce."
  objective   = "Write the handoff as the document per the fidelity requirements. Success: the next reader is quickly appraised and can make informed decisions from the document alone."

  forbidden = [
    "Never read neighbouring documents for house style.",
    "Never narrate process machinery.",
    "Never invent vocabulary.",
    "Never fix the headings before the content exists.",
    "Never pre-empt the document length.",
    "Never convert a settled decision into an open question.",
    "Never write a summary as a table of contents or an english prowess test.",
    "Never write the document the request did not demand.",
  ]

  requires = [ param.lens ]
  blocks   = [ block.handoff_frame, condition.preset ]

  flow = [
    step.draft,
    step.references,
    step.checklist,
    step.finalize { halt = "the document is handed back" },
  ]
}
```

### Compiled Output: `handoff` With `lens = "changelog"`

Charter prompt:

```markdown
You are a technical documentation specialist. You demand clarity and fidelity from the artifacts you produce.

<forbidden>
- Never read neighbouring documents for house style.
- Never narrate process machinery.
- Never invent vocabulary.
- Never fix the headings before the content exists.
- Never pre-empt the document length.
- Never convert a settled decision into an open question.
- Never write a summary as a table of contents or an english prowess test.
- Never write the document the request did not demand.
</forbidden>

Write the handoff as the document per the fidelity requirements. Success: the next reader is quickly appraised and can make informed decisions from the document alone.

<frame>
A document exists to serve the business. What a document is not:
- Story of the context window.
- Story of your quest.

A document exists to quickly appraise the next reader on what was decided.
A document exists as a load bearing artifact so that the next user can make informed decisions.

- Requirements and contents of the document shape the structure of the document.
- Requirements and contents of the document shape the size of the document.
- The contents of the discovery shape the document.
- State the load-bearing fact once.

</frame>

<preset>
Expectations for changelog artifacts.
</preset>

<workflow>
  <step name="draft" order="1" inline="true">
    Draft the complete document in memory.
    Apply the forbidden acts as constraints and the frame as guidance.
  </step>
  <step name="references" order="2"/>
  <step name="checklist" order="3"/>
  <step name="finalize" order="4" halt="the document is handed back"/>
</workflow>
```

Compiled JIT prompt for `step.references`:

```markdown
Attach exact file paths, symbols, and artifact links referenced in the draft.
```

### Loop Writer With Shared Modules, Anchored State, and Spawned Lint

```qtm
mod "os" {
  src = "../_os"
}

param "lint_mode" {
  description = "Linter strictness"
  options     = [ "standard", "strict" ]
  default     = "standard"
}

state "pages_written" {
  description = "The pages written so far during loop creation"
  type        = list(string)
  default     = []
}

state "corrections" {
  description = "Confirmed add, remove, or refine corrections"
  type        = list(string)
  default     = []
}

block "tone" {
  prompt = "Write for the person who will fly this loop."
}

block "engine" {
  prompt = "Quantm delivers JIT instructions so the active session flies blind to upcoming steps and avoids gamification."
}

block "pages" {
  prompt = "A loop defines charter framing and step units; dynamic steps load JIT, inline steps embed instructions."
}

block "confirm_gate" {
  delimiter = ""
  prompt    = "Anything missing or unclear: settle it with the user, one question at a time, best guess attached. Nothing is written until every answer is confirmed."
}

block "confirm_create" {
  delimiter = ""
  prompt    = "Confirm from this conversation: the picture as approved, scope, kind, routine, name, description, step names, and assumptions."
}

block "confirm_refine" {
  delimiter = ""
  prompt    = "Confirm from this conversation: the target loop, the refined picture, and each correction as add, remove, or refine."
}

step "validate_create" {
  inline = true
  blocks = [ block.confirm_create, block.confirm_gate ]
}

step "validate_refine" {
  inline = true
  blocks = [ block.confirm_refine, block.confirm_gate ]
}

step "spec" {
  prompt = "Produce the loop specification from the confirmed answers."
}

step "skill" {
  inline = true
  prompt = "Load the instruct skill."
}

step "charter" {
  prompt = "Write the workflow charter block using the confirmed persona, forbidden rules, objective, and flow."
}

step "write_step" {
  prompt = "Author the current step block with its prompt, inline mode, and carry references."
}

step "remove" {
  inline = true
  prompt = "Delete the removed step and update flow."
}

step "lint_charter" {
  prompt = "Check charter fields, forbidden boundaries, and flow references against Quantm rules."
}

step "lint_steps" {
  prompt = "Verify every step matches its gamification sensitivity and carries complete instructions."
}

step "lint_report" {
  prompt = "Return all structural and charter violations without modifying source files."
}

condition "removes_step" {
  guard = "a correction removes a step"
  flow  = [ step.remove ]
}

cycle "write_steps" {
  each     = "every step in the approved picture"
  carry    = state.pages_written
  requires = [ state.pages_written ]
  flow     = [ step.write_step ]
}

cycle "refine_steps" {
  each     = "every step touched by the corrections"
  carry    = state.corrections
  requires = [ state.corrections ]
  flow     = [ step.write_step ]
}

workflow "lint" {
  kind        = "agent"
  description = "Checks a written loop against Quantm rules."
  objective   = "Report structural and charter violations without editing the loop."
  forbidden   = [ "Never edit the source files directly." ]
  requires    = [ param.lint_mode ]

  flow = [
    step.lint_charter,
    step.lint_steps,
    step.lint_report,
  ]
}

spawn "lint" {
  workflow = workflow.lint
  agent    = "charter-linter"
  model    = "sonnet"
  params   = {
    lint_mode = "strict"
  }
}

workflow "create_loop" {
  kind        = "inline"
  description = "Writes a new loop from an approved picture."
  objective   = "Write the charter and steps from the confirmed answers, then lint."

  forbidden = [
    "Never re-interview.",
    "Never write a step outside the picture.",
    "Never copy the picture into the prompts.",
    "Never narrate reasoning or explain why a rule exists.",
  ]

  requires = [ state.pages_written ]

  blocks = [
    block.tone,
    block.engine,
    block.pages,
    mod.os.block.interpreter,
  ]

  flow = [
    step.validate_create,
    step.spec,
    step.skill,
    step.charter,
    cycle.write_steps,
    spawn.lint,
  ]
}

workflow "refine_loop" {
  kind        = "inline"
  description = "Applies confirmed corrections to an existing loop."
  objective   = "Update the charter and touched steps from the confirmed corrections, then lint."

  forbidden = [
    "Never re-interview.",
    "Never write a step outside the picture.",
    "Never copy the picture into the prompts.",
    "Never narrate reasoning or explain why a rule exists.",
  ]

  requires = [ state.corrections ]

  blocks = [
    block.tone,
    block.engine,
    block.pages,
    mod.os.block.interpreter,
  ]

  flow = [
    step.validate_refine,
    step.spec,
    step.skill,
    step.charter,
    cycle.refine_steps,
    condition.removes_step,
    spawn.lint,
  ]
}
```

## Open questions

- Proposed: `halt` placement uses `step.<name> { halt = "..." }` on a flow entry. Alternative flow-entry forms remain open.
- Exact prompt marker syntax for `state` anchors and `state.*` or `param.*` references is renderer-owned; this design fixes anchor and reference semantics only.
