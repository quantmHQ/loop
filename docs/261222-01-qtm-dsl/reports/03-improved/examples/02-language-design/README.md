# Worked example — the `.qtm` language

The control grammar's unified example (`docs/261210-01-control-grammer/01-spec.md`, §Unified Example), authored as one `.qtm` module and compiled.

- `code-review.qtm` — the source module. The control map and every step prompt are the grammar's example, verbatim. The workflow wrapper (name, `description`, `mode`) is the minimum the language requires; the grammar's example carries none.
- `compiled/charter.md` — the charter prompt the compiler emits: the `<workflow>` map with `order` synthesized from declaration position. The module declares no blocks, so no block regions precede the map. Dynamic steps carry their name only; inline steps carry sealed bodies.
- `compiled/steps/*.md` — the just-in-time prompts, one per dynamic step, keyed by name: `ingest`, `index-targets`, `inspect-file`, `draft-remediation`.
- `compiled/launch.json` — the MCP launch metadata generated from the boundary declarations: `kind`, `description`, `params`.

Mapping notes:

- `inline = true` steps (`lint-docs`, `escalate-unreadable`, `record-finding`, `publish`) seal their bodies into the charter; the rest load just-in-time — the charter's `<step>` entries self-close, and the compiler guarantees each name resolves to a JIT prompt (`error[missing-body]` otherwise, never a silent fallback).
- The two condition forms appear exactly once each: the selecting form at order 2 (`when guard` + `default`), the guarding form inside the cycle and at order 4.
- The cycle carries its levers verbatim — `each`, `until`, `carry`, `limit`, `overflow` — with `limit` the only literal.
- The renderer's exact conventions are out of scope; the charter region uses the control grammar's own XML form.
