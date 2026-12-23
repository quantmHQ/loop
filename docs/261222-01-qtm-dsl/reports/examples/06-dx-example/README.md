# The worked example — the control grammar's unified example in .qtm

Everything here derives from one source: the unified `<workflow>` example in `docs/261210-01-control-grammer/01-spec.md`. No step, lever, guard, or body is invented; the two `kind`/`description` attributes are the module author's metadata added for the launch surface.

## File map

| path                                                       | what it is                                                                                                              |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `review.qtm`                                               | the unified example as a single-file module — steps declared in place, closest to the XML original's reading experience |
| `review/workflow.qtm` + `review/steps.qtm`                 | the same module in directory spelling — control map with references (empty braces), step declarations apart             |
| `review-mode.qtm`                                          | a variant: the docs/code fork lifted from a prompt-time `guard` to a compile-time `match` on a declared `param`         |
| `compiled/review/`                                         | compiler output for `review.qtm` — the flight's actual artifacts                                                        |
| `compiled/review-mode-docs/`, `compiled/review-mode-code/` | compiler output for `review-mode.qtm` under `mode = "docs"` and `mode = "code"`                                         |

`review.qtm` and `review/` are alternative spellings of one module — in a real workflows root you would have one or the other, never both.

## The proof

`compiled/review/charter.md`'s `<workflow>` block reproduces the unified example. Two differences, both deliberate:

- `<step name="ingest" order="1"/>` is self-closing — the body compiles to `steps/ingest.md`, served at activation. The original's `<step>` body was discarded at runtime by rule; the compiled form has no discarded body, because there is no second source to discard.
- The map is byte-stable under the directory spelling: `review/` compiles identically to `review.qtm`. Placement is position; content is declaration; the two never couple.

## Emission rules visible here

- Prose compiles verbatim after indent-strip: `steps/ingest.md` is the heredoc's post-strip text, nothing added.
- Order derives from position and is emitted per the engine's contract; the source never numbers anything.
- Prompt-time constructs survive: guards, `halt`, cycle levers compile to the grammar's XML unchanged.
- `compiled/review-mode-code/` shows the fold: the `match` condition is gone, the default arm's `index-targets` sits at order 2, and the losing arm's `lint-docs` never compiles — no step file, no map entry.
- `compiled/review-mode-docs/` shows halt discipline: `lint-docs` halts at order 2, and the flow after it is still emitted. The compiler resolves `match`; it does not reason about `halt` — halt is the flight's authority, so the map stays complete. The steps after the halt keep their JIT files: every non-inline step in the compiled map has one, or the engine's loud-missing-instruction rule would fire on a map entry that never loads.
- Each compiled tree is self-consistent — the engine's fail-loudly loading finds a prompt behind every non-inline map entry.

## The variant's trade

`review.qtm` lets the flying LLM judge the fork: `guard = "the diff only touches documentation"`. `review-mode.qtm` moves that judgment to the caller: `param "mode" { values = ["docs", "code"] }`. The guard's checkable statement becomes a declared domain that hover, completion, and `loops` metadata all serve. Which side should hold the knowledge — the flight reading the diff, or the caller declaring intent — is a per-workflow decision; the format carries either, and the two condition forms never mix.

## Reading it as an editor user

- hover on `until` in either source: the closure-authority rule from the grammar, not a doc search
- hover on `step "ingest" {}` in `review/workflow.qtm`: `→ declaration at steps.qtm:5`
- rename `inspect-file`: one declaration, two reference sites, the compiled tree regenerates
- preview `review-mode.qtm` with `mode = "docs"`: `compiled/review-mode-docs/`, byte-true, span-linked back
