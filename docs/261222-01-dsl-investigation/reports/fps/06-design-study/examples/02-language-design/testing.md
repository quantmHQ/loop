# How compiler.qtm Is Tested

The workflow's tests are the `probe` blocks inside `compiler.qtm`. Testing runs in three layers; each layer is cheaper than the one below it, and each failure mode it catches never reaches the next layer.

## Check — parse and diagnostics

The first layer runs on every save, costs nothing, and flies nothing.

For `compiler.qtm` as written, check passes silently: the declaration `workflow okf/compiler` matches the file's path under `workflows/`, step names are unique, orders run 1 through 9 with no gap, the settle cycle nests conditions but no cycle, the selecting condition carries both `when` and `default`, and no `{{ … }}` reference appears outside declared facts.

What check would have caught, on real edits to this file:

| Broken edit                                             | Diagnostic                                                                                                   |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| rename the file to `compile.qtm`, leave the declaration | `file workflows/okf/compile.qtm declares 'okf/compiler' — path and declaration must match.`                  |
| delete `step aggregate` after a bad merge               | `orders 1, 2, 3, 4, 6, 7, 8, 9 in flow 'default' — gap before 6. Renumber or add the missing step.`          |
| paste the settle cycle inside a future outer cycle      | `cycle 'settle' inside cycle 'outer' at 96:3 — cycles must not nest. Split the repetition or guard it.`      |
| typo `{{ okff }}` in the index step                     | `step 'index' references '{{ okff }}' — not a declared param or engine fact (okf, adrs). Did you mean: okf?` |
| remove the `default` branch from the settle condition   | `condition at 84:3 has 'when' branches and no 'default'. Add one, or use the guarding form.`                 |

Under the current format none of these edits fail anywhere. The typo ships; the charter renders with a hole; the flight drifts.

## Build — the render matrix

The second layer renders every prompt the workflow can deliver, under every combination of enum params, and asserts each render is clean. No LLM is involved.

`compiler.qtm` declares no params, so its matrix is one combination: the charter render (`rendered/charter.md`) plus nine step renders. The compiler asserts two things per render: every `{{ … }}` reference resolved, and every dynamic step body is absent from the charter while present at its own render. The last assertion is the projection probe — the guard that the just-in-time invariant moved from the filesystem into the compiler holds.

The non-trivial matrix in the corpus is `okf/distill`, which declares `param lens (domain | concept) required`. Build renders both combinations and checks the identity section under each:

```text
lens = domain   →  You are the okf domain distiller. The work item carries the record
                   folder path, the target leaf, its routed documents, and its slice
                   of the classification.
lens = concept  →  You are the okf concept distiller. The work item carries the record
                   folder path, the concept slug, its routed documents, and its slice
                   of the classification.
```

Today this selection is a Nunjucks `{% if lens == 'domain' %}` line, and a flight that forgets the param flies a charter with an empty identity clause and no failure anywhere. Under the grammar, the same mistake dies at the leap boundary:

```text
leap okf/distill without 'lens' — required. Values: domain, concept.
```

## Test — the probe flights

The third layer is expensive: one paid session per probe. It flies through `core/eval`, whose own flow is unchanged.

`compiler.qtm` carries two probes. Neither exists in the live corpus — `okf/compiler` has no `probes.yaml` today; these demonstrate the proposed story.

### The flight path

`core/eval` is commissioned with the loop under evaluation. Its validate step confirms the loop and calls `leap({ probes: { name: 'okf', routine: 'compiler' } })`, which now reads the parsed probe blocks and returns them in the same shape the YAML did:

```text
clean-compile: compile the record folder docs/261210-01-control-grammer into the wiki
removed-ledger: compile the record folder 261218-04-removed-slug into the wiki
```

The default branch of its condition runs the probes cycle — `each` probe, one flight per round, the ledger collected as carry. Before anything launches, the bill is stated: every flight is a fresh paid session.

For each probe, the fly step:

1. Materializes the fixture, if the probe carries one. `removed-ledger` names `fixtures/removed-ledger` — a prepared workspace holding an `.okfs` store with `removed.md` present and a `261218-04-removed-slug` record folder. The copy is the harness's job; the flight never sees the fixture's name or the probe's existence.
2. Launches the flight with the loop name and the request unchanged, in the loop's own session, keeping the session it returns.

The flight itself is an ordinary `okf/compiler` run: it leaps the charter, flies classify, compiles, settles, and reports — blind to the fact that it is being evaluated.

### The expectations

After the flight lands, the report step answers each `expect` from the record — the harness's session ledger and the fixture's resulting state. Marked met, unmet, or unobservable; the reader reports record-grounded fact and never judges quality:

| Probe          | Expectation                                                  | Where it is answered                                                                                 |
| -------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| clean-compile  | the report names the record folder compiled                  | the flight's final report, in the session record                                                     |
| clean-compile  | the log gains one entry under `# Compilation Log`            | the fixture workspace's `log.md`, before vs after                                                    |
| removed-ledger | `removed.md` is deleted after routing                        | the fixture workspace's `.okfs` tree                                                                 |
| removed-ledger | each source-slug heading in `removed.md` routed exactly once | the flight's compile step output in the record, mapped against the fixture's pre-flight `removed.md` |

An unmet expectation is a finding for the workflow author, not a judgment of the flight. `the log gains one entry` failing means either the log step's instruction is gameable or the compile route skipped — both are charter defects, and the report's observations section says which.

### The report

The eval report keeps the structure `core/eval` already produces — per-step time, tokens, agonizing, path flown, observed failures — and gains one block per probe: the request as flown, the expectations with their verdicts, and the fixture named. A first flight with no earlier record for this loop, harness, and model combination closes with `baseline recorded.`

## What the three layers buy together

| Failure                                                 | Caught at | Cost             |
| ------------------------------------------------------- | --------- | ---------------- |
| typo'd reference, broken flow, missing default          | check     | free             |
| missing param, projection leak, empty render            | build     | milliseconds     |
| gameable instruction, skipped ledger drain, routing bug | test      | one paid session |

The layers are the argument for the grammar: the same workflow, written as `charter.njk` plus six step templates plus nothing else, cannot be checked, cannot be matrix-built, and cannot be flown against named expectations, because there is no declaration for any tool to read. The grammar adds exactly one thing to the workflow — a machine-readable shape — and the whole pipeline falls out of it.
