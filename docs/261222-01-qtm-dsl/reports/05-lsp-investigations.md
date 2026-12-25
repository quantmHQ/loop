---
title: 'qtm DSL — LSP extract'
description: 'LSP/tooling-facing material extracted from 03-consolidated-revised.md'
---

# qtm DSL — LSP extract

Extracted from [03-consolidated-revised.md](03-consolidated-revised.md).

## Symbol model

- A module is one `.qtm` file or a directory of `*.qtm` files with one flat namespace.
- Module-level names are unique across declaration kinds.
- `"name"` binds a declaration. A bare name references it.
- A reference resolves to a declaration of the expected kind.
- Imports are selective and relative: selected symbols enter module scope, collisions are errors, and the import graph is acyclic.

```qtm
step "ingest" {
  Gather the diff and the target specification.
}

step ingest
```

```qtm
import "./shared" {
  block "persona"
  step "ingest"
}
```

## Tooling surface

The flat declaration model is the tooling surface.

| Need                          | DSL property                                                                                                                  |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Hover / preview               | A symbol resolves to one declaration with kind, attributes, and body                                                          |
| Go-to-definition / references | Bare references point to quoted declarations; imports are explicit edges                                                      |
| Rename                        | Renaming a declaration updates references through the symbol table                                                            |
| Completion                    | Position expects a kind (`step`/`condition`/`cycle`/`block`); `match` keys come from declared params                          |
| GUI composition               | Each construct is a typed node with named fields and ordered child references; no prose parsing is required to draw the graph |
| JIT loading                   | Default step bodies are separate emitted prompts addressed by step name                                                       |

## Diagnostic exposure

Diagnostic codes: [04-compiler-investigations.md](04-compiler-investigations.md).

| LSP feature                   | Behavior                                                                                                                                                    |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Diagnostics                   | Publish each compiler diagnostic at the source span; use `warning`/`error` severity; keep the code stable (`duplicate-name`, `undefined-reference`, etc.).  |
| Hover                         | Show kind, name, attributes, and body summary; on a diagnostic, show the remedy text.                                                                       |
| Go-to-definition / references | Resolve from the same symbol table used for `undefined-reference` and `wrong-kind` checks.                                                                  |
| Rename                        | Apply declaration + all reference edits; reject or warn on collisions that would produce `duplicate-name`.                                                  |
| Completion                    | Offer in-scope symbols by expected kind; offer declared param names/values in `match` positions to prevent `match-unknown-param` and `match-invalid-value`. |
| Quick fix                     | Offer mechanical fixes only when the remedy is unambiguous (declare missing symbol, remove unused declaration, fix import path, add `default` arm).         |
| Code actions / preview        | Provide compile preview for a selected param assignment; surface `unmatched-param` before flight.                                                           |

## Addressing and validation

- `cmds` step keys are validated against declared step names.
- Probe coverage can address symbol paths (`lint-docs.halt`, `audit-files.overflow`) instead of numeric order addresses.
- Position is order. Source carries no `order` attribute; emitted order is derived per container.

| Rule                                                                 | Severity |
| -------------------------------------------------------------------- | -------- |
| Declaration name unique within module across kinds                   | Error    |
| Reference resolves to expected kind                                  | Error    |
| Import target resolves; import graph acyclic; selected symbol exists | Error    |
| `match` key names a declared param; value is in param domain         | Error    |
| `spawn.target` resolves to a workflow                                | Error    |
| Cmds step key names a declared step                                  | Error    |
| Dead declaration never referenced                                    | Warning  |

## Rationale (LSP-relevant)

| Decision                            | Source                                                                                                                                                                                         | Reason                                                      |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Quoted name binds, bare name refers | [02-language-design.md](03-improved/02-language-design.md)                                                                                                                                     | Bind/use is lexical; rename and reference lookup are direct |
| Position is order                   | [03-prompt-engineering-token-economics.md](03-improved/03-prompt-engineering-token-economics.md), [05-maintainability.md](03-improved/05-maintainability.md), [06-dx.md](03-improved/06-dx.md) | Removes manual renumbering drift                            |
| Selective imports                   | [02-language-design.md](03-improved/02-language-design.md), [04-distributed-systems.md](03-improved/04-distributed-systems.md)                                                                 | Makes dependencies visible and checkable                    |
| `halt` is a placement lever         | [02-language-design.md](03-improved/02-language-design.md), [06-dx.md](03-improved/06-dx.md)                                                                                                   | Shared steps remain reusable                                |
