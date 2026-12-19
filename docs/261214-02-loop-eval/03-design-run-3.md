---
title: 'core/eval — an evaluation system for loops (design run 3)'
description: 'Design run 3: _probes with rubric pages and fixtures, the step ledger from leap traces, the frontier machine, the noise floor per key'
---

# `core/eval` — an evaluation system for loops

## 0. What the code already gives the design

These facts do the heavy lifting; everything below leans on them.

- **`_`-prefixed entries are invisible.** `walk()` skips any file or directory starting with `_` before it even checks whether it's a directory (`entries.ts:80`). `_os/`, `_base` includes are already used this way. This is the mechanism that makes a private, flight-proof probe suite possible with **zero new code**.
- **Everything else under a root is an entry.** `scan()` indexes every non-`_` file, `loops` BM25-ranks _all_ of their frontmatter (`loops.ts:27-37`), and free-form `leap {at: [...]}` can read any of them. A naive sibling `probes.md` would therefore be **searchable and readable by the very flights it tests**.
- **Roots and precedence**: project `.agents/quantm` → `~/.agents/quantm` → bundled `BUNDLE = dist/prompts` (`entries.ts:44-47`); first root wins per entry. Any eval history location must sit outside all three.
- **The workflow block is machine-readable.** Strict XML, every element carrying `order`, cycles carrying `until`/`carry`/`limit`/`overflow`, guards being "checkable statements in charter language, never expressions" (`spec.njk`). Branch inventory → mechanically enumerable from the charter body.
- **The flight contract already exists.** `flight.njk` ("never peek at the next leap", "Never invoke what the current step did not need. Never skip a step"), `identity.njk`, `interpreter.njk` — these are exactly the rules a discipline audit should verify. `references/agent.md` says "send only what the leap names" — the same discipline the eval runner must obey when passing a probe request.
- **`kind.ts`**: default `agent`, exact `inline` opts out. `lean/code` is `inline` — it flies _inside_ the eval-launched flight session. This keeps v1 tractable; `agent` loops add a subagent hop (open question below).
- **The harness surface is known and small.** `HARNESS = ['opencode','claude','cursor']` (`install/args.ts`), `detect.ts` finds them, `install/` writes their configs. A flight is a fresh session of one of these three, given the request via `--prompt`.
- **One flight = one quantm MCP server subprocess.** `serveStdio(create)` in `main.ts`: the harness spawns the server; env inherited. A flight-scoped capture hook has a natural home.
- **The config collector pattern** (`config.ts` `collect()`) gracefully absorbs new optional keys with warnings — precedent for an optional `eval.path`.
- **`core/markdown.ts` gives two parsers for free**: flat frontmatter (`meta()`, block scalars degrade to empty — so multi-line values must NOT go in frontmatter) and `## ` section splitting (`split()`).
- **The lint step already audits structure in prose** (`core/workflow/steps/lint.njk`: step name ↔ page match, no forward referencing, workflow-block form). Eval's static audit is the _mechanical_ version of a subset of this — the prose version can't be enforced; jest can.

## 1. The probe file

### Verdict on the sibling-data question: yes — but prefixed, and a folder

`workflows/lean/code/_probes/` sits beside `charter.md` and `steps/`. The `_` prefix is load-bearing, not cosmetic:

| Consumer                   | `probes.md` (naive)                                                       | `_probes/` (design)                                              |
| -------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `scan()` / entry inversion | becomes an entry (`at: workflows/lean/code/probes`)                       | skipped entirely                                                 |
| `loops` BM25 search        | frontmatter indexed — a flight searching "test eval probe" can surface it | invisible                                                        |
| `leap` by flight           | reachable via free-form `at`                                              | impossible — not in the index                                    |
| version control            | ships with charter                                                        | ships with charter — same commit, same review, same content hash |

The failure it prevents is concrete: a flight that reads the test before taking it is gamification at the loop level — the exact behavior the engine exists to prevent (`<engine>` block, `core/workflow/charter.njk`).

Folder over single file: one file per probe scales with suite size, keeps each probe's fixture adjacent, and matches the repo's charter + `steps/` idiom.

### Format

```
workflows/lean/code/_probes/
  retry-backoff.md
  trivial-skip.md
  grounded-rework.md
  sanity-flag.md
  new-logic-test.md
  _fixtures/
    tiny-api/          # a miniature repo the flight works in
```

One probe page:

```markdown
---
covers: 3
fixture: tiny-api
writeAt: write
---

## request

Add a retry with backoff to the fetch helper.

## rubric

- the change touches only the fetch path and its callers
- the retry count and delays are named in one place
- one small test covers the retry branch
```

- **frontmatter** stays flat (`meta()`-compatible — no multi-line values there): `covers` (an _order address_ into the target loop's `<workflow>` block: `3`, `4`, `4.overflow`, `3.stop-skip`), `fixture` (name under `_fixtures/`), optional `writeAt` (the step name allowed to produce file edits — enables the strongest drift check; absent means no check).
- **body** uses `## ` sections (`split()` parses them): `## request` (the verbatim bytes handed to the flight) and `## rubric` (3–6 qualitative lines the judge scores with quoted evidence).

### Who writes it

The **loop author**, at the moment they know the branch inventory best: right after the writer routine emits the charter. Two supports, both cheap:

- `core/workflow` can offer a probe-drafting step after `lint` (it knows exactly which guards/cycles/overflow paths it just wrote);
- the _first_ eval of a loop with no `_probes/` scaffolds probe stubs from the branch inventory and hands them to the author — the author's judgment makes the requests realistic, the inventory makes them complete.

Coverage is reported, never enforced — a junk probe written just to tick the `4.overflow` box is worse than an honest gap.

### Who reads it

- **The runner** (CLI/module — §4): reads `## request` bytes and `fixture` names. Nothing else.
- **The evaluator** (the `core/eval` loop): reads `covers` for the coverage matrix, `## rubric` for judge prompts, `writeAt` for the drift check.
- **The developer**: reads it as documentation of what "working" means for their loop.
- **CI**: the same two, through the same CLI.

### What must NOT be in it

- **Numeric thresholds** of any kind — no token budgets, no time limits. Nothing is known on a first run; thresholds cannot be authored, only recorded as data keys and compared.
- **Model or harness pins** — run configuration, not probe data; pins would silently invalidate cross-harness comparisons.
- **Golden outputs / expected diffs** — brittle, and they leak the answer into reach distance of the flight via any author who consults them while refining the loop.
- **Expected tool-call scripts** — over-specifies the flight and measures obedience to the probe, not quality of the loop.
- **Instructions to the worker** — the charter is that; a duplicate goes stale and diverges (the same sin `lint.njk` prosecutes as forward referencing).
- Anything multi-line in frontmatter — `meta()` degrades block scalars to empty strings; structure belongs in `## ` sections.

## 2. What one run records

### The flight

A flight is: a **sandbox**, a **fresh harness session**, and a **capture contract**.

**Sandbox.** The runner materializes the probe's `_fixtures/<name>/` (or, for ad-hoc requests, a snapshot copy of the current repo) into a scratch directory, `git init` + initial commit. The flight works there; `git diff` afterwards is the artifact record — exact, diffable, and the developer's real tree is never touched mid-session.

**Session.** The runner launches the harness headless with the request bytes verbatim (`opencode run …` / `claude -p …` / cursor equivalent), `cwd` = sandbox, with `QUANTM_FLIGHT_ID=<runId>` in the environment. The env var propagates to the harness's spawned quantm MCP server subprocess. It is the **only** thing that distinguishes a flight from a normal session — the worker is never told it is observed (no "you are being evaluated" anywhere; that changes behavior and ruins every metric).

**Capture — two sources, honestly ranked:**

1. **Harness transcript** (primary, when accessible): every message including tool calls and results, per-message token usage, model id, thinking content where the harness stores it. This is where in/out/thinking tokens and edit positions live. Accessibility differs per harness — the record says `transcript: path | null` and missing stays missing.
2. **Server-side flight log** (secondary, guaranteed): one proposed engine addition — when `QUANTM_FLIGHT_ID` is set, the `leap` and `loops` callbacks append one JSONL line per call: `{seq, ts, tool, input, resultBytes}`. The engine owns delivery (`leap.ts` renders and returns; it can count bytes exactly), the hook point is the existing callbacks in `main.ts`, and it works even where transcripts are inaccessible. Merging rule: order by `seq`, never by mixing wall clocks across processes.

**The run record** — the contract everything else reads:

```
.agents/quantm-eval/lean.code/<runId>/
  run.json        # committed
  leaps.jsonl     # committed (small)
  diff.patch      # committed (small)
  transcript.*    # gitignored (large, contains repo code)
```

```jsonc
{
  "run": "2026-12-14T10-30-04Z-a1b2",
  "loop": "lean.code",
  "loopHash": "sha256:…", // charter + steps content hash
  "mode": "probe",
  "probe": "retry-backoff",
  "request": "Add a retry with backoff to the fetch helper.",
  "harness": "opencode",
  "harnessVersion": "…",
  "model": "…",
  "flight": { "cmd": "…", "cwd": "…", "exit": 0, "wallMs": 182000 },
  "capture": { "leapLog": "leaps.jsonl", "transcript": "transcript.jsonl | null" },
}
```

**Location rationale.** `.agents/quantm-eval/` sits outside every root `roots()` can return (they resolve to exactly `.agents/quantm`, `~/.agents/quantm`, `BUNDLE`), so eval data can never leak into `scan()`, `loops`, or `leap`. `docs next` claims and `okfs` pages are _worker_ records ("stamp a claim for your own story") — eval history is developer tooling data and would pollute claim numbering. An optional `eval.path` key can be formalized later following the exact `collect()` pattern in `config.ts`. Committing the small files is deliberate: it lets CI on another machine compare against baselines.

### The metrics

Computed by the runner from capture, recorded per run — **all keys, no assertions**:

- **Cost**: wall time; tokens `{in, out, thinking, source: "transcript" | "missing"}`; leaps count; leap `resultBytes` total (the loop's own prompt load — deterministic, model-independent, measurable in jest today); `loops` search calls before entry (routing cost).
- **The step ledger** — the heart of the design, because the engine's own hypothesis (`<engine>` block: JIT loading fixes gamification via recency bias) is a _per-step_ claim, invisible in end-to-end numbers. From the leap log + transcript: for each leap, the gap to the next event —
  - `gapMs`, `gapThinking` (thinking tokens with zero tool calls in the gap = **agonizing**: the model hesitated because the instructions were unclear),
  - tool calls in the gap, edits in the gap (**drift**: work the step didn't require; an edit landing before the `writeAt` step is a hard, mechanical violation of "Never produce code at plan, enrich, or reach"),
  - frontier validity: the runner walks the workflow block as a traversal state machine (conditions widen the legal-next set, cycles permit re-entry). Any leap outside the frontier is **read-ahead**; any required linear step the traversal skipped is **skipped**; a re-leap of the current step is **recency failure** (the step page didn't stick).
- **Exit shape**: halted / overflow events, `not_found` occurrences, frontier end-state reached.
- **Outcome**: `diff.patch` stat (files, insertions, deletions, tests added); judge rubric scores (see §4).

## 3. What the evaluation computes

### Per run

The evaluator (the `core/eval` loop, not the CLI) renders the run into a **card**: the step ledger table, discipline flags with their evidence lines, cost totals with their `source` honestly marked, the diff stat, and judge scores. The judge is a separate model call — never the flying model scoring itself mid-flight — fed a **digest**, not the raw transcript: the ledger, the diff, the final report message, the probe rubric. Each rubric line gets 0–2 _with a quoted excerpt_; evidenceless scores are invalid by construction.

### Across runs — the keys

Every comparison is grouped by **(loop, loopHash, probe, model, harness)**. This one rule replaces thresholds entirely:

- **First run in a key** = baseline. Asserts nothing. Records everything.
- **Deltas are only computed within an identical key.** Different `model` or `harness` → the comparison is _refused and printed as not comparable_, with both stamps shown. Different `loopHash` with the same probe → that's the refine moment (below).
- **Repeated runs under an identical key measure the noise floor** — the run-to-run variance of an identical setup. This is the honest substitute for thresholds: once ≥3 runs share a key, every future delta is reported _against the measured spread_ ("−22% tokens; noise floor ±9%"), never against an invented constant.

### The two developer moments

**Moment 1 — just wrote the loop (post-create).** Nothing exists yet. They need four things, in this order:

1. **Does it fly at all** — the static audit first, before any money is spent: every step named in the `<workflow>` block has a page (`scan()` answers this mechanically — the jest-able enforcement of what `lint.njk` checks in prose), orders are complete, the XML parses, `kind` matches the intended flight style.
2. **Coverage** — branch inventory (parsed from the charter's workflow block) × probes matrix: which guards, cycles, overflow paths, and halts have a probe, which don't. Shown as gaps, not failures.
3. **The story of one flight** — the per-probe card: where time and tokens went step by step, where agonizing happened, whether discipline held, what the diff looks like, what the judge saw.
4. **"Baseline recorded — nothing asserted yet."** The closing line of every first eval. The developer leaves knowing the numbers exist to be compared later, not to be graded now.

**Moment 2 — refined the loop, re-evaluated (post-refine).** They need to know what their change _did to the flight_:

1. **Comparability check first**: `loopHash` differs → comparison is valid; identical → "nothing changed in the loop; deltas are noise" (and those runs feed the noise floor instead). Model or harness moved between the runs being compared → refused, not reported as a regression.
2. **Per-probe before → after**: totals deltas against the noise floor; **per-step deltas with step names** — the step whose `gapThinking` doubled is where the rewrite made the model hesitate; the step that got cheaper is what the correction bought.
3. **Discipline flags before → after**: a flag that newly appears (a read-ahead that didn't happen before, an edit landing earlier than `writeAt`) is a regression regardless of what the diff looks like.
4. **Outcome quality before → after**: judge scores per rubric line, side by side, with evidence.
5. **Coverage before → after**: the refined workflow block's new branches that lack probes.

## 4. The split of responsibilities

The split is the repo's own split, applied to eval: deterministic layer tested in jest, agentic layer flown as a loop. The contract between them is the record schema.

**The runner** — a deterministic module behind a `loop eval` CLI subcommand (the `Command` union in `install/args.ts` extends naturally; `bin: loop` already exists). It knows: the per-harness launcher table, sandbox materialization, flight spawn and env, capture collection, ledger + frontier computation from capture, static audit, history storage and key-grouped queries, comparability refusals, delta arithmetic against measured spread. It knows **nothing** about what the loop means, what the rubric says, or whether any number is good. Every line of it is jest-testable — the suite finally extends beyond path scanning into flight mechanics without a single model call.

**The evaluator** — the `core/eval` loop: `workflows/core/eval/charter.njk` + steps, `kind: inline`. It knows: the target charter (it may leap it — the charter is not secret, the probes are), the branch inventory and probe coverage, judge prompting and evidence discipline, the narrative ("your change made grounding hesitate"). It knows **nothing** about how flights spawn — it calls the CLI and reads records.

**Neither** needs: thresholds (they exist nowhere in this system); and the **flying worker** needs to know none of this — not that it is observed, not that probes exist, not that eval is possible. Probe invisibility is enforced by the `_` skip, not by politeness.

The one judgment call to protect: the evaluator must never mutate probe requests — not rephrase, not "clarify", not fix a typo. `references/agent.md` already states the discipline ("send only what the leap names", "never gate the task"); eval inherits it verbatim: request bytes are immutable across runs, or every comparison is fiction.

## 5. End to end

### `@qtm eval lean.code`

1. The qtm skill gains a fourth route line ("Evaluate a workflow: read `references/eval.md`, then `leap` `core / eval` with the loop and the optional request") — judgment routes the explicit `eval` mention; ambiguous "test my loop" phrasings are _not_ auto-routed in v1 (misfires would launch paid flights).
2. `core/eval` validates with the static audit, parses the branch inventory, finds `_probes/` (resolving the loop's directory by the documented `roots()` precedence — project, then home, then the installed bundle's `dist/prompts`).
3. No probes? Scaffold stubs from the inventory, hand them to the author, stop. Probes? One flight per probe, bounded concurrency (a subprocess cap of its own — `handoff.njk`'s ceiling of five governs subagents, not these).
4. Per probe: sandbox in, flight out, record written, card rendered, judge scored.
5. History compared where keys match; noise floor computed where ≥3 runs share a key.
6. **What the developer sees**: the coverage matrix with gaps; one card per probe — step ledger (step | in | out | thinking | gap | flags), cost totals with `source`, diff stat, judge lines with quotes; the delta table against baselines or the "baseline recorded — nothing asserted yet" close. Plain tables, in the `comms.njk` voice: "Never let flavor hide the facts." Sandbox paths and record paths included, so the developer can `cd` in and read the flight's actual work.

### `@qtm eval lean.code add a retry with backoff to the fetch helper`

Same pipeline, `mode: adhoc`: sandbox = snapshot of the current repo (with the tradeoff stated to the developer; a `--live` escape hatch exists for those who accept edits in their real tree), one flight, one card. Comparison happens only when byte-identical request text exists in history under a compatible key; otherwise it records a baseline and says so. Ad-hoc is the exploratory instrument; the probe suite is the comparative one. A single ad-hoc run is always labeled as such — one flight proves nothing about a nondeterministic system.

**CI** (noted, not focused): the same `loop eval` CLI is the terminal door — the `core/eval` loop is the interactive wrapper around it. CI gates only on mechanical facts: static audit, discipline flags, coverage regressions. Metric deltas are reported in the log and gate on nothing.

## 6. Risks — how this gets built naively and fails

1. **Threshold creep.** Someone converts first-run numbers into budgets in CI. This poisons everything: models change, fixtures differ, and the eval starts grading the environment instead of the loop. The design's defense is structural — thresholds have no home in any schema.
2. **Outcome-only judging.** Judging "did the diff look good" re-learns nothing about the engine's actual claim, which is about _discipline in the middle_ of the flight — JIT loading, no peeking, no drift. The step ledger is the point; end-to-end numbers are the summary, not the finding.
3. **Probes visible to flights.** The naive `probes.md` sibling is scanned, BM25-indexed, and `at`-leapable — flights can read the test. The `_` prefix is load-bearing; it must survive every refactor of `walk()`.
4. **Silent cross-key comparisons.** A model upgrade mid-history makes every "regression" fictional. Comparability refusal must be loud, not a footnote.
5. **Faked token numbers.** Estimating tokens from stdout byte counts or parseable-looking output corrupts the ledger's credibility. Where the harness doesn't expose usage, the field is `null` with `source: "missing"` — an honest hole beats a plausible lie.
6. **n=1 conclusions.** One flight is an anecdote. Without the noise-floor runs, "post-refine improvement" is indistinguishable from a lucky draw. The suite's job is to make repetition cheap enough to happen.
7. **Judge failure modes**: the flying model grading itself live (never allowed), same-family judges rubricating their siblings into generosity, evidence-free scores, rubric lines that smuggle thresholds ("the change should be under 50 lines"). The quote-or-invalid rule is the only defense that holds.
8. **Fixture rot.** `_fixtures/` toy repos drift from real codebases; probes keep passing while real-world performance diverges. Ad-hoc mode is the reality check; fixtures stay minimal and versioned beside the probes they serve.
9. **Cost explosion.** Probes × flights × repeats × judge calls — eval must stay cheap enough to run after every refine, or it will be run never. Suites stay 3–7 probes; concurrency is capped; the judge sees digests, not transcripts.
10. **Observer effect.** Any prompt text acknowledging evaluation changes flight behavior and every number with it. The flight prompt is the request, the whole request, and nothing but the request.
11. **Request mutation.** The evaluator "improving" a request between runs invalidates every comparison silently. Immutable bytes, enforced by the runner (the CLI reads the file; the loop never rewrites it).
12. **Recursion.** A probe request phrased like an eval request routes back into `core/eval`. Probes read like end-user work; the eval route requires an explicit mention.
13. **Transcript sensitivity.** Committed run records are small and safe; transcripts contain repo code and stay gitignored.

## 7. Open questions (unresolvable from this repo)

- **Transcript access per harness.** Where OpenCode, Claude Code, and Cursor store headless-session data, and whether per-message usage includes a thinking-token breakdown, cannot be verified here. The launcher/capture table needs per-harness confirmation before the runner is built; until then `transcript: null` is the honest default and the server-side flight log is the only guaranteed spine.
- **Subagent transcripts for `agent`-kind loops.** Flights of `agent` loops spawn flywheel subagents; whether parent transcripts include subagent sessions is unknown. V1 scopes to `inline` loops (`lean/code` is one) and says so.
- **Cursor headless flags and session storage** — `detect.ts` finds Cursor, nothing here drives it.
- **Bundle-rooted probes.** For loops authored in the project or home root, `_probes/` resolves naturally. For loops shipped in the bundle, the path lives under the installed package's `dist/prompts` — resolvable from the `loop` binary's location, but fragile across package managers. If it bites, the clean fix is one read-only addition to the server rather than path archaeology from a prompt.
- **History sharing.** Committing `run.json` baselines enables cross-machine CI comparison but assumes teams accept the files in review. Defer to usage.
