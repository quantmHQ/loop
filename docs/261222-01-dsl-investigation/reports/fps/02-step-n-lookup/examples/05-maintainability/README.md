# okf/compiler, translated

The live `okf/compiler` workflow (`.agents/quantm/workflows/okf/compiler/`), rendered into the authoring form the maintainability report proposes (`../../05-maintainability.md`). Candidate syntax, illustrative, not normative — the report defers the element-form versus indented-form decision to the expressiveness lens; this example uses the element form because it is the smaller step from today's grammar.

## File map

| Live corpus         | Translated         | Change                                       |
| ------------------- | ------------------ | -------------------------------------------- |
| `charter.njk`       | `charter.qtm`      | declarations added; graph and prose verbatim |
| `steps/compile.njk` | `steps/compile.md` | renamed; bytes identical                     |
| `steps/reroute.njk` | `steps/reroute.md` | renamed; bytes identical                     |
| `steps/curator.njk` | `steps/curator.md` | renamed; bytes identical                     |
| `steps/index.njk`   | `steps/index.md`   | renamed; bytes identical                     |
| `steps/log.njk`     | `steps/log.md`     | renamed; bytes identical                     |
| `steps/report.njk`  | `steps/report.md`  | renamed; bytes identical                     |

The six payload pages are byte-identical to the corpus (`diff`-verified); only the extension moves. The charter's instruction prose is word-for-word; the one structural touch is wrapping the bare opening lines in `<identity>`, which the pages discipline already demands and the live charter drifts from.

## What changed

| Declaration                               | Replaces                                      | Effect                                                         |
| ----------------------------------------- | --------------------------------------------- | -------------------------------------------------------------- |
| `<description>`                           | frontmatter key                               | same content, now an element                                   |
| `<kind>agent</kind>`                      | implicit default                              | the implicit becomes declared                                  |
| `<uses>okf</uses>`                        | nothing — invisible until a page body renders | the fact dependency is visible at scan and checkable at render |
| `about` on every step                     | nothing — steps unsearchable                  | `loops` can index steps with one-line snippets                 |
| `<spawn>` children on steps               | prose-only commissions                        | the cross-workflow call graph is machine-visible               |
| validated `name` ↔ `steps/<name>.md` join | runtime `not_found`                           | missing or orphan page is a diagnostic                         |

What did not change: the control grammar's element names, attributes, and charter-language values (`until`, `carry`, `resume`, `overflow`, guards) carry over verbatim from the spec's grammar; inline step bodies stay in the charter; dynamic step payloads stay in `steps/`; the `{{ okf }}` slots keep their surface syntax — a bounded substitution resolved from `<uses>`, no longer a Nunjucks expression over an implicit context.

The manifest is element-shaped, not XML-conformant. Body prose keeps the corpus's angle-bracket placeholders (`<folder>`, `<page path>`) inside backticks, so a general XML parser rejects `charter.qtm` (verified: `ElementTree` fails at line 28, the `<folder>` placeholder inside `classify`'s body). The parser is the engine's grammar parser over the closed element set — the same lenience the corpus's XML-in-markdown blocks already assume; the closed set is what keeps that lenience safe.

`okf/compiler` uses zero template control flow — the charter is fully static and the step pages carry only `{{ okf }}` slots — so this translation retires Nunjucks here completely.

## What the spawn edges declare

| Step     | Edge           | Attributes                                                                    |
| -------- | -------------- | ----------------------------------------------------------------------------- |
| classify | `okf/classify` | none                                                                          |
| compile  | `okf/distill`  | `params="lens=domain"`, `each="once per leaf path"`                           |
| compile  | `okf/distill`  | `params="lens=concept"`, `each="once per concept"`                            |
| compile  | `okf/specs`    | `when="the classification carries spec actions"`                              |
| reroute  | `okf/distill`  | `params="lens=concept"`, `when="the target is a slug under ## Concepts"`      |
| reroute  | `okf/distill`  | `params="lens=domain"`, `when="the target is under a domain heading"`         |
| route    | `okf/distill`  | `params="mode=fix"`, `each="once per failing page"`                           |
| check    | `okf/lint`     | `each="once per page listed as created or updated in the specialist reports"` |
| recheck  | `okf/lint`     | `each="once per fixed page"`                                                  |

`params` on an edge is a value the caller passes; the engine can type-check it against the callee's declared domain — `lens=domain` against `okf/distill`'s declared `lens: domain | concept`. That check is impossible today: the values live inside prose bullets.

## Where the translation stops

- Dynamic-target routing stays prose. `steps/compile.md` commissions "the matching workflow per slug" for removed and discovered routing — the target is chosen by judgment at run time, not a static address. No `<spawn>` can declare it; the boundary is honest: declarations capture the static graph, prose keeps dynamic routing.
- Session-resume protocol stays prose. `recheck` resumes an existing lint session; that is protocol between steps, not a property of the edge.
- Open question the example surfaces: the fan-out list in `steps/compile.md` still spells the spawn addresses the manifest now declares. Either the render suppresses the declared address from the delivered page (single home, engine-owned) or the author trims the page to protocol only (payload-owned). Undecided; the duplication is bounded to the address, never the protocol.

## Resolution

`charter.qtm` sits where `charter.njk` sits. The walk's extension priority (`.qtm` over `.md` over `.njk`) and `seek()`'s base-name match resolve it with no engine change; during migration both files can coexist with the `.qtm` winning, and the `.njk` is deleted at cutover.

## Scope honesty

What this example does not exercise: `okf/compiler` declares no params of its own, no cmds, no probes, no variants. The param machinery appears only on the edges above. The full declaration surface — param domains with generated recovery, `cmds`/`probes` references, variant selection replacing `if/elif` — needs a param-carrying workflow such as `okf/distill`; translating that one is the natural next example.
