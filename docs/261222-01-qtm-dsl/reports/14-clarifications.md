---
title: 'qtm DSL — clarifications and v1 errata'
description: 'Targeted amendments and clarifications resolving block hoisting order, unified Diagnostic and ErrorNode cardinality, CstNode, lexer error spans, cycle.limit and C0 control-char rules, cycle diagnostic deduplication, and supersession pointers across docs 07–13'
---

# qtm Control Language — clarifications and v1 errata

Targeted amendments and clarifications addressing residuals from `07-ideal-design.md` through `13-ammedments.md`. Earlier documents remain immutable; where an amendment below differs from an earlier document, this document takes precedence.

## Supersession Index

Readers consulting immutable earlier documents apply these overrides:

| Earlier Clause                                                                                                                                 | Overridden By                                      | Effective Rule                                                                                                                                              |
| :--------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Doc 08: `command` delivery class ("absent from charter and JIT prompts", TOML output, "Command lines leak into prompts")                       | `13-ammedments.md` §1                              | `command` is step-scoped prompt content rendered via `MarkerRenderer.render_step_commands` (JIT for `inline = false`, inside `<step>` for `inline = true`). |
| Doc 10: `SyntaxDiagnostic`, `SourceFile.diagnostics: SyntaxDiagnostic[]`, and singular `ErrorNode.diagnostic: u32`                             | Amendment §2 below                                 | Unified `Diagnostic` with `stage: DiagnosticStage`, `SourceFile.diagnostics: Diagnostic[]`, and `ErrorNode.diagnostics: u32[]`.                             |
| Doc 10: `SubBlock.label: Option<StringLit>`                                                                                                    | `13-ammedments.md` §2                              | `SubBlock.label: Option<StringLit \| ErrorNode>`; quoted style only when `StringLit`.                                                                       |
| Doc 11: three separate acyclicity edge filters                                                                                                 | `13-ammedments.md` §3 + Amendment §5 below         | Single DAG check over `DependencyGraph \ {ProbeWorkflow}` with fixed precedence, plus distinct-cycle prompt-boundary check with SCC deduplication.          |
| Doc 12: `Result<CompiledWorkflow, Diagnostic[]>` without `diagnostics` or `module_id` on `CompiledWorkflow`, and missing `LoweredSpawn` struct | `13-ammedments.md` §4 + Amendments §2 and §7 below | Unified `Diagnostic`, `CompiledWorkflow.diagnostics`, `CompiledWorkflow.module_id`, and named `LoweredSpawn`.                                               |
| `13-ammedments.md`: `SEM_INVALID_COMMAND_FILENAME` listed as new                                                                               | Editorial note                                     | Originally introduced in Doc 11 Stage 2.                                                                                                                    |

## Normative Amendments

### 1. Block Hoisting Order and Deduplication

Charter `blocks` assembly during `lower_workflow` follows this algorithm:

1. Initialize `seen_blocks: Set<SymbolId> = {}` and `emitted_blocks: string[] = []`.
2. Define `collect_blocks(blocks_list)`:
   - Evaluate `blocks_list` against `env` in declared order, splicing winning branches of `Blocks`-producing `condition.match` references in place and discarding unmatched arms.
   - For each surviving `Block` `SymbolId` `B`, render `B` (expanding checklists if applicable). If `B` triggers `COMPILE_EMPTY_BLOCK`, omit it without inserting `B` into `seen_blocks`.
   - Otherwise, if `B ∉ seen_blocks`, insert `B` into `seen_blocks` and append its rendered text to `emitted_blocks`.
3. Run `collect_blocks(root_workflow.blocks)` first.
4. Traverse `root_workflow.flow` in **pre-order depth-first search** (evaluating `condition.match` arms before descending, so pruned nested workflows are never visited): upon entering each surviving inline `NestedWorkflow` `W2`, run `collect_blocks(W2.blocks)` **before** descending into `W2.flow`.

Because `seen_blocks` records only surviving, non-empty blocks, a block pruned from an earlier branch never suppresses a later surviving reference to the same `Block` `SymbolId`.

### 2. Unified `Diagnostic` Type, `ErrorNode` Cardinality, Ordering, and Lexer Error Spans

Replace separate `SyntaxDiagnostic`, `SemanticDiagnostic`, and `CompileDiagnostic` records with one unified `Diagnostic` type across all stages:

```text
DiagnosticStage = Io | Lex | Parse | Semantic | Compile | Launch

Diagnostic {
  stage:    DiagnosticStage
  severity: Error | Warning
  code:     string
  file:     FileId
  span:     Span
  message:  string
  related:  RelatedSpan[]
}
```

- `SourceFile.diagnostics` has type `Diagnostic[]` (`stage = Lex | Parse`).
- `SemanticModel.diagnostics` has type `Diagnostic[]` (`stage = Semantic`).
- `CompiledWorkflow.diagnostics` and error returns from `compile_workflow` / `compile_module_metadata` use `Diagnostic[]`.
- **Deterministic total ordering:** Diagnostics returned from any file, module, or compilation API are sorted by `(file, span.start, span.end, stage_order, severity_order, code, message, related_key)`, where `stage_order` is `Io < Lex < Parse < Semantic < Compile < Launch`, `severity_order` is `Error < Warning`, and `related_key` compares `related` entries lexicographically by `(file, span.start, span.end, message)`.
- **`ErrorNode` diagnostic cardinality and ordering:** Replace singular `ErrorNode.diagnostic: u32` (Doc 10) with `ErrorNode.diagnostics: u32[]` (non-empty list of indices into `SourceFile.diagnostics`). Every `TokenKind.Error` emits one `stage = Lex` diagnostic. When an `ErrorNode` covers one or more `TokenKind.Error` tokens and/or emits a parse-recovery diagnostic of its own, `ErrorNode.diagnostics` lists the covered `Lex` diagnostics in token order first, followed by the node's own `Parse` diagnostic (matching `Lex < Parse`).
- **Malformed string and escape token spans:** Every malformed string literal emits exactly one `TokenKind.Error` (and parses as an `ErrorNode`, never a `StringLit`):
  - Unterminated `QUOTED_STR` (`LEX_UNTERMINATED_STRING`): spans from opening `"` up to (excluding) the physical line ending or `EOF`.
  - Invalid escape(s) in `QUOTED_STR` (`LEX_INVALID_ESCAPE`): emits one `TokenKind.Error` and one `LEX_INVALID_ESCAPE` diagnostic spanning from opening `"` through closing `"` (or line ending / `EOF` if unclosed), listing every offending escape span in `related` in source order.
  - Unterminated `MULTILINE_STR` (`LEX_UNTERMINATED_MULTILINE_STRING`): spans from opening `"""` to `EOF`.
  - Run of 6+ consecutive quotes _after_ the opening `"""` in `MULTILINE_STR` (`LEX_INVALID_MULTILINE_QUOTES`): spans from opening `"""` through the end of the offending quote run. Because the opening `"""` is consumed first (Doc 09), `""""""` remains a valid empty multiline string (`""`), while 9+ quotes at start or 6+ quotes after body text triggers `LEX_INVALID_MULTILINE_QUOTES`.
- **Fallback diagnostic codes:** Where no construct-specific code applies, validations use these baseline codes:
  - `LEX_UNEXPECTED_CHAR` (error): unrecognized character or token run not covered by a specific lexical code.
  - `SEM_MISSING_REQUIRED_ATTRIBUTE` (error): missing required attribute on a declaration or sub-block where no construct-specific payload code applies.
  - `SEM_EMPTY_STRING` (error): empty string literal where a construct requires a non-empty string.
  - `SEM_EMPTY_LIST` (error): empty list where a construct requires a non-empty list (outside `SEM_EMPTY_CHECKLIST` / `SEM_CHECKLIST_EMPTY_CHILDREN`).
  - `SEM_WRONG_VALUE_SHAPE` (error, Doc 11 Stage 2): universal semantic fallback for any attribute, entry, or list item whose concrete CST shape or value role is invalid for its slot where no more specific code applies.

### 3. `CstNode` Return Type for `SourceFile.node(id)`

`SourceFile.node(id: LocalNodeId) -> CstNode` returns the tagged union of all 15 CST node types carrying a `LocalNodeId`:

```text
CstNode =
  | SourceFile | Declaration | BlockBody | Attribute | SubBlock
  | IdentNode | StringLit | NumberLit | BoolLit | AppliedIdent
  | List | KeyedGroup | KeyedEntry | Reference | ErrorNode
```

### 4. `cycle.limit` Parsing and C0 Control Character Rejection

- **`cycle.limit` exact rule:** The raw lexeme `source[NumberLit.span]` must consist solely of ASCII digits (`^[0-9]+$`, rejecting `.` and leading `-`), decode as an unsigned 64-bit integer (`u64`), and satisfy `1 <= value <= u64::MAX`. Leading zeros (e.g., `01` → `1`) are permitted, matching Doc 09's `NUMBER_LIT` syntax. `0`, `-1`, and `1.0` emit `SEM_EXPECTED_INTEGER`; values exceeding `u64::MAX` emit `SEM_INTEGER_OUT_OF_RANGE`.
- **C0 control characters:** Raw C0 control characters (`U+0000`–`U+0008`, `U+000B`, `U+000C`, `U+000E`–`U+001F`) are lexical errors (`LEX_CONTROL_CHAR`) everywhere in `.qtm` source files, including inside `QUOTED_STR` and `MULTILINE_STR`. Only `\t` (`U+0009`), `\n` (`U+000A`), and `\r` as part of `\r\n` (`U+000D` + `U+000A`) are permitted control characters.

### 5. Cycle Diagnostic Precedence and Deduplication

1. Run the unified DAG check over `DependencyGraph \ {ProbeWorkflow}` first. For each detected cycle (strongly connected component with at least one edge), emit **one** error using fixed precedence:
   - Component contains a `Workflow` → `SEM_WORKFLOW_CYCLE`
   - Else component contains a `Cycle` → `SEM_NESTED_CYCLE`
   - Else → `SEM_CONDITION_CYCLE`
2. Run the prompt-boundary nested-cycle check (`C1 → ... → C2` without crossing `SpawnWorkflow`) strictly for **distinct** cycles `C1 != C2` that do **not** share a cyclic strongly connected component already reported in step 1. Each violation emits `SEM_NESTED_CYCLE` (error), anchored to the `Reference` site reaching `C2` with `C1`'s declaration cited in `related` (Doc 11 Stage 4 §4). Self-cycles and mutual cycle SCCs are reported once by step 1 and are not duplicated by step 2.

### 6. Checklist Parent-Key Multiline Formatting

If a checklist parent key (`KeyedEntry.key` in `ChecklistParent`) contains `\n`, continuation lines indent by `"{'  ' * d}  "` (two spaces past `- [ ] `), matching leaf checklist items.

### 7. Module Identity on `CompiledWorkflow`

`CompiledWorkflow` includes `module_id: ModuleId` (equal to `symbols[workflow_id].module`), pairing workflow identity directly with its compiled artifacts alongside `CompiledModuleMetadata.module_id`.

## Clarifications

- **`halt` multiplicity and string role:** Multiple `halt` placements across distinct branches or flow entries are valid; entries trailing an unconditional `halt` in the same flow list emit warning `SEM_UNREACHABLE_AFTER_HALT` spanning those trailing entries (Doc 11 Stage 4 §7). Like `guard`, `each`, `until`, and `overflow`, the `halt` string is an opaque prompt-time statement emitted verbatim into `halt="..."` for the agent; the compiler attaches no further formal semantics to its text.
- **`MarkerRenderer` escaping and totality:**
  - `MarkerRenderer` methods are pure total functions returning `string`; renderer failures are host errors outside the compiler diagnostic pipeline.
  - `render_state_anchors` and `render_spawn` produce complete standalone blocks/elements and own escaping of values embedded within their own syntax.
  - `render_state_ref` returns text embedded by the emitter inside `<cycle carry="...">`; the emitter XML-attribute-escapes that returned value.
  - `render_step_commands` is invoked only when a step's `commands` list is non-empty; for inline `<step>` elements, the emitter indents each non-empty line returned by `render_step_commands` two spaces deeper than the `<step>` tag.
- **`COMPILE_DELIMITER_IN_BODY` remains a warning:** Compiled charters are Markdown+XML LLM prompts rather than strict XML DOMs. Warning without HTML-escaping preserves Markdown readability when a prompt legitimately mentions its own tag name.
- **`state.default` `Number` precision:** `state` carries no runtime store in `.qtm`. `PureLiteralValue.Number(string)` preserves the raw lexeme from `source[NumberLit.span]` verbatim (including `-0` and arbitrary-precision values) without rounding or overflow checks in the compiler.
- **Command script containment and TOCTOU:** Structural path checks (relative path, no `..` segments, normalized path within `command_dir_for_module`) always run. Symlink-resolved canonical containment runs at compile time when the target file exists on disk; a missing script file is not a compile error because scripts may be provisioned in the target runtime environment. Re-verifying paths provisioned or replaced after compilation is the host runtime's responsibility. `resolved_path` is passed to `MarkerRenderer.render_step_commands`, which decides how to present it to the agent.
- **Step-key memoization under repeated paths:** During pre-order flow traversal, the first encounter of a `Step` `SymbolId` binds its `step_key` from the current `mod` alias stack (`step_key_by_symbol[S]`). Any subsequent encounter of the same `SymbolId`—even via a different `mod` alias chain—reuses `step_key_by_symbol[S]`. Only two _distinct_ `SymbolId`s mapping to the same `step_key` trigger `COMPILE_STEP_KEY_COLLISION`.
- **`probe` and target workflow params:** Per Doc 08, `probe` is request-only and declares no `params` field. If a probe's target workflow has required `param`s, the evaluation harness supplies launch `params` when running the probe just as any caller does.

## Boundaries (No Spec Change)

- **Diagnostic code registry:** Diagnostic codes are defined normatively alongside the rules that emit them across Docs 09–14; maintaining a separate hand-copied master table across immutable design docs invites drift and belongs as a generated artifact in implementation.
- **Harness and runtime concerns:** Cache key formats, direct launch mechanics for `workflow.kind`, runtime `halt` enforcement beyond Doc 07's prompt-time rule, runtime state storage/lifecycle, JIT fetch MCP protocols, command execution/result protocols, runtime mapping of delegated `validate_launch` errors caused by dynamic `StateRef` spawn values back to the spawning site, and probe runner contracts remain outside the `.qtm` language and compiler boundary.
