# okf/compiler — worked example

The `okf/compiler` workflow converted to the proposed `.qtm` source format, with the prompts it renders to and the derived graph.

## Files

| File                        | Role                                                                                                        |
| --------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `okf/compiler.qtm`          | The source document — the whole workflow in one file. Identity, policy, params, flow, and every step body.  |
| `rendered/charter.md`       | What `leap {name: okf/compiler}` returns: params advertised, dynamic bodies elided, inline bodies sealed.   |
| `rendered/steps/compile.md` | What `leap {name: okf/compiler, step: compile}` returns: envelope, params echoed, body with facts resolved. |
| `rendered/steps/index.md`   | A second dynamic step page — code fences pass through, facts resolve.                                       |
| `graph.yaml`                | The derived, structure-only projection: nodes, levers, containment, call edges, params. Never hand-edited.  |

## Assumptions in the renders

- Facts resolve per connection. These renders assume the repo defaults: `{{ okf }}` → `.okfs`, `{{ adrs }}` → `docs`.
- `folder` shows an illustrative value (`docs/261217-01-record-doc-claiming`) to demonstrate the params echo; the value comes from the `leap` call's `params`.
- The remaining step pages (`reroute`, `curator`, `log`, `report`) render identically to `compile.md` and `index.md`: envelope plus body.

## What to compare against the corpus

| Check                  | Corpus                                                           | Example                                                              |
| ---------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------- |
| flow skeleton          | `.agents/quantm/workflows/okf/compiler/charter.njk` `<workflow>` | `rendered/charter.md` `<workflow>` — same levers, same inline bodies |
| compile body           | `.agents/quantm/workflows/okf/compiler/steps/compile.njk`        | `rendered/steps/compile.md` body — verbatim, `{{ okf }}` resolved    |
| fan-out and specs call | prose in `steps/compile.njk`                                     | `<call>` edges in the source, declared in the graph                  |
| settle cycle           | `charter.njk` cycle attributes                                   | identical — the grammar is unchanged                                 |
