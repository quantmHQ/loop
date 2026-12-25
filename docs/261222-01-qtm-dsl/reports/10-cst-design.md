---
title: 'qtm DSL — concrete syntax tree (CST) design'
description: 'Parser output data model for .qtm source files: file and node identity, UTF-8 byte spans, lossless token and trivia storage, shape-based concrete nodes, error recovery nodes, and the overlay boundary for semantic analysis'
---

# qtm Control Language — concrete syntax tree (CST) design

Status: Frozen v1 specification for `.qtm` parser output, matching the locked formal grammar (`09-formal-grammar-design.md`) with zero semantic reshaping.

## Scope and Design Principles

### Goals

- Represent every `.qtm` source file as a single, immutable, shape-based concrete syntax tree directly reflecting the locked formal grammar.
- Provide stable per-file node identities (`NodeRef = (FileId, LocalNodeId)`) and exact UTF-8 byte spans so the semantic layer can attach side tables without mutating or reshaping the tree.
- Preserve every byte of source text—including comments, whitespace, raw lexemes, delimiters, separator style, and invalid tokens—in the source buffer and token stream for lossless formatting, precise diagnostics, and LSP tooling.
- Represent syntactically broken or half-typed files cleanly via partial nodes and `ErrorNode`s so LSP features keep working during editing.

### Non-Goals

- Resolving symbol tables, `mod` dependencies, reference targets, attribute schemas, types, or static invariants (all belong to the semantic layer).
- Defining semantic node subclasses (`WorkflowDecl`, `ChecklistParent`, `TypeExpr`, `FlowEntry`).
- Encoding formatting/separator style (commas vs. newlines, trailing commas) in CST node fields; style lives strictly in the token stream.
- Supporting in-place CST mutation; edits produce a new immutable `SourceFile`.

### Core Principles

| Principle                                      | Consequence                                                                                                                                                                                                                     |
| :--------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Shape-aligned with locked grammar**          | One concrete node per grammar production, plus structural/recovery wrappers (`KeyedEntry`, `ErrorNode`) and the contextual `BoolLit` normalization. No schema roles appear in node names or fields.                             |
| **Zero semantic fields on CST nodes**          | CST nodes never carry resolved targets, inferred types, or semantic roles. The semantic layer attaches those externally via side tables keyed by `NodeRef`.                                                                     |
| **Lossless via token stream + leading trivia** | Raw source bytes and separator style (comma vs. newline, trailing commas) are preserved losslessly in `SourceFile.source` and `SourceFile.tokens`, keeping CST node traversal free of whitespace, comment, and separator noise. |
| **File-scoped dense `LocalNodeId`s**           | Re-parsing one edited file inside a multi-file directory never invalidates node IDs in sibling files, and dense IDs enable O(1) array-backed semantic side tables.                                                              |
| **Total parsing (never abort on errors)**      | Lexing and parsing always return a complete `SourceFile` with `SyntaxDiagnostic`s and localized `ErrorNode`s rather than throwing.                                                                                              |

## Identity, Spans, and Source Containers

### Core Identity Types

```text
FileId       = u32                  // Opaque identifier for one .qtm file
LocalNodeId  = u32                  // Dense 0-based pre-order ID scoped to one SourceFile
TokenIndex   = u32                  // 0-based index into SourceFile.tokens

NodeRef      = { file: FileId, node: LocalNodeId }
Span         = { start: u32, end: u32 }               // Half-open UTF-8 byte range [start, end)
TokenRange   = { start: TokenIndex, end: TokenIndex } // Half-open [start, end)
```

- **UTF-8 byte buffer & spans:** `SourceFile.source` is stored as a **validated UTF-8 byte sequence** (`bytes`), not a host-language string. Every `Span` indexes directly into this byte buffer (`0 <= start <= end <= source.len`), including any leading UTF-8 BOM at byte 0. Exact raw lexeme bytes for any token or node are derived in O(1) via `source[span.start .. span.end]` rather than duplicated as host-language strings, avoiding encoding ambiguity across runtimes (UTF-16 in JS/JVM, UTF-8 in Rust/Go, codepoints in Python).
- **Line/column mapping (`LineIndex`):** Line numbers and columns are never stored on CST nodes. Each `SourceFile` maintains a compact `LineIndex` (sorted array of line-start UTF-8 byte offsets) providing explicit conversion from UTF-8 byte offset to `(line, utf8_col)` or `(line, utf16_col)` for LSP.
- **Dense pre-order `LocalNodeId`s:** Every CST node in a `SourceFile` receives a sequential `LocalNodeId` (`0 .. node_count - 1`) in pre-order traversal (`SourceFile` root is `0`). A flat `parents: Option<LocalNodeId>[]` array of length `node_count` provides O(1) upward ancestor traversal for LSP cursor queries without cyclic references.

### File and Module Containers

```text
SourceFile {
  id:           LocalNodeId           // Always 0
  file_id:      FileId
  path:         string                // Canonical or module-relative file path
  source:       bytes                 // Exact raw validated UTF-8 bytes
  line_index:   LineIndex             // UTF-8 byte offset → (line, utf8_col | utf16_col)
  tokens:       Token[]               // Full token stream ending with TokenKind.Eof
  declarations: (Declaration | ErrorNode)[]
  parents:      Option<LocalNodeId>[] // Indexed by LocalNodeId; parents[0] == None
  node_count:   u32
  diagnostics:  SyntaxDiagnostic[]    // All lexical and parse diagnostics for this file
  span:         Span                  // Full file range [0, source.len) (root exception)
}

ParsedModule {
  root_path: string                   // Single .qtm file path or directory path
  files:     SourceFile[]             // 1 file for single-file module; *.qtm sorted deterministically by filename for directory module
}
```

Boundary: `ParsedModule` is strictly a deterministic container of parsed `SourceFile`s. Cross-file symbol merging, duplicate `(kind, name)` checks, and `mod` resolution happen in the semantic layer.

## Token and Trivia Representation

### Trivia Ownership Rule (Lossless Round-Trip)

Every non-token byte in the file (BOM, horizontal whitespace, `#` / `//` comments) is stored as **`leading_trivia` on the immediately following `Token`**.

Because `NEWLINE` and `EOF` are real tokens in the stream:

- A trailing comment (`kind = "inline" # comment\n`) attaches as `leading_trivia` on that line's `NEWLINE` token.
- A comment-only line (`# note\n`) attaches as `leading_trivia` on that line's `NEWLINE` token.
- Trailing whitespace or a comment at end-of-file without a final newline attaches as `leading_trivia` on `TokenKind.Eof`.
- A leading UTF-8 BOM attaches as `TriviaKind.Bom` at the start of `tokens[0].leading_trivia`.

**Round-trip invariant:** Concatenating `leading_trivia` byte slices followed by `token.span` byte slices for every token in `SourceFile.tokens` reproduces `SourceFile.source` byte-for-byte, even when the file contains lexical or syntax errors.

### Token and Trivia Types

```text
TriviaKind = Bom | Whitespace | Comment

Trivia {
  kind: TriviaKind
  span: Span
}

TokenKind =
  | Ident
  | NumberLit
  | QuotedStr
  | MultilineStr
  | Newline
  | LBrace       // "{"
  | RBrace       // "}"
  | LBracket     // "["
  | RBracket     // "]"
  | LParen       // "("
  | RParen       // ")"
  | Eq           // "="
  | Colon        // ":"
  | Comma        // ","
  | Dot          // "."
  | Error        // Malformed lexeme (e.g., 0x10, 1_000, unterminated string, stray "+")
  | Eof          // Zero-width sentinel at byte offset source.len

Token {
  index:          TokenIndex
  kind:           TokenKind
  span:           Span                // Lexeme bytes only (excludes leading_trivia)
  leading_trivia: Trivia[]
}
```

Note: Consistent with the locked formal grammar, there is **no `BoolLit` token kind** in `TokenKind`. `true` and `false` lex as `TokenKind.Ident`.

## Concrete Syntax Tree Nodes

### Span Rule

- **Root exception (`SourceFile`):** `SourceFile.span` covers the entire file byte range `[0, source.len)`, including leading BOM, whitespace, and trailing comments.
- **All non-root nodes:** `span` is the exact half-open byte range `[first_token.span.start, last_token.span.end)` spanning the node's non-trivia tokens (or a zero-width span `[pos, pos)` for missing-token `ErrorNode`s).

### Separator Preservation Rule

Separator style between sibling items—such as `,` vs. `NEWLINE` inside `KeyedGroup`, or the presence of trailing commas in `List` and `KeyedGroup`—is preserved **only in `SourceFile.tokens`**, never in CST node fields. `KeyedEntry` records `sep_kind` (`Eq | Colon`) because `=` vs. `:` is the semantically meaningful key-value operator, not an entry separator.

### Structural Nodes

```text
IdentNode {
  id:    LocalNodeId
  span:  Span
  token: TokenIndex                   // TokenKind.Ident
  name:  string                       // ASCII identifier text ([A-Za-z_][A-Za-z0-9_-]*)
}

Declaration {
  id:   LocalNodeId
  span: Span
  kind: IdentNode                     // e.g., "workflow", "step", "command"
  name: StringLit | ErrorNode         // Quoted StringLit; ErrorNode if missing/malformed
  body: BlockBody | ErrorNode         // ErrorNode if "{" is missing
}

BlockBody {
  id:          LocalNodeId
  span:        Span
  open_brace:  TokenIndex             // "{"
  items:       BodyItem[]
  close_brace: Option<TokenIndex>     // None if unclosed before EOF
}

BodyItem = Attribute | SubBlock | ErrorNode

Attribute {
  id:    LocalNodeId
  span:  Span
  name:  IdentNode
  eq:    TokenIndex                   // "="
  value: ValueExpr                    // ErrorNode if value is missing
}

SubBlock {
  id:    LocalNodeId
  span:  Span
  kind:  IdentNode                    // e.g., "when", "default"
  label: Option<StringLit>            // Present for `when "refine" { ... }`; None for `default { ... }`
  body:  BlockBody | ErrorNode
}
```

### Value Expression Nodes

```text
ValueExpr =
  | StringLit
  | NumberLit
  | BoolLit
  | IdentNode
  | AppliedIdent
  | List
  | KeyedGroup
  | Reference
  | ErrorNode
```

#### Literals and Identifiers

```text
StringStyle = Quoted | Multiline

StringLit {
  id:      LocalNodeId
  span:    Span                       // Full token span including delimiters; raw bytes = source[span]
  token:   TokenIndex                 // TokenKind.QuotedStr | TokenKind.MultilineStr
  style:   StringStyle
  decoded: string                     // Always present; lexically invalid strings become ErrorNode
}

NumberLit {
  id:    LocalNodeId
  span:  Span                         // Authoritative raw lexeme bytes = source[span] ("1" vs "1.0")
  token: TokenIndex                   // TokenKind.NumberLit
  value: f64                          // Derived numeric value (f64 may lose precision beyond 2^53 - 1)
}

BoolLit {
  id:    LocalNodeId
  span:  Span                         // Raw bytes = source[span] ("true" | "false")
  token: TokenIndex                   // Points to TokenKind.Ident ("true" | "false")
  value: bool
}
```

- **Raw lexemes via `source[span]`:** Exact raw UTF-8 bytes for `StringLit`, `NumberLit`, and `BoolLit` are derived directly from `SourceFile.source[node.span]` rather than stored redundantly as host strings.
- **Guaranteed string decoding:** Because the lexer rejects invalid escapes (`QUOTED_STR`) and malformed/unterminated `MULTILINE_STR` as `TokenKind.Error`, every `StringLit` node decodes unconditionally. Malformed string tokens parse as `ErrorNode`.
- **Authoritative numeric lexeme:** `source[NumberLit.span]` is authoritative for both strict integer checks (rejecting `.` so `1.0` fails integer constraints) and exact numeric interpretation where `f64` precision limits matter (e.g., large integers in `state.default`). `NumberLit.value` is a derived convenience field.
- **Contextual `BoolLit` normalization:** When constructing a `ValueExpr` from a bare `TokenKind.Ident` (not followed by `.` or `(`), the parser normalizes `"true"` and `"false"` into `BoolLit` and all other lexemes into `IdentNode`. In all non-value positions (`Declaration.kind`, `Attribute.name`, `SubBlock.kind`, `KeyedEntry.key`, `Reference.segments`, `AppliedIdent.head`), `"true"` and `"false"` remain `IdentNode`.

#### Compound Concrete Shapes

```text
AppliedIdent {
  id:          LocalNodeId
  span:        Span
  head:        IdentNode
  open_paren:  TokenIndex             // "("
  arg:         ValueExpr
  close_paren: Option<TokenIndex>     // None if unclosed
}

List {
  id:            LocalNodeId
  span:          Span
  open_bracket:  TokenIndex           // "["
  items:         ValueExpr[]          // Element separator commas live in SourceFile.tokens
  close_bracket: Option<TokenIndex>   // None if unclosed
}

KeyedGroup {
  id:          LocalNodeId
  span:        Span
  open_brace:  TokenIndex             // "{"
  entries:     (KeyedEntry | ErrorNode)[] // Entry separators ("," vs NEWLINE) live in SourceFile.tokens
  close_brace: Option<TokenIndex>     // None if unclosed
}

KeyedKey = IdentNode | StringLit      // StringLit has style = Quoted

KeySepKind = Eq | Colon

KeyedEntry {
  id:        LocalNodeId
  span:      Span
  key:       KeyedKey
  sep_kind:  KeySepKind               // Recorded verbatim; semantics enforces "=" vs ":" legality
  sep_token: TokenIndex               // TokenKind.Eq | TokenKind.Colon
  value:     ValueExpr
}

Reference {
  id:         LocalNodeId
  span:       Span                    // Covers segments through attachment (if present)
  segments:   IdentNode[]             // Always length >= 2; each segment has its own LocalNodeId & Span
  dots:       TokenIndex[]            // Always length == segments.length - 1
  attachment: Option<KeyedGroup>      // Same-line KeyedGroup immediately following last segment
}
```

**Per-segment `IdentNode`s on `Reference`:** Giving each segment of `mod.os.block.interpreter` its own `LocalNodeId` and `Span` lets LSP hover, go-to-definition, and rename target the module alias (`os`) and the symbol (`interpreter`) independently without re-parsing.

## Error Recovery and Syntax Diagnostics

### `ErrorNode` and `SyntaxDiagnostic`

```text
ErrorNode {
  id:          LocalNodeId
  span:        Span                   // Covered malformed tokens, or zero-width [pos, pos) if missing
  token_range: TokenRange             // Tokens consumed by recovery (may be empty)
  diagnostic:  u32                    // Index into SourceFile.diagnostics
}

DiagnosticPhase = Lex | Parse

SyntaxDiagnostic {
  phase:   DiagnosticPhase
  code:    string                     // Stable error code (e.g., "LEX_INVALID_NUMBER", "PARSE_EXPECTED_VALUE")
  message: string
  span:    Span
}
```

### Recovery Shapes

| Malformed Input                                                     | Resulting CST Shape                                                                                                              |
| :------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------- |
| Lexical error in value (`limit = 1_000`)                            | `Attribute(name="limit", value=ErrorNode(token_range=[Token.Error("1_000")]))` + `LEX_INVALID_NUMBER`                            |
| Invalid escape or unterminated string (`prompt = "bad\q"`)          | `Attribute(name="prompt", value=ErrorNode(token_range=[Token.Error]))` + `LEX_INVALID_ESCAPE`                                    |
| Missing attribute value (`inline = \n prompt = "hi"`)               | `Attribute(name="inline", value=ErrorNode(zero-width))`, followed normally by `Attribute(name="prompt", ...)`                    |
| Unclosed list (`flow = [ step.a, step.b`)                           | `List(items=[Reference("step.a"), Reference("step.b")], close_bracket=None)` + `PARSE_UNCLOSED_LIST`                             |
| Dangling dot (`flow = [ step. ]` or `mod.os.`)                      | `ErrorNode` covering `[Ident("step"), Dot(".")]` (or `[Ident("mod"), Dot, Ident("os"), Dot]`) + `PARSE_EXPECTED_IDENT_AFTER_DOT` |
| Missing `:` / `=` inside `{ ... }` (`{ a "b" \n c = 1 }`)           | `KeyedGroup(entries=[ErrorNode("a \"b\""), KeyedEntry("c", Eq, 1)])`                                                             |
| Missing declaration name (`step { prompt = "hi" }`)                 | `Declaration(kind="step", name=ErrorNode(zero-width), body=BlockBody([Attribute("prompt", ...)]))`                               |
| Unrecognized top-level tokens (`??? \n step "a" { ... }`)           | `SourceFile.declarations = [ErrorNode("???"), Declaration("step", "a", ...)]`                                                    |
| Valid syntax with semantic errors (`step "x" { command = "oops" }`) | Clean CST with zero `ErrorNode`s and zero `SyntaxDiagnostic`s                                                                    |

**Dangling-dot completion (`step.`):** A dangling dot always produces an `ErrorNode` preserving the scanned identifier/dot tokens in `token_range`, keeping `Reference.segments.length >= 2` unbroken. LSP completion reads the tokens immediately preceding the cursor directly from `SourceFile.tokens` to suggest valid completions after `.`.

## CST Invariants (Contract for Downstream Consumers)

Every `SourceFile` emitted by the parser guarantees:

1. **Lossless byte coverage:** Replaying `tokens` with `leading_trivia` reproduces `SourceFile.source` byte-for-byte.
2. **Strict span nesting:** `SourceFile.span == [0, source.len)`. For every child node `C` of parent node `P`, `P.span.start <= C.span.start <= C.span.end <= P.span.end`.
3. **Dense pre-order IDs:** `0 <= id < node_count`; `parents[0] == None`; for every `id > 0`, `parents[id] == Some(p)` with `p < id`.
4. **Monotonic sibling order:** Direct children in `declarations`, `BlockBody.items`, `List.items`, `KeyedGroup.entries`, and `Reference.segments` appear in non-decreasing start byte offset order (zero-width `ErrorNode`s may legitimately share an offset).
5. **Valid `Reference` shape:** Every `Reference` has `segments.length >= 2` and `dots.length == segments.length - 1`. Dangling dots always emit `ErrorNode`.
6. **Decoded `StringLit`:** Every `StringLit` carries a valid `decoded: string`; lexically malformed strings always emit `ErrorNode`.

## Worked CST Examples

### 1. Clean Declaration With Reference Attachment and Trailing Comment

Source:

```qtm
workflow "run" {
  flow = [
    step.finalize { halt = "done" }, # stop here
  ]
}
```

Tokens (abbreviated):

```text
0:  Ident("workflow")     leading=[]
1:  QuotedStr("\"run\"")  leading=[WS(" ")]
2:  LBrace("{")           leading=[WS(" ")]
3:  Newline("\n")         leading=[]
4:  Ident("flow")         leading=[WS("  ")]
5:  Eq("=")               leading=[WS(" ")]
6:  LBracket("[")         leading=[WS(" ")]
7:  Newline("\n")         leading=[]
8:  Ident("step")         leading=[WS("    ")]
9:  Dot(".")              leading=[]
10: Ident("finalize")     leading=[]
11: LBrace("{")           leading=[WS(" ")]
12: Ident("halt")         leading=[WS(" ")]
13: Eq("=")               leading=[WS(" ")]
14: QuotedStr("\"done\"") leading=[WS(" ")]
15: RBrace("}")           leading=[WS(" ")]
16: Comma(",")            leading=[]
17: Newline("\n")         leading=[WS(" "), Comment("# stop here")]
18: RBracket("]")         leading=[WS("  ")]
19: Newline("\n")         leading=[]
20: RBrace("}")           leading=[]
21: Eof("")               leading=[]
```

CST Nodes (with pre-order `LocalNodeId`s):

```text
#0  SourceFile (span = 0..source.len)
 └─ #1  Declaration
     ├─ kind: #2 IdentNode("workflow")
     ├─ name: #3 StringLit(Quoted, decoded="run")
     └─ body: #4 BlockBody
         └─ #5  Attribute
             ├─ name:  #6 IdentNode("flow")
             └─ value: #7 List
                 └─ items[0]:
                     #8 Reference
                      ├─ segments: [ #9 IdentNode("step"), #10 IdentNode("finalize") ]
                      └─ attachment: Some(#11 KeyedGroup)
                          └─ #12 KeyedEntry (sep_kind=Eq)
                              ├─ key:   #13 IdentNode("halt")
                              └─ value: #14 StringLit(Quoted, decoded="done")
```

### 2. Malformed File Preserving Sibling Declarations

Source:

```qtm
step "broken" {
  inline =
  prompt = "Still readable."
}
```

CST Nodes:

```text
#0  SourceFile (diagnostics=[PARSE_EXPECTED_VALUE at byte 26..26])
 └─ #1  Declaration
     ├─ kind: #2 IdentNode("step")
     ├─ name: #3 StringLit(Quoted, decoded="broken")
     └─ body: #4 BlockBody
         ├─ #5 Attribute
         │   ├─ name:  #6 IdentNode("inline")
         │   └─ value: #7 ErrorNode(span=26..26, token_range=empty, diagnostic=0)
         └─ #8 Attribute
             ├─ name:  #9 IdentNode("prompt")
             └─ value: #10 StringLit(Quoted, decoded="Still readable.")
```

## Handoff Boundary to the Semantic Layer

The CST stops here. The semantic layer consumes `ParsedModule`s and attaches overlay data **strictly by `NodeRef = (FileId, LocalNodeId)`** without modifying or replacing CST nodes:

| Consumer Need                | CST Provides                                           | Semantic Layer Overlays (Next Document)                                               |
| :--------------------------- | :----------------------------------------------------- | :------------------------------------------------------------------------------------ |
| Symbol lookup / rename       | `Declaration` (`kind`, `name` span)                    | `(ModuleId, SymbolKind, name) → NodeRef` symbol table                                 |
| Go-to-definition / hover     | `Reference` + per-segment `IdentNode`s                 | `NodeRef(Reference / Segment) → ResolvedTarget`                                       |
| Attribute & construct checks | `Attribute`, `SubBlock`, `KeyedGroup`, `List`          | Per-kind schema validation, `ConditionForm`, `BranchKind`, `KeyedGroupRole`           |
| `state.type` & defaults      | `IdentNode`, `AppliedIdent`, `KeyedGroup`, `NumberLit` | `NodeRef → StateType` table + default conformance checks                              |
| Workflow graph & closure     | `Reference`s + `attachment`                            | Reachability edges, acyclicity, cycle nesting, `requires` closure, post-halt warnings |
| Formatting & lossless edits  | `source` + `tokens` + `leading_trivia`                 | Never needed—formatter operates on CST alone                                          |

```

The CST design document is frozen. Ready to move on to the **Semantic Layer (Overlay & Static Analysis) design document** whenever you are!
```
