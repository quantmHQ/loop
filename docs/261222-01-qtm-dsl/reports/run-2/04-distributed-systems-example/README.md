# The worked example

`review.qtm` is ADR-261210-01's unified example, re-authored as one `.qtm` module. `dist/` is what the compiler emits for `(module=review, workflow=review, params=none)`. No content beyond the unified example is authored; the two constructed values and the elisions are marked below.

## Files

| File               | Role                                                                             |
| ------------------ | -------------------------------------------------------------------------------- |
| `review.qtm`       | the module — control map and step instructions in one file                       |
| `dist/charter.md`  | compiled charter — skeleton blocks, delimiter-wrapped, plus the `<workflow>` map |
| `dist/steps/*.md`  | JIT step prompts — one page per non-inline step, keyed by name                   |
| `dist/launch.toml` | launch metadata — kind, description, params                                      |

Non-inline steps (`ingest`, `index-targets`, `inspect-file`, `draft-remediation`) compile to JIT pages; their bodies are absent from the charter map. Inline steps (`lint-docs`, `escalate-unreadable`, `record-finding`, `publish`) compile into the map verbatim. The engine serves a JIT page only at that step's leap — the charter carries the map, not the instructions.

## Translation rules

- Step, cycle, and condition levers carry over verbatim: `inline`, `halt`, `each`, `until`, `carry`, `limit`, `overflow`, `guard`, `order`.
- `order` sits on the reference (the map entry); `inline` and `halt` sit on the declaration. The node/edge split — position is per-site, identity is per-symbol.
- Anonymous conditions gain names (`diff-kind`, `unreadable`, `has-findings`) — the flat symbol table requires them. The compiled map drops the names; the grammar's `<condition>` tags were and remain anonymous.
- The cycle's name (`audit-files`) comes from the source, which already carried it.
- `condition "unreadable"` is declared flat and referenced from inside the cycle — the module demonstrating a shared, named condition, the construct the grammar allows and lexical charters could not reuse.

## Fidelity notes

- Chatter promoted to instruction. In the source, non-inline step bodies were discarded at runtime and the real instructions lived in `steps/*.md`. The module has one body per step — the declaration is the instruction. The unified example's body text is the only text the source provides, so it is promoted from discarded chatter to the JIT page content (`dist/steps/ingest.md` carries what the source's chatter said). This is the one semantic change the translation performs, and it is forced by the format: the DSL has no chatter slot.
- `kind` and `description` are constructed. The unified example declares no launch metadata; the values are chosen to demonstrate the boundary and are the example's only authored surface beyond the source.
- `persona`, `forbidden`, and `objective` are elided. The unified example carries none; the charter skeleton requires the slots, so the module declares the blocks with absence markers rather than invented prose.
- No `match` appears. The unified example has no params, so the compile-selecting condition form has no faithful use here — the report's `condition "posture"` snippet demonstrates it.

## The round-trip check

`dist/charter.md`'s `<workflow>` block is the unified example's XML with one difference: non-inline step bodies are absent (compiled out) instead of present-but-discarded. The map — names, orders, guards, levers, nesting — is identical. The DSL is an authoring-side change; the flight-visible protocol is the control grammar's, preserved.
