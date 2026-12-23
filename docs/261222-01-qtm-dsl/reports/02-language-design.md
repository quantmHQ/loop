---
title: 'qtm source language — design'
description: 'The .qtm module language — HCL-shaped flat declarations over the control grammar, compile-time param matching, and a flat symbol table, compiled to charter prompt, jit step prompts, and launch metadata'
---

# The qtm source language

## The problem designed

The charter world splits one workflow across artifacts: `charter.md` carries the map, `steps/*.md` carry the prompts, Nunjucks carries the composition. Each split is a structural flaw, and each flaw names a requirement on the language that replaces it.

| Flaw today                                                                                             | Requirement on .qtm                                                      |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| Control flow in `charter.md`, step prompts in `steps/*.md`                                             | One module holds the map and the prompts                                 |
| `{% include %}` buries branching and path concatenation (`'presets/' + name + '.njk'`) in prompt prose | Branching is declared as conditions; every target is a resolvable symbol |
| One charter per folder duplicates `<workflow>` blocks across `{% if %}`/`{% elif %}`                   | Param-matched branches prune at compile time                             |
| Launch mode and caller params are undeclared at the boundary                                           | The workflow declares `kind`, `description`, and typed `param`s          |

Boundary: qtm is a prompt compiler, not a deterministic execution engine. The compiler resolves structure — what exists, where, in what order, for this launch — and never interprets semantics. Guards, closure statements, and carry rules stay charter-language statements the LLM reads at flight. The compiled output keeps flights blind to future step prompts: the charter carries the map, never the non-inline prompts.

## The module

- `review.qtm` and `review/` holding `*.qtm` files are the same module: one name, one flat symbol table, one compiled output set. Splitting a file into a directory changes nothing; authors split for size, not for structure.
- Subdirectories are not part of the module. `cmds.toml`, `probes.toml`, `_cmds/`, and `_probes/` ship beside the `*.qtm` files as module data; their resolvers own them; the compiler neither reads nor rejects them.
- The module name is the file or directory name. One module resolves once, from the winning installed root, with no cross-root merge — the same rule `cmds` applies to `_cmds/` files.
- A module with a `workflow` declaration is launchable. A module without one is a library: importable for its `step`, `cycle`, `condition`, and `block` declarations.
- `.qtm` is already a scanned extension, so modules are discoverable by the existing entry scan without extension changes.

## Declarations

HCL-inspired: blocks with quoted labels, `name = value` arguments, nested blocks, heredocs. One extension over HCL: sequence bodies — `flow`, `cycle`, `when`, `default`, `charter` — accept bare references as elements. A reference places a declaration; a nested block declares and places in one move.

```ebnf
module    := (import | block | step | cycle | condition | workflow)*
import    := "import" label "{" source "}"
block     := "block" label "{" prompt "}"
step      := "step" label "{" args "}"
cycle     := "cycle" label "{" args elems "}"
condition := "condition" label "{" (guard | param)? (whens | elems) "}"
workflow  := "workflow" label "{" args params charter? flow "}"
```

Shared syntax:

- Values: quoted strings (single line), integers, booleans, lists of quoted strings, heredocs. The language has exactly one expression: the reference.
- Comments: `#` to end of line.
- Names: lowercase letters, digits, hyphens, starting with a letter. References are bare (`escalate`) or alias-qualified (`shared.escalate`).

### workflow

The module's entry point and launch boundary. One per module — but the workflow is no longer the branching unit; params and matching conditions are, so the mode duplication that once forced multiple charters has no reason to exist.

```hcl
workflow "code" {
  kind        = "agent"              # agent (default) | inline
  description = "review a diff and emit a verdict"

  param "mode" {
    values      = ["docs", "code"]   # closed set; omit for an open string
    default     = "code"             # optional; makes the param optional at launch
    description = "which review path to fly"
  }

  charter {
    persona
    objective
    forbidden
    carry-rules                     # any other block, delimiter-wrapped in order
  }

  flow { /* steps, cycles, conditions, references */ }
}
```

- The label must equal the module name; the compiler enforces the match. Two names for one launchable is drift, and drift fails loudly.
- `kind` compiles to launch metadata: `agent` is the default, `inline` opts out of the subagent hop — the exact contract `kind.ts` already holds.
- `description` is required: it is the `loops` search surface. Launch metadata without a description is an MCP tool with an undocumented purpose.
- `charter` is optional. Conventional block names — `persona`, `objective`, `forbidden` — fill the charter's fixed slots regardless of reference order; other referenced blocks compile as delimiter-wrapped entries in reference order. An absent `charter` leaves the fixed slots to the compiler's shared runtime fragments, the same `_os/` material every rendered page already reaches.
- `flow` is required: a workflow without a flow compiles an empty map, which is an authoring error, not a mode.

### param

The typed declaration the old boundary lacked. Params are strings: open (`type`-less) or closed (`values`). Numbers and booleans would demand coercion rules and an expression grammar — both out of scope.

- `values` closes the set; leap values outside it fail compilation.
- `default` makes the param optional; a param without one is required whenever a condition matches on it.
- `description` is required: it becomes the field's doc in the launch schema, the same role `.describe()` fields play in the leap schemas.
- Params are workflow-scoped. Two workflows cannot share a param, and nothing else consumes one — a declared param no condition matches on is dead weight.

### step

```hcl
step "ingest" {
  prompt = "gather the diff and target specification"
}
```

- `prompt` is required: quoted for one line, heredoc for prose. It replaces the `steps/*.md` page — the lookup-mismatch failure mode becomes a compile error, and the discard-the-body rule becomes moot because there is one prompt and one place.
- Omitted `inline`: the prompt compiles to a jit step prompt keyed by the step's flat name, served at the step's leap. The charter map shows the name, not the prose.
- `inline = true`: the prompt seals into the charter map. No jit prompt is emitted for the step.
- `halt = "reason"` executes the step, then terminates the workflow — carried verbatim into the map.
- `spawn = "..."` is a prompt-time instruction, carried verbatim. Rendering and target format belong to the interpreter and are outside this design.

### cycle

The grammar's levers, verbatim, as arguments:

```hcl
cycle "audit-files" {
  each     = "every code file in the diff"
  until    = "a blocking defect is confirmed"
  carry    = "accumulated findings across files"
  limit    = 20
  overflow = "escalate remaining unreviewed files to human reviewer"
  ...
}
```

- `until` is required when `each` is absent; with `each`, exhaustion is a legal closure.
- `overflow` requires `limit` — it fires at limit.
- Cycles must not nest within cycles, directly, through conditions, or through references. The static check runs after reference resolution, so it sees effective nesting.
- Children nest or reference, like any sequence body.

### condition

The grammar keeps its name and gains a third form. A condition carries at most one discriminator — `guard`, `param`, or neither — and the discriminator decides both the form and the evaluation time.

| Form      | Condition carries | Body holds         | `when` carries   | Evaluated    | No match                          |
| --------- | ----------------- | ------------------ | ---------------- | ------------ | --------------------------------- |
| Guarding  | `guard = "..."`   | direct elements    | —                | prompt time  | skip; flow continues past         |
| Selecting | nothing           | `when` + `default` | `guard = "..."`  | prompt time  | `default` runs                    |
| Matching  | `param = "mode"`  | `when` + `default` | `match = "docs"` | compile time | `default` compiles in, else error |

Guarding — the guard is one checkable statement, exactly as the grammar defines it:

```hcl
condition "unreadable" {
  guard = "the current file cannot be parsed or lacks required context"
  step "escalate-unreadable" { inline = true, halt = "blocked on unreadable or ungrounded file", prompt = "..." }
}
```

Selecting — first true guard runs its branch; exactly one branch runs; `default` is required:

```hcl
condition "classify" {
  when {
    guard = "the diff only touches documentation"
    step "lint-docs" { inline = true, halt = "...", prompt = "..." }
  }
  default {
    step "index-targets" { prompt = "map affected modules and test targets" }
  }
}
```

Matching — the compile-time form, the replacement for `{% if %}`/`{% elif %}` template branching. The given model's `condition.match` is the pair: `param` on the condition, `match` on each `when`. Matches are exact string equality against leap params — no operators, no arithmetic:

```hcl
condition "route" {
  param = "mode"

  when {
    match = "docs"
    step "lint-docs" { inline = true, halt = "...", prompt = "..." }
  }
  when {
    match = "code"
    cycle "audit-files" { ... }
  }
  default { }
}
```

The compiler evaluates matches with the launch's params, then prunes every non-taken branch from the compiled map. The flight never sees a branch it cannot take — one workflow compiles once per launch, and the mode duplication of the charter world has nowhere to reappear. An empty `default { }` is legal and self-documenting: it declares that skipping is deliberate.

### when and default

`when` and `default` are anonymous branch slots, not symbols. A `when` carries exactly one discriminator: `guard` or `match`. Selecting and matching conditions require `default`; a guarding condition forbids it. The forms never mix — one condition selects at flight time or matches at compile time, never both.

### block

Named charter content, compiled into the prompt:

```hcl
block "objective" {
  prompt = <<PROSE
    Review the diff against the charter rules and emit a verdict with the evidence.
  PROSE
}
```

- `prompt` is required, quoted or heredoc.
- Conventional names fill the charter's fixed slots; everything else compiles as a delimiter-wrapped entry in reference order. The delimiter form is the compiler's choice.
- Blocks are the replacement for `{% include %}`: shared charter prose is a declaration, referenced by name, checked for existence — no path concatenation anywhere.

### import

```hcl
import "shared" {
  source = "../shared"
}
```

- `source` is a relative path from the importing module's directory, naming a file or a directory — the same module equivalence. It must stay inside the winning root.
- The alias qualifies references: `shared.escalate`. Importable declarations are `step`, `cycle`, `condition`, and `block`; workflows and params stay home — a module's boundary is its own.
- Imports do not re-export. `shared`'s own imports resolve for `shared`'s internal references, but the importing module addresses only `shared`'s own declarations. Need `base`'s steps? Import `base`.
- Resolution is transitive for correctness, direct for visibility. Import cycles and root escapes are compile errors.

## Compile-time and prompt-time

The separation the design direction demands, made mechanical by the evaluation time of each construct:

| Construct                                               | Phase   | What happens                                                  |
| ------------------------------------------------------- | ------- | ------------------------------------------------------------- |
| `import`                                                | compile | module graph resolved; symbols qualified                      |
| references                                              | compile | flat symbol table; every reference resolves or fails          |
| `param` matching                                        | compile | exact equality against leap params; non-taken branches pruned |
| `block`                                                 | compile | content wrapped in delimiter tags, placed in the charter      |
| order                                                   | compile | synthesized from source position                              |
| `guard`                                                 | prompt  | carried verbatim; the LLM judges the statement                |
| `until`, `each`, `carry`, `resume`, `limit`, `overflow` | prompt  | carried verbatim; the control plane and LLM read them         |
| `halt`                                                  | prompt  | carried verbatim; terminates after the step                   |
| `spawn`                                                 | prompt  | carried verbatim; the interpreter renders                     |
| step `prompt`                                           | prompt  | jit per non-inline step, sealed per inline step               |

Blindness is preserved by construction: the charter carries the map — names, guards, levers, order — and never a non-inline prompt. Those compile to jit step prompts keyed by flat name and serve one leap at a time.

## Prose, references, and order

- Prose is raw. Quoted strings for one line, heredocs for prose; no interpolation, no slots, no includes. The compiler never substitutes anything inside a prompt string. A prompt that mentions another step's name is prose, not a reference — the compiler does not read prompt bodies.
- Heredocs open with `<<TAG` and close with the tag alone on its line. Content dedents to the closing tag's column; a content line indented less than the tag is a lexical error.
- References are the only expression: bare for module-local symbols, qualified for imports. A reference places; it never computes.
- Position is order. The source drops the `order` attribute — the grammar's lever existed to make sequence machine-readable in prose-embedded XML, and a structured file makes sequence unambiguous by construction. The compiler synthesizes per-level `order` in the compiled `<workflow>` map, so the runtime contract and the probes' `covers` addresses (`3`, `4.overflow`) keep working unchanged.

## The flat symbol table

One table per module, built from the merged `*.qtm` files and resolved imports:

| Symbol                                | Scope                | Notes                                        |
| ------------------------------------- | -------------------- | -------------------------------------------- |
| `workflow`                            | module               | label equals module name                     |
| `step`, `cycle`, `condition`, `block` | module, flat, unique | references bind by bare or qualified name    |
| `param`                               | its workflow         | matched by name from conditions              |
| import alias                          | module               | prefixes references                          |
| `when`, `default`                     | anonymous            | branch slots inside a condition, not symbols |

- Hover on a reference shows the declaration's kind, levers, and prompt first line.
- Go-to-definition crosses files and imports; rename updates the declaration and every reference. Renaming a workflow renames the module — file or directory — in the same edit.
- Find-references is the reverse index of the same table.
- Flat uniqueness is what the step-name lookup already demands: jit prompts serve by name, so two steps named alike in one module is a compile error, not a shadowing rule.

## Static diagnostics

Errors, with their messages — the messages are the product:

| Diagnostic                                                                                                                                            | Fires when              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `step "ingest" declared twice — review.qtm:3 and steps.qtm:14`                                                                                        | duplicate flat symbol   |
| `flow references 'escalaate' — no declaration with that name (nearest: 'escalate-unreadable')`                                                        | unresolved reference    |
| `condition 'classify': 'guard' and 'param' are mutually exclusive — a condition guards, selects, or matches; pick one form`                           | form purity             |
| `condition 'classify': the selecting form requires a default branch — no guard means no skip path`                                                    | missing default         |
| `condition 'route': matches on param 'mode' — workflow 'code' declares no param 'mode'`                                                               | undeclared match target |
| `condition 'route': match "docs" appears twice — exact values are unique per condition`                                                               | duplicate match         |
| `workflow 'code': param 'mode' is required — condition 'route' matches on it; pass mode at leap or declare a default`                                 | required param absent   |
| `param 'mode': value 'api' is not one of values ["docs", "code"]`                                                                                     | closed set violated     |
| `condition 'route': mode='api' matches no when and there is no default — add a when, add a default, or declare an empty default to skip deliberately` | no-match, no-default    |
| `condition 'route': value 'api' of param 'mode' is unmatched and no default exists — add a when or a default`                                         | static coverage gap     |
| `cycle 'inner' cannot nest in cycle 'outer' — via reference at flow[2]; write one arc per document, joined by carry`                                  | cycle nesting           |
| `cycle 'watch': 'until' is required when 'each' is absent — otherwise only limit closes it`                                                           | cycle form              |
| `cycle 'watch': 'overflow' fires at 'limit' — declare limit or drop overflow`                                                                         | overflow without limit  |
| `workflow 'review' in module code.qtm: the label must match the module name — rename the label or the module`                                         | label drift             |
| `import cycle detected: code -> shared -> code`                                                                                                       | import cycle            |
| `import 'shared': source '../../elsewhere' leaves the workflow root — imports resolve within the winning root`                                        | root escape             |
| `import 'shared': no module at ../shared (tried ../shared and ../shared.qtm)`                                                                         | missing source          |
| `step 'ingest': heredoc opened with <<PROSE at line 8 never closes`                                                                                   | unterminated heredoc    |
| `step 'ingest': 'prompt' is required — jit steps serve it at their leap, inline steps seal it into the charter`                                       | missing prompt          |
| `cycle 'audit': 'limit' is a number — got "20" (drop the quotes)`                                                                                     | value type              |
| `workflow 'code': 'kind' is "agent" or "inline" — got "agnt" (nearest: "agent")`                                                                      | enum                    |
| `workflow 'code': 'step' is not valid here — steps live in flow, or at module top level for sharing`                                                  | misplaced block         |

Warnings:

| Diagnostic                                                                           | Fires when                  |
| ------------------------------------------------------------------------------------ | --------------------------- |
| `step 'escalate' is declared but never referenced — remove it or reference it`       | dead declaration            |
| `condition 'route': default is unreachable — every value of param 'mode' is matched` | total coverage with default |
| `param 'mode' is declared but no condition matches on it`                            | unused param                |

## Outside the language

- `cmds.toml` keeps its own contract: read-time resolution, absolute `_cmds/` paths, hints the flying LLM resolves, warn-and-never-drop. The compiler does not consume it. A step rename should carry its cmds headers along — that is tooling on the symbol table, not a language rule.
- Probes stay flight-invisible by extension and `_` prefix, exactly as landed. Their `covers` addresses target the compiled map's order numbers, which the compiler synthesizes; covers-by-name against the flat symbol table is a natural follow-up, and probes' own design owns that call.
- Guard meaning, cycle closure, carry semantics, `spawn` rendering: prompt time, interpreter territory. The language carries them; it never interprets them.
- Deterministic execution, Nunjucks compatibility, and expression evaluation stay non-goals, honored by the grammar itself: literal values and references are all a condition or argument can hold.

## Open questions

- `spawn` placement is specified on `step` only because the prompt-time list names it alongside `halt`; its interpreter contract may want it on cycles or the workflow. The argument slot exists either way; placement is revisited when the interpreter design lands.
- The leap call shape for passing params (`leap({ workflow: { name, routine, params: { mode: "docs" } } })`?) is the engine's surface; the language only fixes what the declaration must carry.
- Conventional block names (`persona`, `objective`, `forbidden`) lean on the charter template's fixed slots. If the template changes, the convention follows; the language only commits to generic named blocks.
- Heredoc dedent rules are borrowed from HCL's indented form; a compiler implementation may find edge cases (tabs, ragged lines) that need one more lexical rule.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar, its levers, and the unified example
- `docs/261215-02-cmds-tools-dir/01-install-first-design.md`, `03-cmds-tables-design.md`, `04-cmds-config-paths-design.md` — installed-root resolution, cmds table shapes, read-time resolution
- `docs/261214-02-loop-eval/03-design-run-3.md` — probes, `_`-invisibility, covers addresses, the flight contract
- Worked example: `docs/261222-01-qtm-dsl/reports/02-language-design-example/review.qtm`
