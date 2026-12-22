# How okf/compiler Is Tested

The testing story for the proposed format, walked against `compiler.qtm` in this directory. Three layers, ordered by cost. The pyramid: everything layer 0 catches is free and automatic; layer 1 is free and written down; layer 2 is paid and deliberate.

| Layer                  | What                                                | Cost                | Catches                                     |
| ---------------------- | --------------------------------------------------- | ------------------- | ------------------------------------------- |
| 0 — validation         | parse + lint on every `leap`, `loops`, and test run | free, automatic     | malformed structure, broken references      |
| 1 — inline tests       | `test` blocks asserting on rendered artifacts       | free, deterministic | render regressions the machine cannot infer |
| 2 — probes and flights | `probe` blocks flown by `core/eval`                 | paid sessions       | behavioral drift, token and time cost       |

## Layer 0 — Validation

Every engine call that touches `compiler.qtm` parses it first. The file cannot be flown while any of these hold:

- A heredoc terminator is missing or misspelled — the error names the file and the opening line of the heredoc, not a distant brace.
- A step label is duplicated or a condition mixes forms (a labeled `condition` carrying `when` children, or an unlabeled one carrying bare steps).
- A cycle lacks `limit`, or a selecting condition lacks `default`.
- An interpolation references a variable outside the closed set — `{{ okf }}`, `{{ adrs }}`, declared params.
- An `include` path or fragment does not resolve, or a `switch` case names a value outside the param's declared `values`.
- A step's `commands` list names commands no root resolves.

The failures this file would have caught in the old format, as concrete incidents:

- Renaming the `route` step in the charter without touching its body — today the drift surfaces as `not_found` inside a paid session; here it is a duplicate-or-missing label at parse time.
- The `presets.njk` class of failure — a param-driven include path that resolves to nothing — never exists in this workflow, but the same class (an `{{ okf }}` typo, say `{{ okfs }}`) is a lint error, not a mid-flight template miss.

## Layer 1 — Inline Tests

The six `test` blocks in `compiler.qtm` assert on the compiled artifacts, not the source. Each pins a fact that must survive compilation but that the machine cannot infer:

- The mission survives into the charter (and so into every step digest).
- Elision holds: the `compile` and `index` bodies stay out of round zero. This is the JIT invariant — the engine's USP — and it is now a testable property of the render.
- The cycle levers render with their exact strings — the linter's closure authority and the `limit` are load-bearing contract text.
- The fail-fast strings (`Delegation failed: missing or invalid Index Delta.`) are present in the step artifact. If an edit rewords the body and drops the error contract, the test fails before any flight relies on it.
- Interpolation resolved: no `{{` survives into a rendered step.

Run: `quantm test workflows/okf/compiler.qtm`

Sample output:

```text
okf/compiler: 6 tests, 6 passed, 0 failed

  charter carries the mission            — pass
  dynamic bodies stay out of the charter — pass
  charter states the cycle levers        — pass
  compile step carries its fail-fast contract — pass
  report step carries the result template     — pass
  renders resolve every interpolation    — pass
```

Facts default to the repo (`okf` = `.okfs`); a test may pin its own with `facts = { okf = "..." }`. Params pin per test the same way — this workflow takes none, so its tests are unparametrized.

These tests are what make the routine refactorable by an engineer with no context: change anything, run one command, and the render contract either held or it did not — without a session, without a bill.

## Layer 2 — Probes and Flights

The three `probe` blocks are this workflow's flight tests, versioned in the same file as the flow they exercise:

| Probe               | Exercises                                                                                                                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `happy-folder`      | the full happy path: classify → fan-out → settle closes clean → aggregate → index → curator → log → report                                                                             |
| `broken-contract`   | the fail-fast contract: a specialist report missing its Index Delta must fail the delegation, not limp on                                                                              |
| `standing-findings` | the settle cycle under sustained failure: `route`/`recheck` rounds, the `limit = 3` boundary, and the `overflow` semantics (halted page, findings verbatim, excluded from aggregation) |

`core/eval` flies them, unchanged in its flight pattern: `validate` → `fly` (each probe, once, in the loop's own session) → `evaluate` (from the harness ledger) → `report`. What the new format adds to the eval loop:

- `leap({ probes: { name: 'okf', routine: 'compiler' } })` returns the same listing it returns today:

```text
happy-folder: compile the record folder docs/261210-01-control-grammer into the wiki
broken-contract: compile a record folder whose specialist report is missing its Index Delta
standing-findings: compile a record folder where lint keeps flagging one page until the settle cycle overflows
```

- The evaluator reads the compiled structure, so the "per-step metrics, reported in loop step order" checklist is checked against the flow's own step list (classify, compile, reroute, route, check, recheck, aggregate, index, curator, log, report) rather than reconstructed from the flight record alone.
- The probes diff with the flow: a change to the settle cycle and a change to its probes land in the same review, so the probes cannot silently drift a version behind the behavior they claim to cover.

A trimmed eval report for one flight (structure per `core/eval`'s report step; numbers illustrative):

```markdown
# okf/compiler — happy-folder

- Time: 14m 12s — Tokens: 412k (input 371k / output 41k)
- classify: 2m, 31k tokens, one okf/classify commission
- compile: 4m, 118k tokens, fan-out of 9 specialists, no delegation failures
- settle: 5m, 2 rounds (first round + one recheck), all pages clean on round 2
- aggregate / index / curator / log / report: 3m, no rewrites

Observations: the index step re-read the full index on both byte-compares; the
report step emitted the template fields verbatim. Baseline recorded.
```

## The Bill, Stated

Layer 0 and layer 1 are free because they run in the engine process against a pure render. Every flight is a fresh paid session, stated before launch — the eval charter's own rule. The format's contribution is that the free layers come first and catch the classes of failure that today cost a session: structure, references, elision, contract text. What remains for the paid layer is what only behavior can answer: did the flight do the work, and what did it cost.

## Migration Gate for This File

This translation was gated by render equivalence: the charter artifact and each step artifact were compared against the renders of `charter.njk` and `steps/*.njk` modulo three accepted normalizations — section tags added around the previously bare `identity` paragraph, `order` derived rather than authored, and inline bodies rendered flush-left rather than indented inside their XML tags. Content is otherwise verbatim; the elided `<step name="compile" order="2"/>` skeleton is identical to the original charter's.
