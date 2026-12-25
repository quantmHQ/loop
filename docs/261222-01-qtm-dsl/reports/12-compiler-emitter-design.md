---
title: 'qtm DSL — compiler and emitter design'
description: 'Compile-time lowering and artifact emission specification for .qtm workflows: param binding, condition.match pruning, checklist and block expansion, step-scoped command delivery, post-pruning order generation, renderer-owned markers, and delivery outputs'
---

# qtm Control Language — compiler and emitter design

Status: Frozen v1 specification for compiling a validated `.qtm` `SemanticModel` (`11-semantic-layer-design.md`) and frozen CST (`10-cst-design.md`) into delivery-isolated flight prompts and sidecar metadata.

## Entry Points and Delivery Artifacts

| Entry Point                                                              | Inputs                                                                                            | Output                                           | Enters Flight Context?                                                                                 |
| :----------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------ | :----------------------------------------------- | :----------------------------------------------------------------------------------------------------- |
| `compile_module_metadata(model, module_id)`                              | Validated `SemanticModel`, target `ModuleId` (default: `model.root_module`)                       | `CompiledModuleMetadata` (`workflows`, `probes`) | No                                                                                                     |
| `compile_workflow(model, workflow_id, caller_params, options, renderer)` | Validated `SemanticModel`, target `workflow`, `caller_params`, `CompileOptions`, `MarkerRenderer` | `Result<CompiledWorkflow, Diagnostic[]>`         | `charter`: whole flight. `jit_steps`: loaded at that step. `metadata`, `probes`, `diagnostics`: never. |

`compile_workflow` is a **pure, deterministic function** of `(model, workflow_id, caller_params, options, renderer)` (given deterministic `command_dir_for_module` and `MarkerRenderer`), making compiled artifacts directly cacheable.

`compile_workflow` compiles only the target workflow's own flight boundary. When an agent triggers a `spawn` delegation at runtime, the harness invokes `compile_workflow(model, spawn.target_workflow.symbol, resolved_params, options, renderer)` to compile the delegated workflow run.

```text
CompileOptions {
  command_dir_for_module: (ModuleId) -> string  // Base directory for command scripts; defaults to module root directory
}

CompiledModuleMetadata {
  workflows: WorkflowLaunchMetadata[]           // All workflows in module_id, source order
  probes:    CompiledProbe[]                    // All probes in module_id, source order
}

CompiledWorkflow {
  charter:     string                           // Charter prompt (Markdown + control XML + renderer markers)
  jit_steps:   OrderedMap<string, string>       // step_key → standalone JIT prompt
  metadata:    WorkflowLaunchMetadata
  probes:      CompiledProbe[]                  // Probes in symbols[workflow_id].module targeting workflow_id
  diagnostics: CompileDiagnostic[]              // Compile-time warnings emitted during lowering/emission
}

CompileDiagnostic {
  severity: Error | Warning
  code:     string
  file:     FileId
  span:     Span
  message:  string
}

WorkflowLaunchMetadata {
  name:        string
  kind:        "inline" | "agent"
  description: string                           // Metadata-only; never enters the charter prompt
  params:      ParamMetadata[]                  // Only Param symbols from workflow.requires, declared order
}

ParamMetadata {
  name:        string
  description: Option<string>
  required:    bool                             // True iff param has no `default` (even when `options` is set)
  options:     Option<string[]>
  default:     Option<string>
}

CompiledProbe {
  name:     string                              // Probe symbol name
  workflow: string                              // Target local workflow symbol name
  request:  string                              // Decoded probe.request
}
```

````

## Preconditions

`compile_workflow` requires:

1. `model.diagnostics` contains zero `Error`-severity diagnostics across the loaded model graph (warnings are permitted). Gating on the whole model is deliberate for v1 so compilation never runs against a partially broken workspace.
2. `symbols[workflow_id].kind == Workflow`.
3. `validate_launch(model, workflow_id, caller_params)` returns zero errors.

If any precondition fails or lowering emits a compile error, `compile_workflow` returns the full diagnostic list without emitting partial flight artifacts.

## Lowering Rules

Lowering resolves all compile-time constructs into a renderer-independent `LoweredWorkflow`.

### Parameter Environment

For each `Param` symbol `p` in `workflow_info[workflow_id].requires`:

- `env[p] = caller_params[p.name]` when supplied by the caller;
- otherwise `env[p] = param_info[p].default`.

### `condition.match` Pruning

For any `Matching` condition `C` with `match_param = p`:

- Evaluate `C`'s `when "<arm_value>"` sub-blocks in declared source order against `env[p]`; the first matching arm wins.
- If no `when` arm matches, `default` wins when present; otherwise `C` evaluates to empty.
- Unmatched branches produce nothing: no charter elements, no JIT prompts, and no command entries.
- Nested `Matching` conditions inside a winning arm evaluate recursively against `env`.

### Block and Checklist Expansion

#### Single `block`

- **`prompt` payload:** Decoded `StringLit` text.
- **`checklist` payload:** Flatten recursively starting at depth `d = 0`:
  - Leaf `StringLit` → `"{indent}- [ ] {decoded}"`, where `indent = "  " * d` (two spaces per depth).
  - Parent `KeyedGroup` (`key: children`) → emit `"{indent}- [ ] {key.decoded}"`, then flatten `children` at depth `d + 1`. If all children prune to empty, emit only the parent line.
  - `Checklist`-producing `condition.match` → evaluate against `env` and flatten the winning branch's checklist list in place at the current depth `d`.
  - Join emitted lines with `\n`.
  - If the entire checklist evaluates to zero lines after pruning, emit warning `COMPILE_EMPTY_BLOCK` and **omit the block** (never emit an empty `<delim>\n\n</delim>` wrapper).
- **Delimiter wrapping:** Let `delim = block_info[B].delimiter` (defaults to `B`'s symbol name):
  - `delim == ""` → raw rendered content.
  - Otherwise → `<{delim}>\n{content}\n</{delim}>`.

#### `blocks` Lists (`workflow.blocks` and `step.blocks`)

Evaluate items in declared order, splicing winning branches of `Blocks`-producing `condition.match` references in place, omitting any block pruned to empty, and joining non-empty rendered blocks with `\n\n`.

For the charter's `blocks` section, ordering is:

1. Root `workflow.blocks` evaluated in declared list order.
2. Hoisted `blocks` from inline-called `NestedWorkflow`s appended in depth-first flow encounter order.
3. Deduplicated by `Block` `SymbolId`, retaining the first occurrence.

### Step Keys and Step-Scoped Commands

- **Step key assignment:**
  - Root-module steps use bare `step.name`.
  - Imported steps use the `mod` alias chain leading to them (`"{alias}.{step.name}"`, or `"{alias1}.{alias2}.{step.name}"` when reached transitively through an inline foreign workflow).
  - A `Step` `SymbolId` reached multiple times in one flight reuses its first-assigned `step_key` and deduplicates its `jit_steps` entry.
  - Two distinct reachable `Step` `SymbolId`s producing the same `step_key` emit error `COMPILE_STEP_KEY_COLLISION`.
- **Step commands:** Every `Command` symbol `C` in `step_info[S].requires` lowers (in `requires` order) to a `LoweredCommandEntry` carrying `alias`, `command`, optional `filename`, optional `resolved_path`, and optional `args`.
  - **Path containment:** When `filename` is present, it must be a relative path containing no `..` traversal segments, and its normalized path under `options.command_dir_for_module(C.module)` must remain strictly contained within that command directory; violations emit error `COMPILE_INVALID_COMMAND_PATH`.
  - For `inline == false` steps, commands attach exclusively to `LoweredJitStep` (absent from the charter, delivered when that step loads).
  - For `inline == true` steps, commands attach directly to the inline `LoweredFlowNode.Step` in the charter.

### Flow Lowering and Post-Pruning `order`

Every control container (`workflow.flow`, `cycle.flow`, `Guarding` body, `Selecting` `when`/`default` bodies, and inline `NestedWorkflow.flow`) lowers its items in source order:

- **`Matching` condition (`Flow`):** Evaluate against `env` and splice its winning branch's lowered items directly into the container (emitting no `<condition>` wrapper).
- **`Step`:** Render `body` from `step.prompt` or `step.blocks` (zero rendered blocks after pruning → error `COMPILE_EMPTY_STEP_BODY`) and attach lowered `commands`:
  - `inline == true` → `LoweredFlowNode.Step { inline: true, body: Some(body), commands, halt }`.
  - `inline == false` → `LoweredFlowNode.Step { inline: false, body: None, commands: [], halt }` plus `LoweredJitStep { key, body, commands }` in `jit_steps`.
- **`Guarding` condition:** Lower inner flow; if empty after pruning, emit warning `COMPILE_EMPTY_BRANCH_FLOW` and omit the condition node.
- **`Selecting` condition:** Lower each `when` and `default` flow; any branch empty after pruning emits warning `COMPILE_EMPTY_BRANCH_FLOW` and remains as an empty branch element so prompt-time selection structure is preserved.
- **`Cycle`:** Preserve charter attributes verbatim; resolve `carry` to `Literal(string)` or `StateRef { symbol, name }`; lower `cycle.flow` (if empty after pruning, emit warning `COMPILE_EMPTY_BRANCH_FLOW` and omit the cycle node).
- **`Spawn`:** Resolve `target_workflow` to `WorkflowRef` and each `spawn.params` entry to `Literal(string)`, `ParamRef { symbol, name, resolved_value }`, or `StateRef { symbol, name }`, producing `LoweredFlowNode.Spawn(LoweredSpawn)`.
- **Inline `Workflow` (`W2` in a `flow` list):** Trigger location governs execution isolation—`workflow.kind` (`"inline"` | `"agent"`) applies to direct harness/MCP launches, whereas any `workflow.*` referenced directly in a `flow` list lowers inline as `LoweredFlowNode.NestedWorkflow { name: W2.name, flow: lower_flow(W2.flow) }` (and `spawn.*` always delegates to a fresh agent context):
  - Hoist `W2.blocks` into the enclosing charter's `blocks` list (deduplicated by `Block` `SymbolId`), keeping `<workflow>` control-nodes-only.
  - Collect all JIT steps reached inside `W2` into the enclosing `jit_steps`.
  - If `W2` declares `persona`, `forbidden`, or `objective`, emit warning `COMPILE_NESTED_WORKFLOW_FRAME_IGNORED`.
  - If `W2.flow` prunes to zero items, emit warning `COMPILE_EMPTY_BRANCH_FLOW` and omit the `NestedWorkflow` node.

After splicing and omitting empty nodes, number each container's remaining direct flow items sequentially `order = 1, 2, ...` with no gaps. An empty root `workflow.flow` after pruning emits error `COMPILE_EMPTY_WORKFLOW_FLOW`.

## Lowered Data Model

```text
PureLiteralValue =
  | String(string)
  | Number(string)                              // Authoritative raw lexeme from CST source[span]
  | Bool(bool)
  | List(PureLiteralValue[])
  | Map(OrderedMap<string, PureLiteralValue>)

WorkflowRef {
  symbol:      SymbolId
  module_id:   ModuleId
  name:        string
  launch_kind: "inline" | "agent"
}

LoweredWorkflow {
  workflow_id:   SymbolId
  name:          string
  metadata:      WorkflowLaunchMetadata
  persona:       Option<string>
  forbidden:     string[]
  objective:     Option<string>
  state_anchors: LoweredStateAnchor[]           // Ordered per workflow.requires
  blocks:        string[]                       // Formatted per delimiter, deduplicated across hoisted workflows
  flow:          LoweredFlowNode[]              // Ordered 1..N
  jit_steps:     OrderedMap<string, LoweredJitStep>
  probes:        CompiledProbe[]                // Probes in symbols[workflow_id].module targeting workflow_id
  diagnostics:   CompileDiagnostic[]
}

LoweredJitStep {
  key:      string
  body:     string
  commands: LoweredCommandEntry[]
}

LoweredCommandEntry {
  alias:         string
  command:       string
  filename:      Option<string>
  resolved_path: Option<string>
  args:          Option<string[]>
}

LoweredStateAnchor {
  symbol:      SymbolId
  name:        string
  state_type:  StateType
  description: Option<string>
  default:     Option<PureLiteralValue>
}

LoweredSpawn {
  order:           u32
  name:            string
  target_workflow: WorkflowRef
  agent:           Option<string>
  model:           Option<string>
  params:          OrderedMap<string, LoweredSpawnArg>
}

LoweredFlowNode =
  | Step           { order: u32, key: string, inline: bool, body: Option<string>,
                     commands: LoweredCommandEntry[], halt: Option<string> }
  | GuardCond      { order: u32, name: string, guard: string, flow: LoweredFlowNode[] }
  | SelectCond     { order: u32, name: string, whens: LoweredWhen[], default_flow: LoweredFlowNode[] }
  | Cycle          { order: u32, name: string, each: Option<string>, until: Option<string>,
                     carry: Option<LoweredCarry>, resume: Option<string>, limit: Option<u64>,
                     overflow: Option<string>, flow: LoweredFlowNode[] }
  | Spawn          (LoweredSpawn)
  | NestedWorkflow { order: u32, name: string, flow: LoweredFlowNode[] }

LoweredWhen     { name: string, guard: string, flow: LoweredFlowNode[] }
LoweredCarry    = Literal(string) | StateRef { symbol: SymbolId, name: string }
LoweredSpawnArg = Literal(string) | ParamRef { symbol: SymbolId, name: string, resolved_value: string }
                | StateRef { symbol: SymbolId, name: string }
```

## Renderer-Owned Marker Interface

Agent-facing runtime markers—telling the running agent what state anchors, state references, sub-agent delegations, and step commands are available—are delegated to `MarkerRenderer`:

```text
interface MarkerRenderer {
  render_state_anchors(anchors: LoweredStateAnchor[]) -> string
  render_state_ref(symbol: SymbolId, name: string) -> string
  render_spawn(spawn: LoweredSpawn, indent_level: u32) -> string
  render_step_commands(commands: LoweredCommandEntry[]) -> string
}
```

`render_state_anchors` is called only when `state_anchors` is non-empty; `render_step_commands` is called only when a step's `commands` list is non-empty. `render_spawn` receives the complete `LoweredSpawn` (including resolved `ParamRef` values and `StateRef` anchors) so each harness formats delegation markers per its MCP or tool convention.

## Emission Rules

### Charter Prompt

Emit present, non-empty sections in fixed order separated by `\n\n` (omitted or empty sections—including `forbidden = []`, empty `state_anchors`, and empty `blocks`—are skipped with no blank-line gaps):

1. **`persona`** — verbatim.
2. **`forbidden`** — when non-empty:
   ```markdown
   <forbidden>
   - {item_1}
   - {item_2}
   </forbidden>
   ```
3. **`objective`** — verbatim (`workflow.description` is metadata-only and never enters the charter).
4. **`state` anchors** — `renderer.render_state_anchors(state_anchors)` when non-empty.
5. **`blocks`** — each entry in `LoweredWorkflow.blocks`, separated by `\n\n`.
6. **Root `<workflow>`** — wrapped in bare `<workflow>...</workflow>` (no `name` or `order` attributes on the root tag), containing `LoweredWorkflow.flow` indented two spaces per nesting level.

### Control Tree XML Formatting

- **Attribute escaping:** Escape `&` → `&amp;`, `"` → `&quot;`, `<` → `&lt;`, `>` → `&gt;`, `\n` → `&#10;` in all XML attribute values.
- **Body preservation:** Inline step bodies, block prose, and checklists emit verbatim without HTML escaping.
- **JIT step (`inline == false`):**
  ```xml
  <step name="references" order="1"/>
  <step name="finalize" order="2" halt="the document is handed back"/>
  ```
- **Inline step (`inline == true`):** Combine `body` and (when `commands` is non-empty) `\n\n` + `renderer.render_step_commands(commands)`. Indent every non-empty line two spaces deeper than the `<step>` tag (empty lines emit with zero whitespace):
  ```xml
  <step name="draft" order="1" inline="true">
    Draft the complete document in memory.
    Apply the forbidden acts as constraints and the frame as guidance.
  </step>
  ```
  Include `halt="..."` on the opening `<step>` tag when present.
- **Guarding condition:**
  ```xml
  <condition name="removes_step" order="1" guard="a correction removes a step">
    <step name="remove" order="1" inline="true">
      Delete the removed step and update flow.
    </step>
  </condition>
  ```
- **Selecting condition:**
  ```xml
  <condition name="route" order="1">
    <when name="fast" guard="changes touch docs only">
      <step name="quick_check" order="1"/>
    </when>
    <default>
      <step name="full_check" order="1"/>
    </default>
  </condition>
  ```
  If a `when` or `default` branch pruned to empty, emit it self-closing (`<when name="..." guard="..."/>`, `<default/>`).
- **Cycle:** Emit attributes in fixed order (`name`, `order`, `each`, `until`, `carry`, `resume`, `limit`, `overflow`), omitting absent fields. For `LoweredCarry.StateRef`, attribute value is `renderer.render_state_ref(symbol, name)`:
  ```xml
  <cycle name="write_steps" order="1" each="every step in the approved picture" carry="...">
    <step name="write_step" order="1"/>
  </cycle>
  ```
- **Nested inline workflow:** Wrapped in `<workflow name="{name}" order="{order}">...</workflow>` (carrying both `name` and container-local `order`, unlike the bare root `<workflow>`):
  ```xml
  <workflow name="sub_check" order="1">
    <step name="inspect" order="1"/>
  </workflow>
  ```
- **Spawn:** `renderer.render_spawn(spawn_node, indent_level)`.

### JIT Step Prompts

For each `(step_key, jit_step)` in `LoweredWorkflow.jit_steps`, emit a standalone prompt without a `<step>` wrapper:

- `jit_step.commands` empty → `jit_step.body`.
- `jit_step.commands` non-empty → `jit_step.body + "\n\n" + renderer.render_step_commands(jit_step.commands)`.

### Sidecar Outputs

- **`WorkflowLaunchMetadata`** and **`CompiledProbe[]`** serialize as structured non-flight data (JSON or TOML per CLI/harness convention).
- `state.*` and `command.*` entries in `workflow.requires` never appear in `WorkflowLaunchMetadata.params`.
- Probes never appear in charter or JIT prompts.

## Compile-Time Diagnostics

| Code                                    | Severity | Condition                                                                                                                   |
| :-------------------------------------- | :------- | :-------------------------------------------------------------------------------------------------------------------------- |
| `COMPILE_EMPTY_STEP_BODY`               | error    | A reachable `step.blocks` evaluates to zero rendered blocks after `condition.match` pruning                                 |
| `COMPILE_EMPTY_WORKFLOW_FLOW`           | error    | The root `workflow.flow` evaluates to zero control items after `condition.match` pruning                                    |
| `COMPILE_STEP_KEY_COLLISION`            | error    | Two distinct reachable `Step` symbols resolve to the same `step_key` within one compilation                                 |
| `COMPILE_INVALID_COMMAND_PATH`          | error    | `command.filename` is absolute, contains `..`, or resolves outside `command_dir_for_module`                                 |
| `COMPILE_EMPTY_BLOCK`                   | warning  | A `block.checklist` evaluates to zero lines after `condition.match` pruning (block omitted)                                 |
| `COMPILE_EMPTY_BRANCH_FLOW`             | warning  | A `cycle`, `Guarding`, `Selecting` branch, or `NestedWorkflow` evaluates to zero flow items after `condition.match` pruning |
| `COMPILE_NESTED_WORKFLOW_FRAME_IGNORED` | warning  | An inline-called `workflow.*` declares `persona`, `forbidden`, or `objective`                                               |

## Compiler Design Choices (Beyond Docs 07 & 08)

1. **Step-scoped command markers:** Commands required by a step are delivered directly with that step's prompt via `MarkerRenderer.render_step_commands` rather than behind a separate runtime lookup tool, eliminating tool-call overhead while keeping JIT step commands out of the charter.
2. **Unified `MarkerRenderer` seam:** Delegates all agent-facing runtime markers (`state` anchors, `state` refs, `spawn` delegations, and step `command` blocks) to the harness renderer.
3. **Inline nested `workflow` block hoisting:** Hoists `blocks` of inline-called workflows (deduplicated by `Block` `SymbolId`, after root `workflow.blocks` in depth-first encounter order) into the enclosing charter's `blocks` section so `<workflow>` holds control nodes only, while warning on ignored nested charter-frame fields.
4. **Alias-chain step keys:** Local steps keep bare `name`; imported steps qualify by `mod` alias chain (`"{alias}.{name}"`, extended transitively), with `COMPILE_STEP_KEY_COLLISION` preventing silent JIT prompt overwrites.
5. **Post-pruning empty guards & path containment:** Errors on empty `step.blocks`, empty root `workflow.flow`, or escaping `command.filename` paths; warns on empty checklists and empty nested control containers/branches.
6. **Whole-model zero-error gate:** Compilation requires zero `Error` diagnostics across the loaded `SemanticModel` rather than compiling partially valid workspaces.
````
