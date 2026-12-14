---
title: 'core/eval — an evaluation system for loops (design run 1)'
description: 'Design run 1: probes as _probes beside the charter with declarative oracles, a deterministic runner CLI, an LLM evaluator over run records, no thresholds anywhere'
---

# `core/eval` — an evaluation system for loops

## 0. What the code forces

Four facts from the repo shape everything below:

1. **The `_` prefix is already the repo's "data, not entry" mechanism.** `walk()` in `entries.ts` skips any `_`-prefixed file _or directory_ at any depth; `EXT` only admits `.qtm/.md/.njk`; the SLUG regex (`^[a-z][a-z0-9-]*$` in `schemas.ts`) would reject `_`-names from `leap` anyway. A sibling data file prefixed `_` is invisible to `scan()`, invisible to `loops`' BM25 index, and unleapable. The owner's instinct (probe suite as sibling of the charter) lands on a mechanism that already exists.
2. **Root precedence is per-entry.** `scan()` gives the first root that lists an entry ownership. A project's `.agents/quantm/workflows/lean/code/charter.md` shadows the bundled charter, but nothing shadows a sibling probe file (it's never an entry). So the runner must resolve probes from _the root that owns the charter entry_, not from the bundle — otherwise a project-refined loop silently gets the bundled probes.
3. **The engine's tools are `loops`, `leap`, `okfs`, `docs` — there is no exec tool.** An eval loop flying inside a developer's harness session can only orchestrate by instructing the worker to run things through the harness's own shell. So the mechanical half of evaluation must be a deterministic CLI (a new subcommand in `main.ts`, which today parses only `install | serve`), and the prompt routine teaches judgment, not mechanics. This mirrors the existing split: `entries/leap/loops` are unit-tested functions; judgment lives in the qtm skill.
4. **`lean/code` is `kind: inline`** (`charter.md` frontmatter, `kind.ts`: absent/other ⇒ `agent`). The qtm skill would fly it _in the calling session_. Eval must not let that happen — a loop flown inside the evaluator's own context is unmeasurable. Every flight is a separate harness process.

## 1. The probe file

**What it is.** One small tree beside the charter:

```
workflows/lean/code/
├── charter.md
├── steps/…
└── _probes/
    ├── add-config-flag.md      ← one file per probe
    ├── fix-broken-caller.md
    └── fixtures/
        └── add-config-flag/    ← the world the probe runs in
            ├── package.json
            └── src/…
```

The `_` prefix keeps the whole tree out of `scan()`, the BM25 index, and the leap namespace (§0.1). Files are markdown with YAML frontmatter — the format `core/markdown.ts`'s `meta()` already parses — because the repo's lingua franca is frontmatter+body and diffs on probes read like diffs on prose.

**One probe file's contents:**

```markdown
---
id: add-config-flag
request: Add a maxRetries config option to the fetch client, default 3.
fixture: fixtures/add-config-flag
oracle:
  - cmd: npx jest --silent # exit 0 = pass
  - artifact: src/config.ts # must exist and be modified
  - unchanged: [package.json] # forbidden-surface guard
focus: [scope, ladder, plan]
---

One small, ordinary change: the shape of the ask a user would type,
in a repo small enough that grounding is fast but real (a helper
exists that the plan should find at `reach`).
```

- **`request`** is verbatim, imperative, user-voiced. It is the _only_ thing the flying session ever sees. It must not mention steps, probes, or evaluation — a request that names `scope` teaches the worker the workflow block, which is precisely the gamification the engine exists to prevent.
- **`fixture`** is the working directory for the flight. Minimal, real, versioned with the probe.
- **`oracle`** is machine-checkable facts only: commands (exit code), required artifacts, unchanged guards. Deterministic checks first (tests pass, diff surface within bounds, no new dependencies). No prose judgments here.
- **`focus`** is optional metadata for the evaluator's per-step attribution, not used by the runner.
- **The body** is one short paragraph of intent — what this probe is _for_ — read only by the evaluator and the human. Under the `instruct` skill's discipline: boundary, not curriculum.

**Who writes it.** The loop author, at create time. The natural home is the writer routine itself: `core/workflow`'s create branch already ends in `lint`; an optional final step ("name two or three requests that would prove this loop") turns the approved picture into probes while the picture is fresh, with the developer editing what it drafts. Probes written later rot; probes written by someone who never flew the loop are guesses. This extension to the writer is a decision for the owner (open question §8).

**Who reads it.** The runner reads `id`, `request`, `fixture`, `oracle`. The evaluator reads `id`, `focus`, intent body, and the run records the probe produced. The developer reads intent when interpreting the report. CI (later) reads only `oracle` verdicts.

**Who consumes it.** The report and the cross-run history. Explicitly **not the flying session**: the probe file must never be visible to the flight — a worker that can see the oracle will optimize for the oracle, which is the exact failure (`gamification`, `core/workflow`'s `<engine>` block describes it) the engine was built to stop.

**What must NOT be in it:**

- **Thresholds, expected token counts, expected durations.** None exist on a first run and none may be asserted ever (§3). The probe states what must be true about the _work_, never about the _flight numbers_.
- **Model / harness / reps selection.** Those are invocation-level (CLI flags, CI config), because they change what you're measuring, not what the loop is asked to do.
- **Executable fixture-manipulation scripts.** Oracles are declarative (command + exit code + artifact paths); the runner executes them inside the fixture dir, sandboxed to it. Arbitrary script bodies in the probe file are a supply-chain and drift hazard, and they make the probe file code under test instead of data.
- **Rubric prose, scoring scales, "quality expectations."** That's the evaluator's concern and belongs in the eval routine, where it can be refined without touching probes.
- **Secrets, absolute paths, machine-specific assumptions.** Probes run on other machines and in CI.

**Why a sibling file and not somewhere else.** In the frontmatter? It would enter BM25 (`loops.ts` indexes all frontmatter keys) and pollute search. In a central registry elsewhere? Probes decouple from charters and stop being updated on refine — the failure mode the refine flow already guards against ("untouched pages stay byte-identical" implies touched pages get attention; probes deserve the same adjacency). Beside the charter, invisible by `_`: co-located, inert to the engine.

## 2. What one run records

### The flight

A flight = one fresh harness process, one fixture dir, one request. Nothing about it exists in the repo yet, so this is _new code_, stated as such:

- **Launchers.** A small `src/eval/flights.ts` mapping `Harness → spawn spec`: OpenCode (`opencode run --prompt … --format json`), Claude Code (`claude -p … --output-format json`), Cursor (its agent CLI). Each launcher normalizes to one output: exit code, wall time, harness-reported session id, and whatever usage the harness exposes. The exact flags and output shapes per harness are unverified from this repo and must be confirmed per harness (open question §8) — the design degrades gracefully: record what's available, record `null` where a harness doesn't expose it, keep the schema stable.
- **The flight prompt.** The request must reach the loop the way a user's request would: through qtm. In a headless session a skill does not auto-trigger, so the prompt is a fixed bootstrap line plus the verbatim request: _"Use the quantm qtm skill to route and run this request."_ The bootstrap line is a fixed, recorded eval artifact — it is itself part of what's being measured, so it must be constant across runs and stored in the record.
- **The trace (the engine-side eye).** The runner sets an env var (e.g. `QUANTM_TRACE=<path>`) for the flight process; `main.ts`'s registered tools wrap each `loops`/`leap`/`okfs`/`docs` call to append one JSONL line — tool, input, timestamp — when the var is present. This is a small, deterministic, jest-testable addition, and it is the _ground truth of what the worker actually did_: every step boundary is a `leap` call, because the engine's own contract (`_os/identity.njk`, `_os/flight.njk`) is "one leap at a time." Interactive sessions unset the var and are untraced.
- **Isolation.** `lean/code` is inline, so the flight session flies it in-session — that's fine, because the session itself is disposable and separate from the evaluator. The evaluator never flies a loop inside its own session (§6, risk 4).

### The metrics

Per flight, joined from trace (engine-side, always available) and transcript (harness-side, best-effort):

**Identity (recorded, never inferred):** run id, timestamp, loop/routine, probe id (or `null` + verbatim request for ad hoc), fixture path + checksum before/after, harness + version, model id as reported, bootstrap-line version, os.

**Totals:** wall time; tokens {input, output, thinking, cache-read} — harness-dependent, `null` when unexposed; cost where the harness reports it. Input/output/thinking mix is first-class: a loop that burns input re-reading pages is a different defect from one that burns thinking agonizing over an unclear page.

**Per-step (trace windows between consecutive `leap` calls):** which step was entered, when, how long it was worked, tokens and thinking-share consumed inside the window, whether the page was re-leaped.

**Behavior signals (all observable in trace + transcript):**

- **Entry discipline** — charter loaded before any step page; steps loaded in charter `order`; one page at a time.
- **Agonizing** — thinking tokens (and dead wall time) inside a step window; concentrated agonizing on one step is the fingerprint of an unclear page, attributable to a file.
- **Drift** — tool calls the step didn't require (`okfs`/`docs` calls during a lean/code step; shell commands outside the oracle's needs; writes outside the probe's scope surface).
- **Gamification** — a step page loaded before its predecessor's objectives were met (trace ordering); template files read directly from disk off the prompts tree (a direct `forbidden` violation the transcript shows); work flowing backward (`order` banking, per `_os/interpreter.njk`).
- **Friction** — `not_found` leaps (the worker inventing pages), repeated leaps of the same page, `loops` searches mid-flight (the worker lost the loop), halts and cycle overflow (legitimate per charter `limit`/`overflow` — recorded, and _classified by the evaluator_, never auto-failed: `hold` overflowing at 5 is a declared behavior, not a defect).

**Outcome:** every oracle check with its command, exit code, and detail; the diff summary (files touched vs. probe scope, insertions/deletions, dependency changes).

### Where results live

A third data tree, configured like `okf`/`adrs` in `config.ts` (`[eval] path`, default `.quantm/eval`), because eval runs are high-volume machine output, not human claims (`docs/` claim tree) and not knowledge (`.okfs`):

```
.quantm/eval/lean/code/
├── runs.jsonl                      ← one line per run: the durable, comparable history
└── 20261214-0930-add-config-flag-r1/
    ├── run.json                    ← the full record above
    ├── trace.jsonl                 ← the engine-side trace
    └── transcript.log              ← harness output, local artifact
```

Transcripts are large and machine-local; `runs.jsonl` and `run.json` carry digests and point at them. Whether the eval tree is committed (shared team baselines, like snapshot tests) or ignored (per-machine) is a real tradeoff and an open question (§8).

## 3. What the evaluation computes

### Per run (mechanical, in the runner)

Oracle verdict; step table (entered/ordered/duration/tokens/thinking-share); signal counts (agonizing per step, drift events, gamification events, friction events); totals. All of this is deterministic post-processing of trace + transcript + oracle — jest-testable, same layer as the existing suite.

### Across runs (judgment, in the evaluator)

**The absolute rule: no threshold is ever asserted.** Every number is a recorded key; every judgment is a _comparison between recorded keys_ or a flag surfaced for the human. The first evaluation of a loop establishes the baseline; it asserts nothing.

**Moment 1 — post-create ("evaluate what I just built").** No prior runs exist. The evaluator's job is not "pass/fail" — it is _orientation_. The report answers, in order:

1. **Does it fly at all?** Per probe: completed through `report`? Or halted, stuck in a cycle, wandering? One probe completing and another halting at the same step is the loudest possible signal about one page.
2. **Is it findable?** Routing probes — cheap `loops()` calls with each probe's request words (BM25 ranking over frontmatter, near-deterministic, grounded in `loops.ts`) — does `lean/code` surface top-1/top-2 for its own description's vocabulary? A loop that can't be found is dead regardless of quality.
3. **Was the flight disciplined?** Entry order, peeking, drift, halts — the engine-contract violations, which are charter/page failures, not worker failures.
4. **Where is the writing weak?** Per-step aggregates across probes: the step with the highest thinking share, the most re-leaps, the widest duration variance is the page to rewrite first. This is the moment's real deliverable: _a ranked list of pages, with the evidence for each_.
5. **The baseline**, stated as data: per probe, per key — "this is what lean.code looked like on 2026-12-14, harness X, model Y." Future comparisons hang off this.

**Moment 2 — post-refine ("did my change improve or deteriorate anything?").** Prior runs exist. Comparison is _paired_: same probe id, same fixture, same harness, same model — records carry all of these precisely so pairing is exact, and runs that don't pair (different model, different harness version) are shown separately, never averaged in. The report answers:

1. **Outcome flips** — pass→fail is a regression, fail→pass an improvement, whatever the token numbers say. Facts first.
2. **Paired deltas per probe** — tokens (by kind), time, agonizing, drift/gamification events, before beside after. Not "worse by 12%" with a judgment attached — the numbers side by side, the developer judges. If a threshold convention emerges later, it emerges from accumulated deltas, as recorded data.
3. **Attribution** — the refine touched pages S (the eval routine knows what the developer changed; the developer states it, or the evaluator diffs the pages). Deltas concentrating on S = the change did what it meant to. Deltas on untouched steps (e.g., `sanity` agonizing tripled after a `plan` rewording) = collateral — surfaced loudly, because it's the kind of regression nobody watches for.
4. **New signals** — a halt class that didn't exist before, `not_found` appearing, a step re-leaped that never was. Appearances and disappearances of discrete events often matter more than metric drift.

Both moments end the same way: numbers are data keys, comparisons are evidence, and the _decision_ — rewrite this page, accept the cost, ignore the delta — stays with the developer.

## 4. The split of responsibilities

|                                                     | Knows                                                                                                                                       | Must not know                                                                                                                                                                                                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Runner** (TS CLI, deterministic)                  | how to launch each harness; probe `request`/`fixture`/`oracle`; trace extraction; metric arithmetic; where records live                     | the charter's content or step semantics; what a "good" flight looks like; prior runs; the evaluator's rubrics. It never parses the charter — the trace _is_ what the worker did, and flown-vs-declared mismatches are evaluator findings, not runner errors. |
| **Evaluator** (the LLM portion of the eval routine) | run records, history, probe intent + focus, the loop's charter and step pages (to map agonizing/drift onto files), what changed in a refine | harness mechanics; how flights are spawned; metric extraction. It reads finished records, launches nothing, re-runs nothing.                                                                                                                                 |
| **Neither**                                         | —                                                                                                                                           | —                                                                                                                                                                                                                                                            |

The probe file is the contract _between_ them (runner: mechanics; evaluator: intent). The charter is the contract between the evaluator and the loop author. The flight prompt bootstrap is the contract between runner and harness. Each interface stays small enough to change independently — a new harness touches only the runner; a new quality signal touches only the evaluator; a new probe touches only the file.

Mechanically this lands as: a deterministic CLI (`loop eval lean/code [--request …] [--reps N] [--harness …]`) doing fly/measure/record — the runner — and the `core/eval` routine (charter + steps, `kind: inline`) whose steps instruct the worker to run that CLI, read the records, and produce the judgment. Same architecture as the rest of the app: the deterministic layer jest-tested, the agentic layer taught by pages.

## 5. End to end

### `@qtm eval lean.code {request}`

1. qtm routes "eval lean.code …" to the eval reference; the routine resolves `lean.code` → `{ name: 'lean', routine: 'code' }` (the same inversion `seek()` understands). A taken match is taken — the routine does not re-judge the target.
2. Fixture: the routine asks nothing if the request doesn't name a repo — it runs against the current project (that's what an ad-hoc "try my loop on this" means), records the directory + checksum, and warns if the tree is dirty.
3. Runner CLI: one flight, fresh harness session, verbatim request behind the fixed bootstrap line, MCP trace on.
4. Record written; the evaluator pass runs; the developer sees, in-session: the flight summary (outcome, steps flown, wall time, tokens), the signal table, and — if history exists for this loop — where this run sits against it ("3× the usual `enrich` thinking share; outside anything previously recorded"), with deltas shown only against like-for-like runs. An ad-hoc request has no paired probe, so it gets _placement against history_, never invented pairing.

### `@qtm eval lean.code` (probe suite)

1. Probes resolve from the root that owns the charter entry (§0.2). None found: the routine says so and offers to draft them with the developer — it never invents a suite silently.
2. For each probe × reps (default 3; flights are minutes and real money — the routine states the cost before running): fresh fixture copy (checksummed), fresh session, flight, oracle, record. Progress lines as flights land: `add-config-flag … pass · 4m12s · 87k tok`.
3. Then the evaluator pass over the whole batch: per-probe outcomes and distributions (with _n_ stated — three runs is a shape, not a statistic), the per-step aggregate table, signal flags, and the moment's report — **baseline** (first eval ever: "no prior runs; this is your baseline") or **compare** (paired deltas, attribution, regressions).
4. The report is delivered in-session and persisted beside the records, so moment 2 can cite moment 1.

From a CI terminal the same CLI runs without the judgment step: `loop eval lean/code --probe add-config-flag --json` emits records and oracle verdicts only. CI is noted, not designed here.

## 6. Risks — what a naive build gets wrong

1. **Threshold creep.** The gravest. Someone "helpfully" asserts "tokens < 120k" after run one; from then on the eval measures the threshold, not the loop. The design's defense is structural: the runner cannot assert thresholds (it has no place to put them), and the evaluator's report format carries comparisons only.
2. **Flying the loop in the evaluator's session.** `lean/code` is inline; a naive routine that "flies the loop here" per qtm's default path entangles evaluator context with worker context and corrupts every number. Flights are always separate processes; the routine must override the inline default for its _children_ while remaining inline itself.
3. **Dirty fixtures.** Probe 2 running in probe 1's wreckage measures cleanup behavior. Fresh copy per flight, checksum before/after, fixture revision recorded.
4. **Treating halts as failures.** Charters declare `limit`/`overflow` deliberately (`hold` at 5, `ground` at 5). A halt is data; the oracle decides outcome. Auto-failing halts misreads every cycle-heavy loop.
5. **Mis-defining peek.** The charter is _designed_ to be read whole and contains the whole `<workflow>` block — seeing step names is not peeking. Peek = loading a future step _page_ before its turn (trace-observable), or reading template files off disk (transcript-observable). Defining it as "saw the workflow block" would flag every correct flight.
6. **Means hiding the story.** A loop that nails it in 60k tokens or halts at 140k has a "mean" that describes nothing. Report distributions and per-run rows, state n, never smooth.
7. **Token accounting illusions.** Cache reads inflate "input"; thinking exposure differs per harness; Cursor may expose little or nothing. Cross-model and cross-harness comparisons are invalid by construction — records carry identity keys precisely so the evaluator can refuse to pair them, and `null` stays `null` in the schema rather than silently becoming zero.
8. **Blaming the loop for the stack.** A misroute by the qtm skill, a harness crash, a fixture with a broken test on arrival — none are loop defects. The evaluator separates stack failures (rerun) from loop findings, and routing gets its own cheap probe class instead of polluting flight metrics.
9. **Goodhart.** Hard-gate the signals and authors tune loops to look good in eval instead of work well for users. Outcomes (oracle) may gate in CI eventually; numbers and signals stay evidence, decisions stay human.
10. **The bootstrap line becomes a confounder.** It's an eval artifact the worker reads first; if it drifts between runs, deltas measure the drift. Fixed, versioned, recorded per run.
11. **Cost shock.** A suite of 5 probes × 3 reps × several minutes × real tokens, run casually after every edit. The routine must state the bill before flying, and reps/probes must be selectable so refine iterations can run one probe, not the suite.

## 7. Open questions I could not resolve from the repo

- **Headless harness contracts.** Exact non-interactive flags, JSON output shapes, transcript locations, and usage breakdowns (thinking tokens especially) for OpenCode, Claude Code, and Cursor are not in this repo and must be verified per harness before `flights.ts` is real.
- **Whether the eval tree is committed.** Shared baselines vs. local-only; transcripts push toward ignoring, moment-2 pairing across developers pushes toward committing a digest-only history.
- **Whether probe drafting becomes a `core/workflow` step.** Natural (the picture is fresh at create), but it lengthens the writer loop; owner's call.
- **Whether routing probes live in `_probes/` or a separate surface.** They measure the qtm skill + BM25, not the loop; same file is convenient, different file is cleaner.
- **Ad-hoc placement.** Comparing a one-off request against a probe-derived distribution is approximate; how much to caveat it in the report is a presentation judgment.
- **Default reps.** 3 is a guess; the right number falls out of observing real variance after the first few suites — which is itself the system's philosophy: record first, decide from data.
