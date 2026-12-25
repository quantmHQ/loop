# Commands, probes, and checklists in `.qtm`

Proposed: extend the ideal `.qtm` design to declare commands, probes, and checklists in source. Each surface belongs to one delivery class.

| Surface     | Delivery                                                                     | Emitted artifact                        |
| ----------- | ---------------------------------------------------------------------------- | --------------------------------------- |
| `command`   | Runtime-resolved data; absent from charter, JIT prompts, and launch metadata | Command entries keyed by step and alias |
| `probe`     | Evaluation data; absent from flight context                                  | Probe request with target workflow      |
| `checklist` | Prompt content, delivered like block prose                                   | Rendered markdown checklist             |

`command` and `probe` join the reserved kinds. `checklist` is a `block` payload, not a kind.

## Commands

Commands bind to steps through a string key. Nothing checks that key against the steps declared in the workflow, so a step rename or a misspelled key leaves a command attached to the wrong step or to nothing.

Proposed shape: a module-scoped `command` kind.

```qtm
command "pass" {
  command = "pnpm exec nx test loop"
}

command "lint" {
  command  = "python3"
  filename = "mechanical.py"
  args     = ["--wiki", "{okf}", "--changed"]
}

step "one-test" {
  requires = [ command.pass ]
}

step "net-state" {
  requires = [ command.lint ]
}

workflow "code" {
  requires = [ command.pass ]
}

workflow "lint" {
  requires = [ command.lint ]
}
```

`command` is required; `filename` and `args` are optional. With neither present, the command value is the complete shell line; with them, `command` leads, `filename` names a file in the module's command directory, and `args` are hints. Usage stays in the step's prompt text.

The example compiles to:

```toml
[one-test]
pass = "pnpm exec nx test loop"

[net-state.lint]
command = "python3"
filename = "mechanical.py"
args = ["--wiki", "{okf}", "--changed"]
```

Choice: the command symbol name is the worker-facing alias. Commands are module-unique like every other symbol, so one command can serve several steps, and two different commands for the same alias need distinct symbol names. Per-step alias maps add a second naming layer without preventing a new failure.

Step `requires = [ command.* ]` binds the declared command to that step. Workflow `requires` applies boundary closure: every command required by a reachable step appears in every reaching workflow's `requires`. Boundary: command references are module-local, because a `filename` belongs to its declaring module and a cross-module reference would split command definition from path ownership.

| Failure Mode                                | Construct                               |
| ------------------------------------------- | --------------------------------------- |
| Step rename orphans a command binding       | Symbol references from `step.requires`  |
| Step command omitted from workflow boundary | Boundary closure on workflow `requires` |
| Command lines leak into prompts             | Command data is not a prompt artifact   |

Static checks: `command` is non-empty, optional `filename` is non-empty, `args` are strings, and every `command.*` reference resolves to a declared local command.

## Probes

A saved probe request has no declared target; folder placement infers the workflow it exercises. A move or a workflow rename disconnects the probe without a compile-time error, and a module with multiple workflows cannot say which one a probe exercises. A probe carries the request alone.

Proposed shape: a reserved `probe` kind with an explicit local workflow target.

```qtm
probe "hello-world" {
  workflow = workflow.code
  request  = "write a hello world program"
}
```

`workflow` is a required local `workflow.*` reference; `request` is a required non-empty string; the probe symbol name is its lookup name. Choice: the field is `request`, not `prompt`. A probe is a user-voiced input the workflow runs against; naming it `prompt` mixes saved evaluation data with an instruction to a flight. Choice: the target is a declared reference rather than folder placement, so workflow renames and multi-workflow modules stay checkable.

Boundary: probes are request-only. No fixture, rubric, oracle, threshold, or scoring instruction enters the declaration. Boundary: no prompt-producing construct accepts a `probe.*` reference, so invisibility is structural rather than a prompt rule. Probes emit data carrying the target workflow and request beside the prompt artifacts. Probe references are module-local for the same path-ownership reason as commands.

| Failure Mode                                      | Construct                                               |
| ------------------------------------------------- | ------------------------------------------------------- |
| Folder move disconnects a probe from its workflow | Required `workflow` reference                           |
| Workflow rename leaves a probe targeting nothing  | Compile-time target resolution                          |
| Saved requests leak into flight context           | Separate probe output; no prompt reference to `probe.*` |
| Evaluation data becomes flight instructions       | `request` field and request-only model                  |

Static checks: every probe `workflow` reference resolves to a declared local workflow, and every `request` is non-empty.

## Checklist

Verification steps require nested markdown `- [ ]` checklists, sometimes with a branch on a launch parameter inside a parent check. Checkbox syntax, indentation, order, and line breaks are author-owned, and a conditional check forces the surrounding checklist to be duplicated or template logic mixed into prompt prose.

The fix is compiler-owned rendering of a checklist tree. Choice: `checklist` is a `block` payload, not a new symbol kind. It shares block reuse, placement, inline or JIT delivery, and `delimiter` behavior; a separate kind duplicates those rules without adding a machine consumer. `block.prompt` and `block.checklist` are mutually exclusive non-empty payloads.

```qtm
block "lint_checks" {
  checklist = [
    {
      "The loop": [
        "The pages sit at the confirmed target folder: ...",
        "Every confirmed step name is one page and one matching charter `name`.",
        condition.loop_kind,
      ]
    },
    "The charter carries its confirmed description verbatim.",
  ]
}
```

A checklist is a non-empty list. Each entry is a string leaf check, a single-key map from check text to a non-empty nested checklist list, or a checklist-producing `condition.*` reference. A parent with no children is written as a leaf string; a multi-key map is rejected because sibling parent checks in one map have no defined order relative to their children.

The compiler emits `- [ ] <text>` for a leaf check, indents nested checks two spaces per depth, and owns ordering and line breaks. `delimiter` follows the existing block rule: omitted wraps with the block name, an explicit value names the tag, and `""` emits raw text when wanted. For `kind = "refine"`, the block above compiles to:

```markdown
<lint_checks>

- [ ] The loop
  - [ ] The pages sit at the confirmed target folder: ...
  - [ ] Every confirmed step name is one page and one matching charter `name`.
  - [ ] The refinement landed: every correction visible, nothing else moved.
  - [ ] A removed step is gone: no page, no node.
- [ ] The charter carries its confirmed description verbatim.
      </lint_checks>
```

Compile-time `condition.match` gains a third branch kind alongside `blocks` and `flow`:

```qtm
condition "loop_kind" {
  match = param.kind

  when "refine" {
    checklist = [
      "The refinement landed: every correction visible, nothing else moved.",
      "A removed step is gone: no page, no node.",
    ]
  }

  default {
    checklist = [
      "No page is outside the picture.",
    ]
  }
}
```

All branches of one condition produce the same kind: `blocks`, `flow`, or `checklist`. First-match resolution and `default` coverage are unchanged. A checklist-producing condition may appear wherever a checklist list accepts entries, including nested lists. This carries the `kind` branch inside the lint checklist without duplicating its shared checks.

| Failure Mode                                   | Construct                              |
| ---------------------------------------------- | -------------------------------------- |
| Checkbox syntax or indentation drifts          | Compiler-owned renderer                |
| Shared checks drift across steps               | Named `block` referenced from `blocks` |
| Conditional checks duplicate a whole checklist | Checklist-producing `condition.match`  |
| Wrapper tag diverges from content              | Existing `block.delimiter` rule        |
| Author overfits tree shape to object notation  | String-or-one-key-map union            |

Static checks: every `block` has non-empty `prompt` or `checklist`, never both; checklist lists, map text, and nested lists are non-empty; every checklist entry is a string, one-key map to a checklist list, or checklist-producing condition; condition branches share one kind; checklist-producing conditions occur only in checklist lists.
