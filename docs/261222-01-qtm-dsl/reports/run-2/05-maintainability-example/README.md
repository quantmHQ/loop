# code-review — worked example

The control grammar's unified example (`docs/261210-01-control-grammer/01-spec.md`), ported whole into one `.qtm` module. No workflow content is added or removed; the two structural additions — the workflow boundary and reference-list composition — are the language's own requirements.

## Layout

| Path                        | What it is                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `file-form/code-review.qtm` | the module as a single file                                                                                   |
| `dir-form/code-review/`     | the same module as a directory — one namespace, no intra-module imports, any valid split compiles identically |
| `compiled/`                 | the compiler's output for either form: charter, JIT step prompts, launch metadata                             |

A workflows tree holds one form, not both. Both appear here to demonstrate the equivalence; `compiled/` is the output of either.

## What to notice

- The map is the `flow` list; order is list position. There is no `order` attribute in source and no renumbering on insert.
- Step bodies live in their declarations. `inline = true` seals the body into the charter; the other four steps route to JIT prompts keyed by step name.
- The compiled charter carries the control map only — non-inline steps are bodyless, so no instruction text reaches the flying agent before its turn.
- `compiled/` is one rendering. The exact delimiter and tag syntax is the compiler's; the structure — sections, wrapped blocks, the `<workflow>` map — is the contract.
- No blocks, params, imports, or `match` conditions appear here because the unified example has none. The design report carries their syntax.

## Compiled output

- `charter.md` — the `<workflow>` control map; `order` attributes derived from list positions; inline step bodies sealed in, non-inline steps bodyless.
- `steps/` — one JIT prompt per non-inline step: `ingest`, `index-targets`, `inspect-file`, `draft-remediation`. Each file is the declared body, nothing else.
- `launch.json` — kind, description, params. This workflow takes no params; a leap that passes any fails the compile.
