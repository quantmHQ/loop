# `qtm` Control Language Specification

## Problem

Workflows authored as markdown charters with XML control tags and Nunjucks templates suffer from four structural flaws:

- Control flow lives in `charter.md` while step prompts live in separate `steps/*.md` files, forcing readers across files to understand one workflow.
- Conditional `{% include %}` tags bury branching and dynamic path concatenation (`'presets/' + name + '.njk'`) inside prompt prose instead of declaring valid targets.
- One-charter-per-folder constraints force multi-mode workflows to duplicate `<workflow>` blocks across `{% if %}` and `{% elif %}` branches.
- Launch mode (`inline` or `agent`) and caller parameters (`params`) lack a typed declaration at the workflow boundary.

Boundary: `qtm` is a prompt compiler, not a deterministic execution engine. Compiled output preserves Quantm's core constraint: agents fly blind to upcoming steps to counter recency bias and instruction gamification.

## Scope and Boundaries

### Goals

- Keep the control map and step prompts inside `.qtm` source instead of external `steps/*.md` files.
- Compile flat, named declarations (`kind "name" {}`) into charter prompts, just-in-time step prompts, and MCP launch metadata.
- Treat a single `.qtm` file and a directory of `*.qtm` files as identical modules.
- Separate compile-time resolution (`import`, `block`, `param` matching) from prompt-time instructions (`guard`, `until`, `each`, `carry`, `halt`, `spawn`).
- Expose a flat symbol table suitable for LSP hover, go-to-definition, rename, and static diagnostics.

### Non-Goals

- Deterministic runtime execution of workflows, cycles, guards, or state.
- Backward compatibility with Nunjucks templates or XML-in-markdown charters.
- Defining the interpreter's rendering syntax for `spawn` or target formatting conventions.
- An expression evaluator (`${...}`, `{% ... %}`, arithmetic, or boolean operators).
- Template slot injection inside prompt strings.

## Compilation Model

`qtm` compiles a module and caller `params` into a charter prompt per `workflow`, separate prompts for steps with `inline = false`, and structured launch metadata (`kind`, `description`, `params`).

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

### Compile Time vs. Prompt Time

| Concern                                      | Resolved By             | Behavior                                                                                                       |
| :------------------------------------------- | :---------------------- | :------------------------------------------------------------------------------------------------------------- |
| `import`                                     | `qtm` compiler          | Resolves symbols from another file or directory module                                                         |
| `block`                                      | `qtm` compiler          | Wraps `prompt` in `<delimiter>...</delimiter>` or emits raw text when `delimiter = ""`                         |
| `step.inline`                                | `qtm` compiler          | `false` withholds step instructions from the charter and emits a JIT prompt; `true` embeds them in the charter |
| `condition.match`                            | `qtm` compiler          | Emits only the branch matching `param.<name>`                                                                  |
| `guard`, `until`, `each`, `overflow`, `halt` | Agent at prompt time    | Emitted verbatim as charter-language statements                                                                |
| `state`                                      | Agent at prompt time    | Rendered where referenced, such as in `cycle.carry`                                                            |
| `spawn`                                      | Interpreter and harness | Delegates the target `workflow` to a fresh agent context                                                       |

### Syntax and Module Scope

`qtm` uses HCL-inspired blocks (`kind "name" { ... }`), Python-style triple-quoted strings (`"""..."""`), `#` or `//` comments, and list literals (`[...]`).

All `*.qtm` files in one directory share a single flat namespace. Splitting one file into `workflow.qtm`, `steps.qtm`, `blocks.qtm`, and `state.qtm` inside the same directory produces identical output.

Cross-directory reuse requires an explicit top-level import:

```qtm
import "../_os" as os
```

Imported symbols use the alias prefix `os.block.interpreter`. Implicit filesystem lookup does not occur.

### Reserved Kinds

| Kind        | Role                                                       | Scope Rule        |
| :---------- | :--------------------------------------------------------- | :---------------- |
| `import`    | Imports another `.qtm` file or directory under an alias    | File-local alias  |
| `param`     | Compile-time input supplied by caller                      | Unique per module |
| `state`     | Typed description of data carried across steps or cycles   | Unique per module |
| `block`     | Reusable prose chunk with optional XML delimiter tags      | Unique per module |
| `step`      | Atomic work unit holding its instruction and delivery mode | Unique per module |
| `condition` | Prompt-time guard/selection, or compile-time `param` match | Unique per module |
| `cycle`     | Prompt-time guarded repetition                             | Unique per module |
| `spawn`     | Named delegation target (`workflow`, `agent`, `model`)     | Unique per module |
| `workflow`  | Charter frame, launch contract, and ordered flow map       | Unique per module |

### Charter Emission Order

Proposed emission order for a compiled `workflow` charter:

1. `persona`
2. `forbidden` wrapped in `<forbidden>...</forbidden>`
3. `objective`
4. `blocks` entries in declared list order
5. `<workflow>` block compiled from `flow`

Choice: Flat declarations compiled into `<workflow>` keep authoring scannable while delivering structured prompts aligned with Quantm's instruction model.

## Construct Design

### `param`

Boundary: `param` is an immutable compile-time input supplied on launch. It must not be conflated with `state`.

| Attribute     | Required | Type            | Compiler Behavior                                                |
| :------------ | :------: | :-------------- | :--------------------------------------------------------------- |
| `description` |    No    | string          | Surfaced in launch metadata and LSP hover                        |
| `options`     |    No    | list of strings | Rejects values outside the list at compile time                  |
| `required`    |    No    | bool            | Defaults to `false`, failing compilation when omitted and `true` |
| `default`     |    No    | literal         | Used when caller omits an optional `param`                       |

### `state`

Declares the typed shape and meaning of data carried across steps or cycle rounds.

| Attribute     | Required | Type                      | Compiler Behavior                                                         |
| :------------ | :------: | :------------------------ | :------------------------------------------------------------------------ |
| `type`        |   Yes    | HCL-style type expression | Accepts `string`, `number`, `bool`, `any`, `list`, `map`, `set`, `object` |
| `description` |    No    | string                    | Surfaced on LSP hover                                                     |
| `default`     |    No    | literal                   | Checked against `type` at compile time                                    |

### `block`

Choice: Unify reusable prompt fragments and arbitrary XML blocks (`<frame>`, `<tone>`, `<engine>`, `<pages>`) into one `block` construct.

| Attribute   | Required | Type   | Compiler Behavior                                                        |
| :---------- | :------: | :----- | :----------------------------------------------------------------------- |
| `prompt`    |   Yes    | string | Plain text or `"""..."""` content                                        |
| `delimiter` |    No    | string | Wrapper tag name defaulting to the block name; `""` emits unwrapped text |

Unique symbol names paired with `delimiter = "frame"` let multiple blocks emit identical XML tags without symbol collisions.

| Failure Mode                                             | Lever                                 |
| :------------------------------------------------------- | :------------------------------------ |
| Repeated rules drifting across charters or step variants | Single `block` referenced by name     |
| Hidden `include` paths inside prose                      | Explicit `blocks = [ block.* ]` lists |
| Symbol collisions on common XML tags like `<frame>`      | Optional `delimiter` override         |

### `step`

Holds one unit of work and declares whether it loads just in time or embeds inline in the charter.

| Attribute |  Required   | Type                   | Default | Compiler Behavior                                                                                   |
| :-------- | :---------: | :--------------------- | :------ | :-------------------------------------------------------------------------------------------------- |
| `inline`  |     No      | bool                   | `false` | `false` emits a self-closing tag in `<workflow>` plus a separate JIT prompt; `true` embeds the body |
| `prompt`  | Conditional | string                 | None    | Instruction text, mutually exclusive with `blocks`                                                  |
| `blocks`  | Conditional | list of `block.*` refs | None    | Ordered blocks forming the instruction, mutually exclusive with `prompt`                            |
| `halt`    |     No      | string                 | None    | Emitted as `halt="..."` termination instruction                                                     |

Boundary: Every `step` defines either `prompt` or `blocks`, never both and never neither. Empty step stubs and `extends` inheritance do not exist; shared step variants compose through `blocks`.

| Failure Mode                                         | Lever                                                      |
| :--------------------------------------------------- | :--------------------------------------------------------- |
| Control map separated from step instructions on disk | `prompt` or `blocks` lives inside `step`                   |
| Future instructions leaking into the charter         | `inline = false` withholds step content from `<workflow>`  |
| Over-fetching on trivial steps                       | `inline = true` embeds content directly in `<workflow>`    |
| Ambiguous merging of `blocks` and `prompt`           | `step.prompt` and `step.blocks` are mutually exclusive     |
| Copy-paste drift across step variants                | Shared `block` composition via `blocks`                    |
| Post-abort fallthrough                               | `halt` stops all subsequent steps, rounds, and outer flows |

### `condition`

Three mutually exclusive forms separate prompt-time judgment from compile-time parameter selection. Never mix forms within one `condition`.

| Form      | Header                      | Branches                                                         | Resolution Time                                                      |
| :-------- | :-------------------------- | :--------------------------------------------------------------- | :------------------------------------------------------------------- |
| Guarding  | `guard` and `flow`          | None                                                             | Prompt time — emitted as `<condition guard="...">`                   |
| Selecting | Neither `guard` nor `match` | `when "<name>" { guard, flow }` and one `default { flow }`       | Prompt time — emitted as `<condition>` with `<when>` and `<default>` |
| Matching  | `match = param.<name>`      | `when "<value>" { flow or blocks }` plus `default` when required | Compile time — compiler substitutes only the matching branch         |

Boundary: Charter `guard` statements are never expressions. Compile-time `match` accepts only a declared `param.<name>` and exact literal keys.

| Failure Mode                                   | Lever                                                  |
| :--------------------------------------------- | :----------------------------------------------------- |
| Emitting unused branches for known leap params | `match = param.<name>` pruned at compile time          |
| Dynamic path concatenation for presets         | Explicit `when` branch referencing a named `block`     |
| Improvised branching or silent fallthrough     | Named guards and mandatory `default` on selecting form |
| Ambiguous branch precedence                    | First match in declared order                          |

### `cycle`

Compiles into a guarded `<cycle>` prompt block. Cycles must not nest inside another cycle directly or transitively through `condition` or `workflow`.

| Attribute  |  Required   | Type          | Compiler Behavior                                                           |
| :--------- | :---------: | :------------ | :-------------------------------------------------------------------------- |
| `each`     | Conditional | string        | Emitted as `each="..."` charter statement                                   |
| `until`    | Conditional | string        | Emitted as `until="..."` closure statement, required when `each` is omitted |
| `carry`    |     Yes     | `state.*` ref | Emitted as carry reference                                                  |
| `resume`   |     No      | string        | Emitted as `resume="..."` re-entry rule                                     |
| `limit`    |     Yes     | integer       | Emitted as `limit="..."` (`>= 1`)                                           |
| `overflow` |     Yes     | string        | Emitted as `overflow="..."` action                                          |
| `flow`     |     Yes     | list of refs  | Compiled into inner cycle elements with sequential `order`                  |

| Failure Mode                      | Lever                                 |
| :-------------------------------- | :------------------------------------ |
| Early exit or worker self-closure | Closure authority named in `until`    |
| Spin or vague exit criteria       | Single checkable statement in `until` |
| Skipped or double-processed items | Explicit `each` cursor instruction    |
| Lost state across sessions        | `carry = state.<name>`                |
| Blind redo on subsequent rounds   | `resume` delta rule                   |
| Runaway repetition                | `limit` paired with `overflow`        |

### `spawn`

Declares an isolated sub-agent delegation inside a `flow` list.

| Attribute  | Required | Type             | Role                                             |
| :--------- | :------: | :--------------- | :----------------------------------------------- |
| `workflow` |   Yes    | `workflow.*` ref | Target workflow invoked in a fresh agent context |
| `agent`    |    No    | string           | Harness-registered agent name                    |
| `model`    |    No    | string           | Model override for the delegated run             |

Boundary: Trigger location determines execution isolation. Direct launches from the harness or MCP follow `workflow.kind` (`"inline"` or `"agent"`), while `flow` lists keep `workflow.<name>` inline and delegate `spawn.<name>` to a fresh agent context.

| Failure Mode                                    | Lever                                              |
| :---------------------------------------------- | :------------------------------------------------- |
| Session noise leaking into review or lint steps | `spawn` draws an explicit fresh-context boundary   |
| Agent or model selection buried in prose        | Declared `agent` and `model` attributes on `spawn` |
| Local calls confused with delegated runs        | Distinct `workflow.*` vs. `spawn.*` references     |

### `workflow`

Declares the launch contract, charter frame, and ordered control map compiled into a charter prompt.

| Attribute     | Required | Type                    | Compiler Behavior                                        |
| :------------ | :------: | :---------------------- | :------------------------------------------------------- |
| `kind`        |   Yes    | `"inline"` or `"agent"` | Emitted into launch metadata                             |
| `description` |   Yes    | string                  | Emitted into launch metadata                             |
| `persona`     |    No    | string                  | Role or vantage the workflow operates under              |
| `forbidden`   |    No    | list of strings         | Frontloaded constraints emitted inside `<forbidden>`     |
| `objective`   |    No    | string                  | Job definition and success criteria                      |
| `params`      |    No    | list of `param.*` refs  | Validated at compile time and exposed in launch metadata |
| `blocks`      |    No    | list of `block.*` refs  | Emitted in declared order before `<workflow>`            |
| `flow`        |   Yes    | list of refs            | Compiled sequentially with generated `order` attributes  |

Boundary: One `.qtm` module may declare multiple `workflow` blocks sharing steps, state, and blocks.

| Failure Mode                                 | Lever                                                  |
| :------------------------------------------- | :----------------------------------------------------- |
| Caller guessing inline vs. agent launch mode | Required `kind` attribute                              |
| Manual `order` renumbering errors            | Generated sequential `order` from `flow` list position |
| Role, boundary, or goal drift across steps   | `persona`, `forbidden`, and `objective` declared once  |
| Duplicated branches for distinct modes       | Multiple `workflow` blocks sharing common declarations |

## Static Invariants

| Rule                                                                                 | Reason                                                    |
| :----------------------------------------------------------------------------------- | :-------------------------------------------------------- |
| Unique `(kind, name)` per module and unique `import` alias per file                  | Unambiguous resolution and rename                         |
| Every reference resolves to a declared symbol of the expected kind                   | Prevent broken references in emitted prompts              |
| Acyclic `import` and `workflow` graphs                                               | Guarantee compilation terminates                          |
| No `cycle` reachable from inside any `cycle`, directly or transitively               | Enforce flat one-arc-per-document repetition              |
| `condition` forms are never mixed                                                    | Keep prompt-time guards and compile-time matches distinct |
| `cycle` defines `each`, `until`, or both, and `limit >= 1`                           | Guarantee bounded, closable repetition                    |
| Every `step` defines non-empty `prompt` or non-empty `blocks`, never both            | Prevent empty stubs and ambiguous composition             |
| `state.default` matches `state.type`; `param.default` is in `param.options` when set | Reject invalid defaults before emission                   |
| Required `param` with `options` covers every option in any matching `condition`      | Prevent unhandled caller inputs                           |

## Examples

### `handoff.qtm`

```qtm
param "lens" {
  description = "Artifact expectation preset to load"
  options     = [ "changelog", "diagnosis" ]
  required    = false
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
  halt   = "the document is handed back"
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

  params = [ param.lens ]
  blocks = [ block.handoff_frame ]

  flow = [
    step.draft,
    condition.preset,
    step.references,
    step.checklist,
    step.finalize,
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

<workflow>
  <step name="draft" order="1" inline="true">
    Draft the complete document in memory.
    Apply the forbidden acts as constraints and the frame as guidance.
  </step>
  <preset>
    Expectations for changelog artifacts.
  </preset>
  <step name="references" order="2"/>
  <step name="checklist" order="3"/>
  <step name="finalize" order="4" halt="the document is handed back"/>
</workflow>
```

Compiled JIT prompt for `step.references`:

```markdown
Attach exact file paths, symbols, and artifact links referenced in the draft.
```

### Loop Writer With Shared Blocks, Shared Steps, and Spawned Lint

```qtm
import "../_os" as os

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
  limit    = 40
  overflow = "halt and report the step that did not fit"
  flow     = [ step.write_step ]
}

cycle "refine_steps" {
  each     = "every step touched by the corrections"
  carry    = state.corrections
  limit    = 40
  overflow = "halt and report the step that did not fit"
  flow     = [ step.write_step ]
}

workflow "lint" {
  kind        = "agent"
  description = "Checks a written loop against Quantm rules."
  objective   = "Report structural and charter violations without editing the loop."
  forbidden   = [ "Never edit the source files directly." ]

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

  blocks = [
    block.tone,
    block.engine,
    block.pages,
    os.block.interpreter,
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

  blocks = [
    block.tone,
    block.engine,
    block.pages,
    os.block.interpreter,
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
