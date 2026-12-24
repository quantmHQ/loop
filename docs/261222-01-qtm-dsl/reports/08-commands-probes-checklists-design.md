# Commands, probes, and checklists in `.qtm`

Proposed: extend the ideal `.qtm` design ([01-design.md](../01-design.md) and [07-ideal-design.md](07-ideal-design.md)) to declare commands, probes, and checklists in source. The extension keeps each surface in its own delivery class; that class determines what the compiler may emit and what stays runtime-owned.

| Surface | Delivery | Emitted artifact |
| --- | --- | --- |
| `command` | Runtime-resolved data; absent from charter, JIT prompts, and launch metadata | cmds step entries keyed by step and alias |
| `probe` | Evaluation data; absent from flight context | Probe request with target workflow |
| `checklist` | Prompt content, delivered like block prose | Rendered markdown checklist |

`command` and `probe` join the reserved kinds. `checklist` is a `block` payload, not a kind.

## Commands

Commands ship beside the charter in `cmds.{toml|yaml}`, and a step's table binds to the step by a string key. Nothing checks that key against the steps declared in the workflow. The `okf/lint` binding was first written for `[mechanical]`, a name that matched no charter step, and was rebound by hand to `[net-state]` ([05-cmds-tables-changelog.md](../../261215-02-cmds-tools-dir/05-cmds-tables-changelog.md#deltas-from-the-design-recorded)). The steps themselves live in `.qtm`, so one workflow holds its command bindings in two unchecked places.

Resolution belongs to the engine, not the compiler. `cmds()` walks `project ?? machine ?? bundled ?? []`, takes the first declaring root without merging, resolves `_cmds/<filename>` against that root and `{okf}`/`{adrs}` from config paths, leaves other braced words and `args` as hints for the flying agent, warns without dropping entries, and returns `no_commands` only for an empty table ([02-cmds-config-design.md](../../261214-01-lean-code-shortcoming/02-cmds-config-design.md#the-lookup), [03-cmds-tables-design.md](../../261215-02-cmds-tools-dir/03-cmds-tables-design.md#the-design), [05-cmds-tables-changelog.md](../../261215-02-cmds-tools-dir/05-cmds-tables-changelog.md#the-table-shape), [leap.ts](../../../apps/loop/src/tools/loop/leap.ts)). Because `_cmds/` paths depend on the installed root, baked absolute paths would go stale when a tree moves ([03-cmds-tables-design.md](../../261215-02-cmds-tools-dir/03-cmds-tables-design.md#the-design)). Root-level cmds files remain the adopter override layer ([02-cmds-config-design.md](../../261214-01-lean-code-shortcoming/02-cmds-config-design.md#the-split)).

Proposed shape: a module-scoped `command` kind carrying the fields cmds already consumes.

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

`command` is required; `filename` and `args` are optional. With neither present, the command value is the complete shell line and emits in the string shape cmds supports; with them, it emits the table shape, where `command` leads, `filename` names a file in the module's `_cmds/` directory, and `args` are hints. Usage stays in the step's prompt text, as in the shipped `one-test` contract ([02-cmds-config-design.md](../../261214-01-lean-code-shortcoming/02-cmds-config-design.md#usage-is-the-step-s-text)).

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

Step `requires = [ command.* ]` binds the declared command to that step's cmds table. Workflow `requires` applies the existing boundary closure rule: every command required by a reachable step appears in every reaching workflow's `requires`. Boundary: command references are module-local, because a `filename` belongs to its declaring module's `_cmds/` directory and a cross-module reference would split command definition from path ownership.

| Failure Mode | Construct |
| --- | --- |
| Step rename orphans a cmds table key | Symbol references from `step.requires` |
| Step command omitted from workflow boundary | Boundary closure on workflow `requires` |
| Installed or moved tree breaks baked paths | Read-time `_cmds/` resolution unchanged |
| Adopting repository needs different commands | Root-level cmds override unchanged |
| Command lines leak into prompts | cmds data is not a prompt artifact |

Static checks: `command` is non-empty, optional `filename` is non-empty, `args` are strings, and every `command.*` reference resolves to a declared local command.

## Probes

Probes ship beside the charter in `probes.{toml|yaml}` as a flat `probe-name: request` map with no target declaration. The target workflow is inferred from folder placement, so a move or a workflow rename disconnects a probe without a compile-time error, and a module with multiple workflows has no way to say which one a probe exercises. The landed model carries the request alone; declarative oracles, fixtures, and rubrics from earlier design runs did not land ([05-probes-changelog.md](../../261214-02-loop-eval/05-probes-changelog.md#summary)).

Probes stay out of flight context by extension: `scan()` indexes only `.qtm`, `.md`, and `.njk` ([entries.ts](../../../apps/loop/src/tools/loop/entries.ts)), and `leap({ probes: { name, routine? } })` resolves requests for evaluation, with no `step` selector, first root map winning and no merge ([schemas.ts](../../../apps/loop/src/tools/loop/schemas.ts), [05-probes-changelog.md](../../261214-02-loop-eval/05-probes-changelog.md#the-resolver)). The extension must preserve that invisibility and the resolver contract.

Proposed shape: a reserved `probe` kind with an explicit local workflow target.

```qtm
probe "hello-world" {
  workflow = workflow.code
  request  = "write a hello world program"
}
```

`workflow` is a required local `workflow.*` reference; `request` is a required non-empty string; the probe symbol name is its lookup name. Choice: the field is `request`, not `prompt`. A probe is a user-voiced input the workflow runs against; naming it `prompt` mixes saved evaluation data with an instruction to a flight. Choice: the target is a declared reference rather than folder placement, so workflow renames and multi-workflow modules stay checkable.

Boundary: probes are request-only. No fixture, rubric, oracle, threshold, or scoring instruction enters the declaration. Boundary: no prompt-producing construct accepts a `probe.*` reference, so invisibility is structural rather than a prompt rule. The compiler emits probe data carrying the target workflow and request beside the prompt artifacts; routing that data through `leap({ probes })` and selecting among workflows in a multi-workflow module is runtime work exposed by the declaration, not a language-shape question. Probe references are module-local for the same path-ownership reason as commands.

| Failure Mode | Construct |
| --- | --- |
| Folder move disconnects a probe from its workflow | Required `workflow` reference |
| Workflow rename leaves a probe targeting nothing | Compile-time target resolution |
| Saved requests leak into flight context | Separate probe output; no prompt reference to `probe.*` |
| Evaluation data becomes flight instructions | `request` field and request-only model |

Static checks: every probe `workflow` reference resolves to a declared local workflow, and every `request` is non-empty.

## Checklist

Authoring lint requires nested markdown `- [ ]` checklists in step prompts. [lint.njk](../../../.agents/quantm/workflows/core/workflow/steps/lint.njk) hand-authors the nesting and branches on `{% if kind == 'refine' %}` inside the parent item "The loop"; other verification steps wrap their lists in `<checklist>` ([evaluate.md](../../../.agents/quantm/workflows/core/eval/steps/evaluate.md)) or leave them bare ([evolution.njk](../../../.agents/quantm/workflows/okf/lint/steps/evolution.njk)). Checkbox syntax, indentation, order, and line breaks are author-owned, and a conditional check forces the surrounding checklist to be duplicated or the branch to be written in Nunjucks.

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

| Failure Mode | Construct |
| --- | --- |
| Checkbox syntax or indentation drifts | Compiler-owned renderer |
| Shared checks drift across steps | Named `block` referenced from `blocks` |
| Conditional checks duplicate a whole checklist | Checklist-producing `condition.match` |
| Wrapper tag diverges from content | Existing `block.delimiter` rule |
| Author overfits tree shape to object notation | String-or-one-key-map union |

Static checks: every `block` has non-empty `prompt` or `checklist`, never both; checklist lists, map text, and nested lists are non-empty; every checklist entry is a string, one-key map to a checklist list, or checklist-producing condition; condition branches share one kind; checklist-producing conditions occur only in checklist lists.
