# Worked example: `okf/compiler` in the proposed authoring format

`compiler.qtm` is the `okf/compiler` workflow translated into the authoring format proposed in `../04-distributed-systems.md`. The live source is `.agents/quantm/workflows/okf/compiler/` — one `charter.njk` and six `steps/*.njk`. The syntax here is the report's proposed shape, not a settled grammar.

In the live tree the translation would sit at `.agents/quantm/workflows/okf/compiler/compiler.qtm`; the seven files it replaces retire at cutover.

## How to read the file

Four sections, in the order the compiler consumes them:

| Section                            | Carries                                                         | Emission                               |
| ---------------------------------- | --------------------------------------------------------------- | -------------------------------------- |
| Header (`workflow`, `description`) | Identity and the one-line description                           | The charter page's frontmatter         |
| `charter`                          | Prose, verbatim — the opening lines, `<forbidden>`, `<mission>` | The charter page's body above the flow |
| `flow`                             | The routing table — eleven steps, one cycle, two conditions     | The charter page's `<workflow>` XML    |
| `pages`                            | The six dynamic steps' instruction bodies, verbatim             | One page per step, leapt on demand     |

The layout mirrors the delivery protocol: the map is in `flow`, the payloads are in `pages`, and the two never mix. Inline bodies — the five steps sealed into the charter — sit directly under their `step` line, indented; dynamic steps have no body in the flow, only a page block later.

The constructs this file exercises:

| Construct                                                                    | Meaning                                                                             |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `step name(order)`                                                           | Dynamic step — the body lives in `pages`, fetched on leap                           |
| `step name(order, inline)`                                                   | Sealed step — the indented body below the line is the whole instruction             |
| `cycle name(order)` with `until` / `carry` / `resume` / `limit` / `overflow` | Guarded repetition; the compiler reads these as index data                          |
| `condition(order)` with `guard:`                                             | Guarding form — children run when the statement holds, otherwise the flow passes by |
| `condition(order)` with `when:` / `default:`                                 | Selecting form — first true guard runs its branch, otherwise `default`              |
| `{{ okf }}`                                                                  | Engine-fact slot — substituted at serve, extracted by the compiler into the index   |

Page bodies are verbatim: a block is de-indented by its own indentation and delivered otherwise untouched, fenced blocks included. The compiler emits the `flow` back into the `<workflow>` XML house style the corpus serves today, so the charter page and step pages a worker leaps are unchanged in form.

## What the translation changed

| Live corpus                                                                          | In `compiler.qtm`         |
| ------------------------------------------------------------------------------------ | ------------------------- |
| `charter.njk` — frontmatter, opening prose, `<forbidden>`, `<mission>`, `<workflow>` | Header, `charter`, `flow` |
| `steps/compile.njk`                                                                  | `pages` → `compile`       |
| `steps/reroute.njk`                                                                  | `pages` → `reroute`       |
| `steps/index.njk`                                                                    | `pages` → `index`         |
| `steps/curator.njk`                                                                  | `pages` → `curator`       |
| `steps/log.njk`                                                                      | `pages` → `log`           |
| `steps/report.njk`                                                                   | `pages` → `report`        |

Seven files become one. No prose line was rewritten; the slot counts verify the transcription — twelve `{{ okf }}` in the live six steps, twelve in the translation (compile 4, reroute 2, index 4, curator 1, log 1, report 0).

## What the compiler gains from this file

- The two condition forms are validated by construction: a `condition` carrying both `guard:` and `when:` fails compile — the grammar's "never mix them" rule becomes a gate instead of a discipline.
- The `settle` cycle's bindings become index data: the catalog records that `route`, `check`, and `recheck` fly inside a bounded cycle — `limit: 3`, a named overflow — with the carry and resume contracts as their ambient state.
- The twelve `{{ okf }}` slots extract into the index entries, so the engine knows which pages consume which engine fact.
- `okf/compiler` declares no params — and the engine can now answer that, where before the question had no answer at all.

## References

- `../04-distributed-systems.md` — the design this file instantiates
- `.agents/quantm/workflows/okf/compiler/` — the live source
