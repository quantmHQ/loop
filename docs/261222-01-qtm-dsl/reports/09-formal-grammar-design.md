---
title: 'qtm DSL — formal grammar design'
description: 'Normative lexical specification, value decoding rules, single-layer syntactic EBNF, newline and trivia model, and syntax/semantics boundary for the .qtm language'
---

# qtm Control Language — formal grammar design

Status: Locked v1 specification for `.qtm` source files.

## Scope and Design Principles

### Goals

- Define one unambiguous lexical and syntactic specification directly implementable as a hand-written recursive-descent parser or Tree-sitter grammar.
- Separate **tokenization**, **value decoding**, **syntactic parsing**, and **semantic validation** into clean stages with no circular dependencies.
- Preserve exact source spans, raw lexemes, and trivia (whitespace, comments) so formatters, diagnostics, and LSP features operate without re-lexing raw files.
- Keep the parser completely schema-free so invalid attributes, unknown kinds, or misplaced constructs parse into inspectable concrete nodes with domain-specific diagnostics.

### Non-Goals

- Enforcing construct attribute schemas, symbol uniqueness, reference target kinds, or static invariants inside the parser.
- Expression evaluation, arithmetic/boolean operators, or string interpolation (`${...}`, `{% ... %}`).
- Block comments (`/* ... */`), semicolons, or `null` literals.

### Core Principles

| Principle                            | Consequence                                                                                                                                                                                                                                     |
| :----------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **One concrete grammar**             | Lists, keyed groups, references, attachments, bare identifiers, and applied identifiers each have a single production. Semantics assigns roles (e.g., `flow` vs `checklist`, map vs checklist parent, type expression vs misplaced identifier). |
| **Shape-based concrete nodes**       | Syntax nodes are named for token shape (`Ident`, `AppliedIdent`, `KeyedGroup`), never for semantic roles (`TypeExpression`, `ChecklistGroup`).                                                                                                  |
| **Concrete syntax ≠ decoded values** | The lexer emits raw tokens with exact byte spans. Escape decoding, multiline dedenting, and numeric parsing run in a separate decoding step.                                                                                                    |
| **Trivia vs. newline tokens**        | Horizontal whitespace and comments are skipped trivia. Physical line endings emit `NEWLINE` tokens consumed as separators in block contexts and ignored in lists and parenthesized arguments.                                                   |
| **Zero lexically reserved words**    | Every identifier-shaped word—including `true`, `false`, declaration kinds, and sub-block heads—lexes as `IDENT`. `true` and `false` normalize to `BoolLit` only when appearing as bare identifiers in value position.                           |
| **No schema-directed parsing**       | The parser never inspects an attribute name (such as `type`, `flow`, or `checklist`) to alter parsing rules.                                                                                                                                    |

## Notation

This specification uses W3C-style EBNF:

| Syntax             | Meaning                              |
| :----------------- | :----------------------------------- |
| `"..."` / `'...'`  | Literal character or terminal string |
| `UPPER_CASE`       | Lexer token or trivia rule           |
| `lower_case`       | Syntactic production                 |
| `A B`              | Sequence                             |
| `A \| B`           | Alternation                          |
| `A?`               | Optional (0 or 1)                    |
| `A*`               | Zero or more                         |
| `A+`               | One or more                          |
| `[a-z]` / `[^a-z]` | Character class / negated class      |

## Lexical Grammar

### Source Encoding

- `.qtm` files are UTF-8 encoded.
- A leading UTF-8 BOM (`U+FEFF`), if present at byte offset 0, is ignored.
- Line endings are LF (`\n`) or CRLF (`\r\n`). A lone CR (`\r`) outside a string literal is a lexical error.
- Tokenization follows **maximal munch** (longest match wins). At `"""`, `MULTILINE_STR` takes priority over an empty `QUOTED_STR` (`""`).

### Trivia

Trivia is skipped by the lexer (optionally attached as leading/trailing trivia on adjacent tokens for formatters and LSP). Trivia never produces parser tokens and never acts as a statement separator.

```ebnf
HS             = ( " " | "\t" )+ ;
COMMENT        = ( "#" | "//" ) [^\r\n]* ;
```

`COMMENT` stops before the line ending. A trailing comment therefore yields one `NEWLINE` token from the physical line break, never two:

```qtm
kind = "inline" # trailing comment
# Emitted tokens:
#   IDENT("kind")  "="  QUOTED_STR("\"inline\"")  [trivia: COMMENT]  NEWLINE
```

Comment-only lines emit only their terminating `NEWLINE` token.

### Tokens

```ebnf
NEWLINE        = "\r"? "\n" ;

IDENT          = [A-Za-z_] [A-Za-z0-9_-]* ;

QUOTED_STR     = '"' quoted_char* '"' ;
quoted_char    = [^"\\\r\n]
               | "\\" ( '"' | "\\" | "n" | "r" | "t" ) ;
```

#### `NUMBER_LIT` (Normative Scanning Rule)

Valid numeric literals match:

```ebnf
NUMBER_LIT     = "-"? [0-9]+ ( "." [0-9]+ )? ;
```

To ensure malformed numeric-looking inputs produce a single invalid-number lexical diagnostic rather than splitting into adjacent tokens, the scanning algorithm below is **normative**:

1. Enter numeric scanning at `[0-9]`, or at `"-"` immediately followed by `[0-9]` (a `"-"` not followed by `[0-9]` is an unrecognized-character lexical error).
2. Consume the optional leading `"-"`, then consume the maximal contiguous run of characters in `[0-9A-Za-z_.]`, additionally consuming `"+"` or `"-"` when immediately preceded by `"e"` or `"E"` within that run.
3. Validate the consumed lexeme against `^"-"?[0-9]+("."[0-9]+)?$`:
   - If valid → emit `NUMBER_LIT`.
   - Otherwise → emit one **lexical error** covering the full consumed span (diagnosing `0x10`, `1e3`, `1e-3`, `1_000`, `5.`, `1.2.3`, and `12px` as single malformed numeric literals).

Notes on adjacent forms:

- `+5` fails lexically at `+` (`+` is not a valid token in `.qtm`).
- `.5` tokenizes as `"."` followed by `NUMBER_LIT("5")` and fails syntactically. Keeping `"."` as plain punctuation avoids misdiagnosing invalid dotted references such as `step.1` as leading-dot numbers.
- No valid `.qtm` construct places an identifier or `"."` immediately after a `NUMBER_LIT`, so step 2 produces zero false positives on valid source.

#### `MULTILINE_STR` (Normative Scanning Rule)

The scanning algorithm below is **normative** for `MULTILINE_STR`:

1. Match the opening delimiter `"""` (3 consecutive `"` characters).
2. Scan forward character-by-character until encountering a maximal run of consecutive `"` characters of length `n >= 3`, or `EOF`:
   - Runs of 1 (`"`) or 2 (`""`) consecutive quotes are ordinary body characters; continue scanning.
   - If `EOF` is reached before any run with `n >= 3` → **lexical error** (unterminated multiline string, span starting at opening `"""`).
   - If `n == 3` → close the token (0 trailing quotes belong to the body).
   - If `n == 4` → include the first 1 `"` in the body and close the token with the final 3 quotes (e.g., `"""he said "hi""""`).
   - If `n == 5` → include the first 2 `"` in the body and close the token with the final 3 quotes (e.g., `"""ends with "" """""`).
   - If `n >= 6` → **lexical error** (raw multiline strings cannot contain 3 or more consecutive literal quotes).

Because step 1 consumes the opening `"""` before step 2 begins, closing runs have these outcomes:

| Total consecutive quotes | Body quotes | Result                   |
| :----------------------- | :---------- | :----------------------- |
| 6                        | 0           | Empty literal (`""""""`) |
| 7                        | 1           | `"` (`"""""""`)          |
| 8                        | 2           | `""` (`""""""""`)        |
| 9 or more                | —           | Lexical error            |

Informative EBNF summary (the scanning algorithm above is authoritative):

```ebnf
MULTILINE_STR  = '"""' ( [^"] | '"' [^"] | '""' [^"] )* '"'? '"'? '"""' ;
```

### Punctuation Tokens

```ebnf
"{"  "}"  "["  "]"  "("  ")"  "="  ":"  ","  "."
```

### Additional Lexical Rules

- `true` and `false` lex as `IDENT`; there is no `BOOL_LIT` lexer token.
- Declaration names such as `"true"` remain referenceable as `step.true`.
- `true` and `false` may appear as dotted reference segments, attribute names, or map keys.
- `IDENT` allows `-` after the first character (`step.one-test`, `probe "hello-world"`).
- `IDENT` and `NUMBER_LIT` have disjoint leading characters because `.qtm` has no subtraction operator.
- `QUOTED_STR` may not span physical line endings.
- Any backslash followed by a character other than `"`, `\`, `n`, `r`, or `t` is a lexical error.
- An unclosed quote before a line ending or `EOF` is a lexical error.
- Sequences such as `${...}`, `{okf}`, and `{% ... %}` are inert characters inside both `QUOTED_STR` and `MULTILINE_STR`.

## Value Decoding Rules

Tokenization records raw source lexemes and exact byte spans. Value decoding runs as a separate step to produce logical values without mutating raw text or spans.

### `QUOTED_STR` Decoding

1. Strip the leading and trailing `"`.
2. Replace each escape sequence with its corresponding character:

| Escape | Decoded Character |
| :----- | :---------------- |
| `\"`   | `"` (`U+0022`)    |
| `\\`   | `\` (`U+005C`)    |
| `\n`   | LF (`U+000A`)     |
| `\r`   | CR (`U+000D`)     |
| `\t`   | TAB (`U+0009`)    |

### `MULTILINE_STR` Decoding (Raw + Dedented)

Multiline strings are **raw**: backslashes are literal characters, so prompts containing regexes, file paths, shell commands, and Markdown snippets require no escaping.

1. Strip the opening `"""` and closing `"""` delimiters (retaining any 1 or 2 trailing body `"` characters matched by the 4- or 5-quote closing rule).
2. Normalize all `\r\n` sequences to `\n`.
3. If the body starts with `\n`, strip that single leading `\n`.
4. If the body ends with `\n` followed only by horizontal whitespace (`[ \t]*`), strip that trailing `\n[ \t]*` (the closing fence line).
5. Split into lines on `\n`. Across all lines containing at least one non-whitespace character (`[^ \t]`), compute the longest **character-by-character** common prefix of leading horizontal whitespace (`[ \t]*`) — not tab-stop column expansion.
   - Strip that common prefix from every non-whitespace-only line.
   - Normalize every whitespace-only line to `""`.
   - If all lines are whitespace-only, every line normalizes to `""`.
6. Join lines with `\n`. Relative indentation beyond the common prefix and all backslashes remain verbatim.

Character-wise prefix matching is deterministic even if a string mixes tabs and spaces. A linter may optionally warn on mixed leading whitespace.

#### Worked Dedent Example

Source (`handoff.qtm`):

```qtm
block "handoff_frame" {
  delimiter = "frame"
  prompt    = """
    A document exists to serve the business.
      - Nested detail preserved.

    State the load-bearing fact once.
  """
}
```

Decoding trace:

1. Strip delimiters → `\n    A document...\n      - Nested...\n\n    State...\n  `
2. Strip single leading `\n` → `    A document...\n      - Nested...\n\n    State...\n  `
3. Strip trailing `\n  ` (closing fence line) → `    A document...\n      - Nested...\n\n    State...`
4. Character-wise common leading whitespace across non-empty lines = 4 spaces (`"    "`).
5. Strip 4 spaces from non-empty lines →

```text
A document exists to serve the business.
  - Nested detail preserved.

State the load-bearing fact once.
```

### `NUMBER_LIT` Decoding

- `NUMBER_LIT` preserves its raw lexeme alongside its decoded numeric value.
- Integer-only attributes validate both the raw lexeme and value.
- The raw lexeme must contain no `.` and satisfy the value constraint (`>= 1`).
- `1` is valid for `cycle.limit`; `1.0` is rejected.

## Syntactic Grammar

The entire language parses through one concrete, context-free grammar:

```ebnf
source_file    = NEWLINE* ( declaration ( NEWLINE+ declaration )* )? NEWLINE* EOF ;

declaration    = IDENT QUOTED_STR block_body ;

block_body     = "{" NEWLINE* ( body_item ( NEWLINE+ body_item )* )? NEWLINE* "}" ;

body_item      = attribute
               | sub_block ;

attribute      = IDENT "=" value_expr ;

sub_block      = IDENT QUOTED_STR? block_body ;

value_expr     = string_lit
               | NUMBER_LIT
               | list_expr
               | keyed_group
               | reference_expr
               | applied_ident
               | bare_ident ;

string_lit     = MULTILINE_STR
               | QUOTED_STR ;

list_expr      = "[" NEWLINE*
                 ( value_expr ( NEWLINE* "," NEWLINE* value_expr )* ( NEWLINE* "," )? )?
                 NEWLINE* "]" ;

keyed_group    = "{" NEWLINE*
                 ( keyed_entry ( entry_sep keyed_entry )* trailing_sep? )?
                 NEWLINE* "}" ;

keyed_entry    = ( IDENT | QUOTED_STR ) ( "=" | ":" ) value_expr ;
entry_sep      = ( NEWLINE* "," NEWLINE* ) | NEWLINE+ ;
trailing_sep   = NEWLINE* "," ;

reference_expr = reference attachment? ;
reference      = IDENT ( "." IDENT )+ ;
attachment     = keyed_group ;

applied_ident  = IDENT "(" NEWLINE* value_expr NEWLINE* ")" ;

bare_ident     = IDENT ;
```

### Concrete Parsed Forms

Every syntactic construct produces a shape-named concrete node carrying source spans:

| Concrete Form  | Fields                                                                                                      | Source Example                                                             |
| :------------- | :---------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------- |
| `SourceFile`   | `declarations: Declaration[]`                                                                               | Entire `.qtm` file                                                         |
| `Declaration`  | `kind: Ident`, `name: QuotedStr`, `body: BodyItem[]`                                                        | `workflow "handoff" { ... }`                                               |
| `Attribute`    | `name: Ident`, `value: ValueExpr`                                                                           | `inline = true`                                                            |
| `SubBlock`     | `kind: Ident`, `label?: QuotedStr`, `body: BodyItem[]`                                                      | `when "refine" { ... }`, `default { ... }`                                 |
| `StringLit`    | `style: Quoted \| Multiline`, `raw`, `decoded`                                                              | `"inline"`, `"""..."""`                                                    |
| `NumberLit`    | `raw`, `value`                                                                                              | `3`, `-1`, `0.5`                                                           |
| `BoolLit`      | `raw`, `value: bool` (normalized from `bare_ident`)                                                         | `true`, `false`                                                            |
| `Ident`        | `name` (any other `bare_ident`)                                                                             | `string`, `bool`, `step`                                                   |
| `AppliedIdent` | `head: Ident`, `arg: ValueExpr`                                                                             | `list(string)`, `object({ path = string })`                                |
| `List`         | `items: ValueExpr[]`                                                                                        | `[ step.draft, step.finalize { halt = "..." } ]`                           |
| `KeyedGroup`   | `entries: KeyedEntry[]` where each entry has `(key: Ident \| QuotedStr, sep: "=" \| ":", value: ValueExpr)` | `{ diff = state.findings }`, `{ "The loop": [ ... ] }`                     |
| `Reference`    | `segments: Ident[]`, `attachment?: KeyedGroup`                                                              | `param.lens`, `mod.os.block.interpreter`, `step.finalize { halt = "..." }` |

#### Contextual Boolean Normalization Rule

There is no `BOOL_LIT` token in the lexer. During concrete-tree construction, `bare_ident` applies one schema-independent normalization:

| Position                                                                                                 | Constructed Node              |
| :------------------------------------------------------------------------------------------------------- | :---------------------------- |
| Bare `IDENT` in `value_expr` with lexeme `"true"` or `"false"`                                           | `BoolLit(raw, true \| false)` |
| Declaration kind, attribute name, sub-block kind, keyed-entry key, reference segment, applied-ident head | `Ident`                       |

### Newline Sensitivity Rules

| Position                                                                                                                                    | `NEWLINE` Handling                                                                                                                                                                                                                                               |
| :------------------------------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Top level (`source_file`) and `block_body`                                                                                                  | Required separator (`NEWLINE+`) between adjacent items; ignored (`NEWLINE*`) after `{`, before `}`, and at start/end of file. A block with zero or one item may sit on one line (`default { flow = [ step.a ] }`).                                               |
| `list_expr` (`[...]`) and `applied_ident` arguments (`(...)`)                                                                               | Ignored freely (`NEWLINE*`). List items are always comma-separated with optional trailing comma.                                                                                                                                                                 |
| `keyed_group` / `attachment` (`{...}`)                                                                                                      | Valid separator (`NEWLINE+`) between entries when `,` is omitted; ignored around `,` and at `{` / `}` boundaries.                                                                                                                                                |
| Construct heads: `IDENT "="`, `IDENT QUOTED_STR? "{"`, `IDENT "." IDENT`, `IDENT "("`, `key ("=" \| ":") value`, and `reference attachment` | **Disallowed.** Keeping `attachment`'s opening `{` on the same line as `reference` guarantees that a forgotten comma before a `{ "Parent": [...] }` checklist group fails as a missing comma rather than misparsing as an attachment on the preceding reference. |

## Parsing Model and Error Recovery

The grammar targets a straightforward, single-pass recursive-descent parser with **no backtracking** and no schema state.

### Branch Dispatch

| Production                             | Dispatch Rule                                                                                                                                                                                                                                                                                                                                                                           |
| :------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `body_item`                            | Starting at `IDENT`, inspect the immediate next token: `=` → `attribute`; `QUOTED_STR` or `{` → `sub_block`.                                                                                                                                                                                                                                                                            |
| `value_expr`                           | `QUOTED_STR` / `MULTILINE_STR` → `StringLit`; `NUMBER_LIT` → `NumberLit`; `[` → `List`; `{` → `KeyedGroup`; `IDENT` → inspect immediate next token: `.` → `reference_expr`, `(` → `applied_ident`, otherwise apply the contextual boolean normalization rule.                                                                                                                           |
| `reference_expr` trailing `attachment` | Immediately after `reference` (without skipping `NEWLINE`), if next token is `{` → parse `attachment` (`keyed_group`).                                                                                                                                                                                                                                                                  |
| `keyed_group` loop                     | After parsing a `keyed_entry`, consume any `NEWLINE` tokens (recording whether at least one newline was seen). If `,` follows, consume `,` and subsequent `NEWLINE`s; then `}` ends the group (trailing comma) and anything else parses the next `keyed_entry`. If no `,` follows, `}` ends the group; otherwise a preceding newline is required before parsing the next `keyed_entry`. |

Keyed-group separators look past consecutive `NEWLINE` tokens before checking for `,` or `}`. This remains single-pass and backtracking-free.

### Error Recovery Strategy (Compiler and LSP)

Because all declarations share one uniform surface structure, recovery is local:

- Inside `block_body`, on an unexpected token in a `body_item`, emit a syntax diagnostic and synchronize to the next `NEWLINE` (at brace depth 0 relative to the block) or closing `}`.
- Inside `list_expr`, synchronize to the next `,`, `]`, or `NEWLINE` at bracket depth 0.
- Inside `keyed_group`, synchronize to the next `,`, `NEWLINE`, or `}` at brace depth 0.
- At top level (`source_file`), synchronize to the next `NEWLINE` followed by `IDENT QUOTED_STR "{"` or `EOF`.

## Syntax vs. Semantics Boundary

The parser validates concrete form only. Construct schemas—which declaration kinds exist, which attributes and sub-blocks each kind permits, which separators are legal in which context, and all cross-declaration invariants—live entirely in the semantic analyzer.

| Concrete Form            | Enforced by Parser                                              | Enforced by Semantic Analyzer                                                                                                                                                                                                                                                                                                                                           |
| :----------------------- | :-------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Declaration`            | `IDENT QUOTED_STR block_body`                                   | `kind` is one of the 11 reserved kinds (`mod`, `param`, `state`, `block`, `step`, `condition`, `cycle`, `spawn`, `workflow`, `command`, `probe`); decoded name matches `IDENT`; `(kind, name)` is unique across the module                                                                                                                                              |
| `Attribute` / `SubBlock` | Well-formed `name = value` or `name label? { ... }`             | Attribute or sub-block is supported on the enclosing `kind`; no duplicate attributes; required and mutually exclusive attributes (`step.prompt` vs `step.blocks`, `block.prompt` vs `block.checklist`, `condition` forms, `cycle` bounds)                                                                                                                               |
| `List`                   | Comma-separated `value_expr` items                              | Element forms match the attribute's role (`options`, `forbidden`, `args`, `requires`, `blocks`, `flow`, `checklist`, `state.default`); non-emptiness where required                                                                                                                                                                                                     |
| `KeyedGroup`             | Balanced `{ ... }`; entries with `=` or `:`                     | `spawn.params`, `state.default`, `object({...})`: all entries use `=`, keys/values match role. `checklist` parent: exactly 1 entry, `QUOTED_STR` key, `:` separator, non-empty `List` value                                                                                                                                                                             |
| `Reference`              | Two or more `.`-separated `IDENT`s                              | Segment count is 2 (`kind.symbol`) or 4 (`mod.name.kind.symbol`, no chained `mod`); target exists and matches expected `kind`; locality rules (`command` and `probe` are module-local; `probe.*` never allowed in prompt-producing constructs)                                                                                                                          |
| `Attachment`             | Same-line `keyed_group` immediately following `Reference`       | Allowed only on entries of a `flow` list; only `halt = string_lit` with `=` separator is permitted; post-halt reachability warning                                                                                                                                                                                                                                      |
| `Ident` / `AppliedIdent` | Bare `IDENT` (other than `true`/`false`) or `IDENT(value_expr)` | Interpreted as type expressions only under `state.type` (and nested within it): `Ident` must be `string`, `number`, `bool`, or `any`; `AppliedIdent` head must be `list`/`map`/`set` (with type arg) or `object` (with `=`-keyed `KeyedGroup` of types). Elsewhere, emits a direct diagnostic (e.g., _"expected a reference in `flow`, found bare identifier `step`"_). |
| `NumberLit`              | Valid decimal literal                                           | Integer-only attributes (e.g., `cycle.limit`) require no `.` in raw lexeme and `value >= 1`; `state.default` must conform to `state.type`                                                                                                                                                                                                                               |

Because schemas remain outside the parser, declarations with domain mistakes still produce complete parse trees:

```qtm
step "x" {
  command = "oops"
}
```

The parser produces `Declaration("step", "x", [ Attribute("command", StringLit("oops")) ])`. The semantic analyzer then reports "`command` is not a supported attribute on `step`" with the exact attribute span.

## Worked Parse Examples

### Flow Entry With Attachment and Contextual Identifier Name

```qtm
step "true" {
  prompt = "Confirm the invariant holds."
}

workflow "run" {
  flow = [
    step.true,
    step.finalize { halt = "the document is handed back" },
  ]
}
```

The parser produces this concrete tree:

```text
Declaration(
  kind = "step",
  name = "true",
  body = [ Attribute(name = "prompt", value = StringLit("Confirm the invariant holds.")) ]
)

Declaration(
  kind = "workflow",
  name = "run",
  body = [
    Attribute(
      name  = "flow",
      value = List([
        Reference(segments = ["step", "true"], attachment = None),
        Reference(
          segments   = ["step", "finalize"],
          attachment = Some(KeyedGroup([
            KeyedEntry(key = Ident("halt"), sep = "=", value = StringLit("the document is handed back"))
          ]))
        ),
      ])
    )
  ]
)
```

### Checklist Block With Nested `:` KeyedGroup and Reference

```qtm
block "lint_checks" {
  checklist = [
    {
      "The loop": [
        "Every confirmed step name is one page.",
        condition.loop_kind,
      ]
    },
    "The charter carries its confirmed description verbatim.",
  ]
}
```

The parser produces this concrete tree:

```text
Declaration(
  kind = "block",
  name = "lint_checks",
  body = [
    Attribute(
      name  = "checklist",
      value = List([
        KeyedGroup([
          KeyedEntry(
            key   = QuotedStr("The loop"),
            sep   = ":",
            value = List([
              StringLit("Every confirmed step name is one page."),
              Reference(segments = ["condition", "loop_kind"], attachment = None),
            ])
          )
        ]),
        StringLit("The charter carries its confirmed description verbatim."),
      ])
    )
  ]
)
```

### `state` With Nested `object({...})` (`AppliedIdent` + `Ident`)

```qtm
state "audit_result" {
  type = object({
    passed   = bool
    findings = list(string)
  })
  default = {
    passed   = false
    findings = []
  }
}
```

The parser produces this concrete tree:

```text
Declaration(
  kind = "state",
  name = "audit_result",
  body = [
    Attribute(
      name  = "type",
      value = AppliedIdent(
        head = Ident("object"),
        arg  = KeyedGroup([
          KeyedEntry(key = Ident("passed"),   sep = "=", value = Ident("bool")),
          KeyedEntry(key = Ident("findings"), sep = "=", value = AppliedIdent(head = Ident("list"), arg = Ident("string"))),
        ])
      )
    ),
    Attribute(
      name  = "default",
      value = KeyedGroup([
        KeyedEntry(key = Ident("passed"),   sep = "=", value = BoolLit(false)),
        KeyedEntry(key = Ident("findings"), sep = "=", value = List([])),
      ])
    ),
  ]
)
```

### `command` With Hyphenated Step Binding and Inert Brace Text

```qtm
command "lint" {
  command  = "python3"
  filename = "mechanical.py"
  args     = ["--wiki", "{okf}", "--changed"]
}

step "net-state" {
  requires = [ command.lint ]
}
```

The parser produces these concrete nodes:

- `Declaration("command", "lint", ...)` where `command` lexes as `IDENT` in both declaration-kind and attribute-name positions, and `"{okf}"` decodes verbatim as plain text.
- `Declaration("step", "net-state", [ Attribute("requires", List([ Reference(["command", "lint"]) ])) ])`.

## Settled Grammar Decisions

1. Zero lexically reserved words: `true` and `false` lex as `IDENT` and normalize to `BoolLit` only when bare in value position.
2. Shape-based concrete nodes (`Ident`, `AppliedIdent`) leave type interpretation to `state.type` semantics.
3. Normative `NUMBER_LIT` scanning rejects malformed numeric-looking runs as one lexical error; integer fields additionally reject `.` in raw lexemes.
4. Normative `MULTILINE_STR` scanning and raw dedenting preserve backslashes and strip the character-wise common horizontal-whitespace prefix.
5. Two `KeyedGroup` separators: `=` expresses maps and attachments; `:` expresses checklist parent checks.
6. No `null` literal: optionality is represented by omitting `default`.
7. Uniform same-line reference attachments parse anywhere; semantics restricts them to `halt` on `flow` entries.

References: `07-ideal-design.md`, `08-commands-probes-checklists-design.md`.
