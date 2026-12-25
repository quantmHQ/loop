---
title: 'qtm DSL — semantic layer design'
description: 'Overlay-only semantic analysis model for .qtm modules: canonical module identity, NodeRef side tables, DependencyGraph vs ControlGraph, StateType and PureLiteral rules, closure invariants, and LSP/GUI/compiler query surfaces'
---

# qtm Control Language — semantic layer design

Status: Frozen v1 specification for `.qtm` semantic analysis, attaching resolved symbols, roles, types, graphs, and diagnostics onto the frozen CST (`10-cst-design.md`) via `NodeRef` side tables without mutating or reshaping CST nodes.

## Scope and Design Principles

### Goals

- Establish unambiguous module identity across single-file and multi-file directory modules, and resolve explicit acyclic `mod` graphs.
- Validate all 11 construct schemas (`mod`, `param`, `state`, `block`, `step`, `condition`, `cycle`, `spawn`, `workflow`, `command`, `probe`), `StateType` expressions, `PureLiteral` values, checklist trees, and flow attachments.
- Separate **dependency and closure analysis** (`DependencyGraph`) from **GUI control-flow visualization** (`ControlGraph`), including full traversal of `block.checklist` payloads.
- Enforce every static invariant from `07-ideal-design.md` and `08-commands-probes-checklists-design.md`, plus param-dependent launch boundary validation.
- Expose stable side-table queries for **LSP**, **GUI**, and downstream compilation.

### Non-Goals

- Reshaping CST nodes into a second typed AST hierarchy or mutating CST structures.
- Evaluating compile-time `condition.match` branches, expanding blocks/checklists, or emitting prompts and metadata.
- Performing runtime execution or enforcing prompt-time behavior.

### Core Principles

| Principle                                        | Consequence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| :----------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Overlay, never reshape**                       | All semantic facts live in side tables keyed by `NodeRef = (FileId, LocalNodeId)`, `SymbolId`, or `ModuleId`. The CST remains untouched across broken edits.                                                                                                                                                                                                                                                                                                                                       |
| **Separate graphs for separate jobs**            | `DependencyGraph` models all composition, delegation, and evaluation edges (including `block.checklist` → `condition`) for acyclicity, cycle nesting, and `requires` closure. `ControlGraph` models only workflow control-flow nodes and edges for GUI rendering.                                                                                                                                                                                                                                  |
| **Param-independent core + launch check**        | Static module analysis requires no caller `params` (powering LSP and `qtm check`). Launch boundary validation (`validate_launch`) runs separately against a validated `SemanticModel`.                                                                                                                                                                                                                                                                                                             |
| **Cascade suppression**                          | Encountering a CST `ErrorNode`, unknown kind, or unresolved reference suppresses secondary diagnostics on that slot while continuing full analysis of valid siblings.                                                                                                                                                                                                                                                                                                                              |
| **Trigger location governs execution isolation** | `workflow.kind` (`"inline"` \| `"agent"`) applies to direct harness or MCP launches. Inside a `flow` list, any `workflow.*` reference executes inline inside the enclosing charter regardless of its `kind`, while `spawn.*` delegates to a fresh agent context. Cycle-nesting and `requires`-closure traversals therefore cross flow-embedded `workflow.*` edges and **stop before `spawn → workflow`** (closing over `spawn`'s own `requires`/`params`, never `spawn.workflow`'s internal body). |

## Module Identity Model

Per `07-ideal-design.md`, all `*.qtm` files in one directory share a single flat namespace, and a single `.qtm` file and a directory of `*.qtm` files act identically as modules. To prevent duplicate `FileId`s, duplicate symbols, and LSP ambiguity:

1. **Canonical `FileId`:** Allocated 1-to-1 per canonical (symlink-resolved) `.qtm` file path across the workspace.
2. **Direct children only (non-recursive):** A directory module includes **only direct `*.qtm` children** of that directory, sorted deterministically by filename. Nested subdirectories are never merged into a parent directory module; each subdirectory with `*.qtm` files is an independent module.
3. **Canonical `ModuleId`:** Keyed by the **canonical directory path** containing the module's direct `*.qtm` file(s):
   - **Directory target (`src = "../_os"`):** Valid if the directory exists and contains `>= 1` direct `*.qtm` files. Canonical module root is that directory.
   - **File target (`src = "../_os/os.qtm"`):**
     - If the file is the **sole** direct `*.qtm` file in its containing directory, it canonicalizes to that directory's `ModuleId` (so `../_os` and `../_os/os.qtm` resolve to the exact same `ModuleId` and `FileId`, never duplicating symbols).
     - If the file's containing directory contains **more than one** direct `*.qtm` file, targeting the individual file directly is a semantic error (`SEM_MOD_FILE_IN_MULTI_FILE_DIR`: import the directory module instead).
4. **Invariant:** Every `.qtm` file on disk belongs to **at most one `ModuleId`** and has **exactly one `FileId`**. Opening any `.qtm` file in an LSP immediately identifies its unique owning module from its containing directory.

## Semantic Overlay Data Model

### Identifiers, Roles, and Value Domains

```text
ModuleId = u32          // Dense ID per canonical module root
SymbolId = u32          // Dense ID per indexed (ModuleId, SymbolKind, name) declaration

SymbolKind =
  | Mod | Param | State | Block | Step | Condition
  | Cycle | Spawn | Workflow | Command | Probe

SegmentTarget =
  | ModKeyword                    // Leading "mod" in mod.<alias>.<kind>.<symbol>
  | KindKeyword(SymbolKind)       // Kind segment ("block", "step", ...)
  | Symbol(SymbolId)              // Mod alias segment OR final target symbol segment

KeyedGroupRole =
  | ObjectTypeFields              // Inside object({ ... }) under state.type (sep = Eq)
  | StateDefaultMap               // state.default for map(T) or nested Any (sep = Eq)
  | StateDefaultObject            // state.default for object({...}) (sep = Eq)
  | SpawnParams                   // spawn.params (sep = Eq)
  | FlowAttachment                // Reference.attachment on flow entry (sep = Eq)
  | ChecklistParent               // Single-entry parent check in checklist (sep = Colon)

ListRole =
  | ParamOptions                  // param.options
  | WorkflowForbidden             // workflow.forbidden
  | CommandArgs                   // command.args
  | Requires                      // *.requires
  | Blocks                        // workflow.blocks, step.blocks, condition blocks branch
  | Flow                          // workflow.flow, cycle.flow, condition flow branch
  | Checklist                     // block.checklist, condition checklist branch, nested children
  | StateDefaultList              // state.default for list(T), set(T), or nested Any

StateType =
  | String | Number | Bool | Any
  | List(StateType)
  | Map(StateType)
  | Set(StateType)
  | Object(Map<string, StateType>) // Preserves declared field order
```

#### Recursive `PureLiteral` Domain (`state.default`)

```text
PureLiteral =
  | StringLit
  | NumberLit
  | BoolLit
  | List<PureLiteral>                                  // Recursive; assigned ListRole.StateDefaultList
  | KeyedGroup<sep = Eq, unique keys, PureLiteral>     // Recursive; assigned KeyedGroupRole.StateDefaultMap
```

No `Reference`, `IdentNode`, `AppliedIdent`, `ErrorNode`, or `sep_kind == Colon` may appear at any nesting depth within a `PureLiteral`.

### Symbol Records and Construct Summaries

```text
SymbolRecord {
  id:        SymbolId
  module:    ModuleId
  kind:      SymbolKind
  name:      string
  decl_node: NodeRef              // CST Declaration
  name_node: NodeRef              // CST Declaration.name (StringLit)
}

ConditionForm = Guarding | Selecting | Matching
BranchKind    = Flow | Blocks | Checklist

ParamInfo     { is_required: bool, // True iff param has no `default` (including when `options` is set)
                options: Option<string[]>, default: Option<string>, description: Option<string> }
StateInfo     { state_type: Option<StateType>, default_node: Option<NodeRef>, description: Option<string> }
BlockInfo     { delimiter: string, payload_kind: Prompt | Checklist, payload_node: Option<NodeRef> }
StepInfo      { inline: bool, payload_kind: Prompt | Blocks, payload_node: Option<NodeRef>, requires: SymbolId[] }
ConditionInfo { form: Option<ConditionForm>, branch_kind: Option<BranchKind>, match_param: Option<SymbolId>,
                has_default: bool, when_nodes: NodeRef[], default_node: Option<NodeRef>, requires: SymbolId[],
                requires_explicit: bool }
CycleInfo     { has_each: bool, has_until: bool, carry_state: Option<SymbolId>, limit: Option<u64>,
                has_overflow: bool, requires: SymbolId[], requires_explicit: bool, flow_node: Option<NodeRef> }
SpawnInfo     { target_workflow: Option<SymbolId>, agent: Option<string>, model: Option<string>,
                params_node: Option<NodeRef>, param_refs: SymbolId[], requires: SymbolId[] }
WorkflowInfo  { launch_kind: Option<Inline | Agent>, description: Option<string>, requires: SymbolId[],
                blocks_node: Option<NodeRef>, flow_node: Option<NodeRef> }
CommandInfo   { has_filename: bool, arg_count: u32 }
ProbeInfo     { target_workflow: Option<SymbolId> }
```

### Graphs

#### 1. `DependencyGraph` (Acyclicity, Cycle Nesting, and `requires` Closure)

Models every composition, delegation, and evaluation edge across modules:

```text
DepEdgeKind =
  // Prompt-composition edges (stay inside the enclosing prompt boundary)
  | WorkflowBlocks                // workflow → block | condition (from workflow.blocks)
  | WorkflowFlow                  // workflow → step | condition | cycle | spawn | embedded workflow
  | StepBlocks                    // step → block | condition (from step.blocks)
  | BlockChecklist                // block → condition (from block.checklist at any nesting depth)
  | ConditionBranch               // condition → target across all when/default branches (flow, blocks, checklist)
  | CycleFlow                     // cycle → step | condition | cycle | spawn | embedded workflow
  // Context-boundary edge (delegates to fresh agent prompt)
  | SpawnWorkflow                 // spawn → spawn.workflow
  // Evaluation edge (outside flight context)
  | ProbeWorkflow                 // probe → probe.workflow

DepEdge {
  from:      SymbolId
  to:        SymbolId
  kind:      DepEdgeKind
  site_node: NodeRef
}

DependencyGraph {
  edges_from: Map<SymbolId, DepEdge[]>
}
```

#### 2. `ControlGraph` (Per-Workflow GUI Visualization)

Models only control-flow nodes (`Workflow`, `Step`, flow-producing `Condition`, `Cycle`, `Spawn`) and directed **container → target** edges for GUI rendering—excluding prose and data constructs (`block`, `param`, `state`, `command`, `probe`, `blocks`/`checklist` conditions):

```text
ControlEdgeKind =
  | WorkflowFlow                  // workflow → flow entry
  | GuardBranch                   // Guarding condition → flow entry
  | SelectBranch(string)          // Selecting condition → `when "<name>"` flow entry
  | MatchBranch(string)           // Matching condition → `when "<value>"` flow entry
  | DefaultBranch                 // Selecting | Matching condition → `default` flow entry
  | LoopBody                      // cycle → cycle.flow entry
  | SpawnDelegate                 // spawn → spawn.workflow target

ControlEdge {
  from:      SymbolId             // Enclosing container (Workflow, Condition, Cycle, or Spawn)
  to:        SymbolId             // Referenced target (Step, Condition, Cycle, Spawn, or Workflow)
  kind:      ControlEdgeKind
  order:     Option<u32>          // 0-based position in container/branch flow list; None for SpawnDelegate
  site_node: NodeRef              // CST Reference causing this edge
  halted:    bool                 // True if site_node carries a `halt` attachment
}

ControlGraph {
  root_workflow: SymbolId
  nodes:         SymbolId[]
  edges:         ControlEdge[]
}
```

- **Edge direction:** Strictly **container → target**. Sequential execution order within any container or branch is defined by `order` (`0, 1, 2, ...` among edges sharing `(from, kind)`). Target kind (e.g., flow-embedded `Workflow` vs. `Step` vs. `Spawn`) is read from `symbols[edge.to].kind`, preserving branch labels even when a `when` branch or `cycle` embeds a `workflow.*`.
- **`SpawnDelegate` boundary:** Traversal for `workflow_graphs[w]` expands flow-embedded `workflow.*` nodes inside `w`, emits `Spawn → target Workflow` as a `SpawnDelegate` edge (including the target `Workflow` symbol as a terminal node in `nodes`), and **stops at `SpawnDelegate`** without expanding the delegated workflow's internal flow into `w`'s graph. The delegated workflow has its own entry in `workflow_graphs[target_workflow]`.

### Top-Level `SemanticModel` and Diagnostics

```text
Severity = Error | Warning

RelatedSpan { file: FileId, span: Span, message: string }

SemanticDiagnostic {
  severity: Severity
  code:     string
  file:     FileId
  span:     Span
  message:  string
  related:  RelatedSpan[]
}

SemanticModel {
  root_module:       ModuleId
  modules:           Map<ModuleId, ParsedModule>
  mod_targets:       Map<SymbolId /* mod decl */, ModuleId>

  // Flat symbol registry
  symbols:           SymbolRecord[]
  module_symbols:    Map<(ModuleId, SymbolKind, string), SymbolId>
  decl_symbols:      Map<NodeRef /* Declaration */, SymbolId>

  // NodeRef overlays
  ref_targets:       Map<NodeRef /* Reference */, SymbolId>
  segment_targets:   Map<NodeRef /* IdentNode */, SegmentTarget>
  keyed_group_roles: Map<NodeRef /* KeyedGroup */, KeyedGroupRole>
  list_roles:        Map<NodeRef /* List */, ListRole>
  state_types:       Map<NodeRef /* every nested type node */, StateType>

  // Per-symbol summaries
  param_info:        Map<SymbolId, ParamInfo>
  state_info:        Map<SymbolId, StateInfo>
  block_info:        Map<SymbolId, BlockInfo>
  step_info:         Map<SymbolId, StepInfo>
  condition_info:    Map<SymbolId, ConditionInfo>
  cycle_info:        Map<SymbolId, CycleInfo>
  spawn_info:        Map<SymbolId, SpawnInfo>
  workflow_info:     Map<SymbolId, WorkflowInfo>
  command_info:      Map<SymbolId, CommandInfo>
  probe_info:        Map<SymbolId, ProbeInfo>

  // Reverse references & graphs
  reverse_refs:      Map<SymbolId, NodeRef[]>
  dependency_graph:  DependencyGraph
  workflow_graphs:   Map<SymbolId, ControlGraph>

  diagnostics:       SemanticDiagnostic[]
}
```

`state_types` records an entry for **every nested `IdentNode` and `AppliedIdent` type node** under `state.type` (not solely the root value node), so LSP hover on any sub-expression inside `list(string)` or `object({ findings = list(string) })` resolves directly by `NodeRef`.

## Analysis Order and Validation Rules

Analysis executes in four strictly ordered stages so every stage consumes only finalized outputs of earlier stages:

1. **Module Discovery & Symbol Indexing:** Load modules along `mod.src`, check `mod` acyclicity, and index `(ModuleId, SymbolKind, name) → SymbolId`.
2. **Local Schema & Structural Validation (reference-free):** Validate block attributes, concrete value shapes, `StateType` and `state.default` conformance, checklist structure, flow attachment shapes, `KeyedGroupRole`, `ListRole`, and `condition` form and `branch_kind`—recording CST `NodeRef`s only, with no reference resolution yet.
3. **Reference Resolution & Summary Finalization:** Resolve all `Reference` nodes into `ref_targets`, `segment_targets`, and `reverse_refs`; enforce locality and slot expected-kind checks (using finalized `branch_kind` classifications); and assemble all `SymbolId`-bearing fields in `*Info` summaries.
4. **Graph, Closure & Cross-Construct Invariants:** Build `DependencyGraph` (including recursive `block.checklist` traversal) and per-workflow `ControlGraph`s; verify match domain/exhaustiveness, acyclicity, cycle nesting, `requires` closure, and post-halt reachability.

### Stage 1: Module Discovery, Symbol Indexing, and `mod` Graph

1. Iterate `ParsedModule.files` in sorted filename order, then `SourceFile.declarations` in source order:
   - Skip CST `ErrorNode` declarations.
   - Validate `Declaration.kind.name` against the 11 reserved `SymbolKind`s (`SEM_UNKNOWN_KIND`).
   - Validate `Declaration.name` (when `StringLit`): `decoded` must match `^[A-Za-z_][A-Za-z0-9_-]*$` (`SEM_INVALID_SYMBOL_NAME`).
   - Enforce `(module_id, kind, name)` uniqueness across all files in the module (`SEM_DUPLICATE_SYMBOL`, citing the primary declaration in `related`; retain the first declaration as canonical).
2. For each `mod` declaration, extract `src` (non-empty `StringLit`), resolve relative to the declaring module's canonical directory, and apply the [Module Identity Model](#module-identity-model) (`SEM_MOD_NOT_FOUND` or `SEM_MOD_FILE_IN_MULTI_FILE_DIR`).
3. Recursively discover and index target modules. Detect cycles on `ModuleId → ModuleId` edges via DFS (`SEM_MOD_CYCLE`) and stop recursion on back-edges.

### Stage 2: Construct Schemas, Types, and Structural Classification

**Common body rules (every `Declaration` and `SubBlock`):**

- Duplicate attribute name in one `BlockBody` → `SEM_DUPLICATE_ATTRIBUTE`.
- Unsupported attribute for enclosing kind or sub-block → `SEM_UNKNOWN_ATTRIBUTE`.
- `SubBlock` outside `condition`, or unsupported sub-block kind inside `condition` → `SEM_UNKNOWN_SUBBLOCK`.
- Wrong concrete CST node shape → `SEM_WRONG_VALUE_SHAPE` (diagnostic names the concrete shape, e.g., _"expected a reference in `flow`, found bare identifier `step`"_).
- `Reference.attachment` anywhere outside a `ListRole.Flow` list → `SEM_ATTACHMENT_NOT_ALLOWED`.
- Any slot whose CST value is `ErrorNode` is skipped without cascading diagnostics.

#### Construct Schema Contracts

| Kind        | Required Attributes                                                                                           | Optional Attributes                                                                                                                                                             | Structural & Value Rules                                                                                                                                                                                                                                                                                                              |
| :---------- | :------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `mod`       | `src` (non-empty `StringLit`)                                                                                 | —                                                                                                                                                                               | No sub-blocks.                                                                                                                                                                                                                                                                                                                        |
| `param`     | —                                                                                                             | `description` (`StringLit`), `options` (non-empty `List<StringLit>`), `default` (`StringLit`)                                                                                   | `is_required = default.is_none()` (a param with `options` and no `default` is required). If both `options` and `default` are present, `default ∈ options` (`SEM_PARAM_DEFAULT_NOT_IN_OPTIONS`). Duplicate `options` entries emit warning `SEM_DUPLICATE_OPTION`.                                                                      |
| `state`     | `type` (`StateType`)                                                                                          | `description` (`StringLit`), `default` (`PureLiteral`)                                                                                                                          | `type` interpreted via `StateType` rules; `default` must conform to `type` (`SEM_STATE_DEFAULT_TYPE_MISMATCH`).                                                                                                                                                                                                                       |
| `block`     | Exactly one of `prompt` (non-empty `StringLit`) or `checklist` (non-empty `Checklist`)                        | `delimiter` (`StringLit`; `""` allowed)                                                                                                                                         | Mutually exclusive (`SEM_BLOCK_PAYLOAD_CONFLICT` / `SEM_BLOCK_PAYLOAD_MISSING`). Default `delimiter` is the block's symbol name.                                                                                                                                                                                                      |
| `step`      | Exactly one of `prompt` (non-empty `StringLit`) or `blocks` (non-empty `List<Reference>`)                     | `inline` (`BoolLit`, default `false`), `requires` (`List<Reference>`)                                                                                                           | Mutually exclusive (`SEM_STEP_PAYLOAD_CONFLICT` / `SEM_STEP_PAYLOAD_MISSING`).                                                                                                                                                                                                                                                        |
| `condition` | Form-dependent (see below)                                                                                    | `requires` (`List<Reference>`)                                                                                                                                                  | Exactly one of **Guarding**, **Selecting**, or **Matching** (`SEM_CONDITION_MIXED_FORM`).                                                                                                                                                                                                                                             |
| `cycle`     | `flow` (non-empty `List<Reference>`)                                                                          | `each`, `until`, `resume`, `overflow` (non-empty `StringLit`s); `carry` (`Reference` \| non-empty `StringLit`); `limit` (strict integer `>= 1`); `requires` (`List<Reference>`) | Must define `each` or `until` (`SEM_CYCLE_UNBOUNDED`). Without `each`, must define `until`, `limit`, and `overflow` (`SEM_CYCLE_OPEN_NEEDS_BOUNDS`). `limit` and `overflow` are mutually required (`SEM_CYCLE_LIMIT_OVERFLOW_PAIR`). `limit` raw bytes must contain no `.` (`1.0` rejected: `SEM_EXPECTED_INTEGER`) and value `>= 1`. |
| `spawn`     | `workflow` (`Reference`)                                                                                      | `agent`, `model` (non-empty `StringLit`s); `params` (`KeyedGroup`, role `SpawnParams`); `requires` (`List<Reference>`)                                                          | Every entry in `params` uses `sep_kind == Eq`, unique keys, and value is either a `StringLit` or a `Reference` (no attachment).                                                                                                                                                                                                       |
| `workflow`  | `kind` (`"inline"` \| `"agent"`), `description` (non-empty `StringLit`), `flow` (non-empty `List<Reference>`) | `persona` (`StringLit`), `forbidden` (`List<non-empty StringLit>`), `objective` (`StringLit`), `requires` (`List<Reference>`), `blocks` (`List<Reference>`)                     | `kind` outside `{"inline", "agent"}` → `SEM_INVALID_WORKFLOW_KIND`.                                                                                                                                                                                                                                                                   |
| `command`   | `command` (non-empty `StringLit`)                                                                             | `filename` (non-empty relative `StringLit`), `args` (`List<StringLit>`)                                                                                                         | `filename`, when set, must not be absolute and must not contain `..` path traversal segments (`SEM_INVALID_COMMAND_FILENAME`). No sub-blocks.                                                                                                                                                                                         |
| `probe`     | `workflow` (`Reference`), `request` (non-empty `StringLit`)                                                   | —                                                                                                                                                                               | Request-only; no other attributes or sub-blocks.                                                                                                                                                                                                                                                                                      |

#### `condition` Three-Form Rules

| Form          | Top-Level Attributes                                                            | Sub-Blocks                                                                                                                                                           | Branch Kind                                                                                       |
| :------------ | :------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------ |
| **Guarding**  | `guard` (non-empty `StringLit`), `flow` (non-empty `List`), optional `requires` | None                                                                                                                                                                 | `Flow`                                                                                            |
| **Selecting** | Optional `requires` only (no `guard`, `match`, `flow`)                          | `>= 1` `when "<name>"` (non-empty label, `guard` = non-empty `StringLit`, `flow` = non-empty `List`) + **exactly 1** `default` (no label, `flow` = non-empty `List`) | `Flow`                                                                                            |
| **Matching**  | `match` (`Reference`), optional `requires` (no `guard`, `flow`)                 | `>= 1` `when "<value>"` (label required, no `guard`, one of `flow`/`blocks`/`checklist`) + **0 or 1** `default` (no label, no `guard`, same branch attribute)        | Uniform across all branches: `Flow`, `Blocks`, or `Checklist` (`SEM_CONDITION_MIXED_BRANCH_KIND`) |

Additional checks: multiple `default`s → `SEM_DUPLICATE_DEFAULT`; missing `default` on Selecting → `SEM_SELECTING_MISSING_DEFAULT`; invalid label presence on `when`/`default` → `SEM_INVALID_SUBBLOCK_LABEL`; duplicate `when` labels → warning `SEM_DUPLICATE_MATCH_ARM` (Matching) or error `SEM_DUPLICATE_WHEN_NAME` (Selecting).

#### `StateType` Interpretation and `state.default` Conformance

Interpreted exclusively under `state.type`, populating `state_types` for every nested type node:

- `IdentNode`: `"string"` → `String`, `"number"` → `Number`, `"bool"` → `Bool`, `"any"` → `Any`; other → `SEM_UNKNOWN_TYPE`.
- `AppliedIdent`: `list`/`map`/`set` take a single recursive `StateType`; `object` takes a `KeyedGroup` (`ObjectTypeFields`, all entries `sep_kind == Eq`, unique keys, each value a recursive `StateType`); other head → `SEM_UNKNOWN_TYPE_CONSTRUCTOR`.
- Any other CST node → `SEM_INVALID_TYPE_EXPR`.

`state.default` conformance against `StateType`:

| `StateType`                  | Legal `state.default` CST Shape                                                                                                                                                            |
| :--------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `String` / `Number` / `Bool` | `StringLit` (`""` allowed) / `NumberLit` / `BoolLit`                                                                                                                                       |
| `Any`                        | Any recursive `PureLiteral` (scalars, nested `List<PureLiteral>`, nested `KeyedGroup<Eq, unique keys, PureLiteral>`)                                                                       |
| `List(T)` / `Set(T)`         | `List` (`StateDefaultList`) where every item conforms to `T`                                                                                                                               |
| `Map(T)`                     | `KeyedGroup` (`StateDefaultMap`), `sep_kind == Eq`, unique keys, every value conforms to `T`                                                                                               |
| `Object({ k = T, ... })`     | `KeyedGroup` (`StateDefaultObject`), `sep_kind == Eq`, unique keys, exact field-set match (missing or unknown fields → `SEM_STATE_DEFAULT_TYPE_MISMATCH`), every value conforms to its `T` |

#### Checklist Tree and Flow Attachment Rules

- **Checklist (`ListRole.Checklist`):** Non-empty `List` (`SEM_EMPTY_CHECKLIST`). Each item is (1) non-empty `StringLit`, (2) `KeyedGroup` (`ChecklistParent`) with **exactly 1 entry** (`SEM_CHECKLIST_MAP_NOT_SINGLE_KEY`), non-empty `Quoted` `StringLit` key (`SEM_CHECKLIST_INVALID_KEY`), `sep_kind == Colon` (`SEM_EXPECTED_COLON_SEP`), and non-empty nested `Checklist` value (`SEM_CHECKLIST_EMPTY_CHILDREN`), or (3) `Reference` (no attachment; target kind checked during reference resolution).
- **Flow Attachment (`KeyedGroupRole.FlowAttachment`):** On `Reference.attachment` inside `ListRole.Flow`: all entries use `sep_kind == Eq` (`SEM_EXPECTED_EQ_SEP`), unique keys, only `halt` (non-empty `StringLit`) permitted (`SEM_UNKNOWN_ATTACHMENT_ATTR`). Reference resolution verifies the host reference targets `step.*` (`SEM_HALT_ON_NON_STEP`).

### Stage 3: Reference Resolution, Locality Checks, and Summary Binding

1. **Shape and resolution:**
   - `segments.length == 2`: local `<kind>.<symbol>` → `segment_targets[0] = KindKeyword`, look up `(current_module, kind, sym)` → populate `ref_targets`, `segment_targets[1] = Symbol(id)`, `reverse_refs[id]`.
   - `segments.length == 4` and `segments[0] == "mod"`: `mod.<alias>.<kind>.<symbol>` → `segment_targets[0] = ModKeyword`, resolve `alias` in `(current_module, Mod, alias)` → `segment_targets[1] = Symbol(mod_id)`, `reverse_refs[mod_id]`, follow `mod_targets[mod_id]` → `segment_targets[2] = KindKeyword`, resolve target → `ref_targets`, `segment_targets[3] = Symbol(target_id)`, `reverse_refs[target_id]`.
   - `mod` with `segments.length > 4` → `SEM_CHAINED_MOD_REF`; any other shape → `SEM_INVALID_REF_SHAPE`; missing symbol → `SEM_UNRESOLVED_SYMBOL`.
2. **Locality and structural invisibility (`08-commands-probes-checklists-design.md`):**
   - `mod.<alias>.command.*` → `SEM_COMMAND_NOT_LOCAL`.
   - `mod.<alias>.probe.*` → `SEM_PROBE_NOT_LOCAL`.
   - `probe.*` referenced from any attribute → `SEM_PROBE_REFERENCED`.
   - `probe.workflow` targeting `mod.<alias>.workflow.*` → `SEM_PROBE_WORKFLOW_NOT_LOCAL`.
3. **Slot expected-kind checks:**

| Slot                                                          | Allowed Resolved Targets                                                                                                         |
| :------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------- |
| `workflow.blocks`, `step.blocks`, `condition` `blocks` branch | `Block`, or `Condition` with `branch_kind == Blocks`                                                                             |
| `block.checklist`, `condition` `checklist` branch             | `Condition` with `branch_kind == Checklist`                                                                                      |
| `workflow.flow`, `cycle.flow`, `condition` `flow` branch      | `Step`, `Cycle`, `Spawn`, `Workflow` (any `workflow.kind`; embeds inline by position), or `Condition` with `branch_kind == Flow` |
| `condition.match`                                             | `Param`                                                                                                                          |
| `cycle.carry` (when `Reference`)                              | `State`                                                                                                                          |
| `spawn.workflow`                                              | `Workflow` (local or `mod.*`, any `workflow.kind`; delegates by position)                                                        |
| `spawn.params` entry value (when `Reference`)                 | `Param` or `State`                                                                                                               |
| `probe.workflow`                                              | Local `Workflow` only                                                                                                            |
| `step.requires`, `workflow.requires`                          | `Param`, `State`, or local `Command`                                                                                             |
| `condition.requires`, `cycle.requires`, `spawn.requires`      | `Param` or `State`                                                                                                               |

Mismatch → `SEM_WRONG_REF_KIND`. `halt` attachment on a non-`Step` flow target → `SEM_HALT_ON_NON_STEP`. Duplicate entries in a `requires` list → warning `SEM_DUPLICATE_REQUIREMENT`. Finalize all `SymbolId`-bearing fields in `*Info` summaries from resolved references.

### Stage 4: Graphs, Domain Coverage, Acyclicity, Closure, and Reachability

1. **Build `DependencyGraph` and `ControlGraph`s:**
   - Populate `dependency_graph` with all `DepEdge`s, explicitly traversing **`block.checklist` trees at arbitrary nesting depth** to emit `BlockChecklist` edges to referenced `condition`s.
   - Build `workflow_graphs[w]` (`ControlGraph`) for each `workflow` using container → target control-flow edges, stopping at `SpawnDelegate` boundaries.
2. **`condition.match` domain and exhaustiveness:**
   - Using `condition_info[c].match_param` → `param_info[p]`:
     - If `options` is set: every `when "<value>"` label must satisfy `value ∈ options` (`SEM_MATCH_KEY_NOT_IN_OPTIONS`).
     - If `options` is set AND `is_required == true` AND `!has_default`: every option in `options` must appear in at least one `when` branch (`SEM_MATCH_NON_EXHAUSTIVE`).
3. **Acyclicity over `DependencyGraph`:**
   - **Workflow cycles:** Traverse `WorkflowFlow`, `ConditionBranch`, `CycleFlow`, and `SpawnWorkflow` edges; no `workflow` may reach itself (`SEM_WORKFLOW_CYCLE`).
   - **Composition cycles:** Traverse `ConditionBranch`, `BlockChecklist`, `WorkflowBlocks`, and `StepBlocks` edges; no `condition` (including `condition → block → condition` chains via `block.checklist`) may reach itself (`SEM_CONDITION_CYCLE`).
4. **No nested `cycle`s (prompt-boundary traversal):**
   - From each `cycle` `C`, traverse `CycleFlow`, `ConditionBranch`, and `WorkflowFlow` edges—**never crossing `SpawnWorkflow`**. Reaching any `cycle` (including `C`) → `SEM_NESTED_CYCLE`.
5. **Node-local `requires` self-consistency:**
   - `condition` (Matching): if `requires_explicit`, `match_param` must appear in `condition_info.requires` (`SEM_UNDECLARED_LOCAL_REQUIREMENT`).
   - `cycle`: if `carry_state == Some(s)` and `requires_explicit`, `s` must appear in `cycle_info.requires` (`SEM_UNDECLARED_LOCAL_REQUIREMENT`).
   - `spawn`: every `SymbolId` in `spawn_info.param_refs` must appear in `spawn_info.requires` (`SEM_UNDECLARED_LOCAL_REQUIREMENT`).
   - Define `effective_requires(N)`:
     - `condition`: `requires ∪ { match_param? }`
     - `cycle`: `requires ∪ { carry_state? }`
     - `spawn`: `requires ∪ param_refs`
     - `step` / `workflow`: `requires`
6. **Workflow `requires` boundary closure (including `block.checklist`, stopping at `spawn`):**
   - For each `workflow` `W`, traverse all **prompt-composition edges** (`WorkflowBlocks`, `WorkflowFlow`, `StepBlocks`, `BlockChecklist`, `ConditionBranch`, `CycleFlow`) from `W`—including reached `spawn` nodes themselves, **never crossing `SpawnWorkflow`**.
   - For every reached node `N` and every `req ∈ effective_requires(N)`:
     - If `req.kind == Command` and `req.module != W.module` → `SEM_FOREIGN_COMMAND_UNCLOSABLE`.
     - Else if `req ∉ workflow_info[W].requires` → `SEM_MISSING_WORKFLOW_REQUIREMENT` (citing `N` in `related`).
   - Verify boundary name uniqueness in `workflow_info[W].requires`:
     - Distinct names across all `Param` entries (`SEM_AMBIGUOUS_WORKFLOW_PARAM_NAME`).
     - Distinct names across all `State` entries (`SEM_AMBIGUOUS_WORKFLOW_STATE_NAME`).
7. **Unconditional halt reachability (warning):**
   - Compute `always_halts` bottom-up on the acyclic control graph:
     - A `flow` list `always_halts` if any entry carries `halt` or itself `always_halts`.
     - A `Selecting` condition `always_halts` if every `when` branch and its `default` branch `always_halts`.
     - A flow-embedded `workflow` `always_halts` if its `flow` `always_halts`.
     - `Guarding`, `Matching` (param-dependent at launch), `Cycle` (an `each` cursor may iterate zero times), `Spawn` (external delegation), and unhalted `Step` do **not** unconditionally halt statically.
   - In any `flow` list, entries after the first halted or `always_halts` entry emit warning `SEM_UNREACHABLE_AFTER_HALT`.

## Launch Boundary Validation (`validate_launch`)

```text
validate_launch(
  model:         SemanticModel,
  workflow_id:   SymbolId,
  caller_params: Map<string, string>
) -> SemanticDiagnostic[]
```

Given `declared_params` = all `Param` symbols in `workflow_info[workflow_id].requires` keyed by param name:

1. Key in `caller_params` not in `declared_params` → `LAUNCH_UNDECLARED_PARAM` (error).
2. `p ∈ declared_params` with `p.is_required == true` missing from `caller_params` → `LAUNCH_MISSING_REQUIRED_PARAM` (error).
3. Supplied value for `p` with `p.options == Some(opts)` and `value ∉ opts` → `LAUNCH_INVALID_PARAM_VALUE` (error).

## Semantic Design Choices (Beyond Docs 07 & 08)

Docs `07-ideal-design.md` and `08-commands-probes-checklists-design.md` establish the core static invariants. The following stricter rules are explicit **semantic-layer design choices** introduced to close ambiguities:

1. **Canonical directory-owns-its-files module identity (non-recursive):** Directory modules include only direct `*.qtm` children, reject direct file imports into multi-file directories (`SEM_MOD_FILE_IN_MULTI_FILE_DIR`), and canonicalize sole-file directories to one `ModuleId`, guaranteeing unique `FileId`s and deterministic LSP workspace mapping.
2. **String-only literals in `spawn.params`:** `spawn.params` entry values accept `StringLit` or `Reference` (`param.*` | `state.*`), aligning literal values with string workflow params while still permitting structured runtime data via `state.*` markers.
3. **Relative `command.filename` containment:** Rejects absolute paths and `..` traversal segments on `command.filename` (`SEM_INVALID_COMMAND_FILENAME`) so path-escape mistakes surface statically in LSP.
4. **Non-empty string/list tightening:** Docs 07/08 explicitly require non-empty `step.prompt`, `step.blocks`, `block.prompt`, `block.checklist`, checklist text/nested lists, `command.command`, `command.filename`, and `probe.request`. This layer additionally requires non-empty strings on `mod.src`, `workflow.description`, `workflow.forbidden` items, `condition.guard`, selecting `when` labels, `cycle.each`/`until`/`resume`/`overflow`, `spawn.agent`/`model`, and `halt`, plus non-empty `param.options` and `flow` lists.
5. **Exact field-set matching on `object({...})` defaults:** `state.default` for `object({...})` rejects both missing and unknown fields rather than permitting partial objects.
6. **`halt` restricted to `step.*` flow entries:** Matches Doc 07's proposed `step.<name> { halt = "..." }` syntax; extending to `spawn.*` or flow-embedded `workflow.*` is a single-rule change.
7. **Cross-module boundary collisions:** Rejects duplicate `Param` or `State` names from different modules inside one `workflow.requires`, and rejects foreign-module `command` closure (since `command` references are module-local).
8. **Redundancy warnings:** Flags duplicate `when` keys on Matching conditions, duplicate `param.options` entries, and duplicate `requires` entries as warnings.

## Downstream Query Surfaces (Zero CST Reshaping)

| Consumer     | Operation                      | Pure Overlay Lookup (`CST + SemanticModel`)                                                                                                                                                                                                                                                                                                                                                                |
| :----------- | :----------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **LSP**      | Hover at `(file, offset)`      | Find innermost CST node → check `segment_targets` / `decl_symbols` / `state_types` → format `SymbolRecord` + `*Info` (`description`, `options`, `StateType`, `launch_kind`)                                                                                                                                                                                                                                |
| **LSP**      | Go-to-definition               | `segment_targets[node_ref]` → jump to `symbols[sym_id].name_node` (works for both `os` in `mod.os.block.x` and `x` in the imported module)                                                                                                                                                                                                                                                                 |
| **LSP**      | Find references & Rename       | `reverse_refs[sym_id]` + `symbols[sym_id].name_node` (edit inner quotes `[start+1, end-1)` on `name_node`; full `span` on every referencing `IdentNode`)                                                                                                                                                                                                                                                   |
| **LSP**      | Completion after `.`           | Read token prefix before cursor from `SourceFile.tokens`: after `mod.` → declared `mod` aliases in current module; after `mod.<alias>.` → cross-module `SymbolKind` keywords legal for enclosing slot (never `mod`, `command`, `probe`); after `mod.<alias>.<kind>.` → symbols in `(mod_targets[alias], kind, *)`; after `<kind>.` → local symbols in `(current_module, kind, *)` legal for enclosing slot |
| **GUI**      | Static workflow graph          | Read `workflow_graphs[workflow_id]` directly (`ControlGraph`); every node/edge links back to `SymbolId` and `NodeRef`                                                                                                                                                                                                                                                                                      |
| **Compiler** | Compile workflow with `params` | Verify zero error diagnostics in `SemanticModel` → run `validate_launch` → lower and emit using `SemanticModel` overlays + CST nodes                                                                                                                                                                                                                                                                       |
