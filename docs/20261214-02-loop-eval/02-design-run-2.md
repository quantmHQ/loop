---
title: 'core/eval — an evaluation system for loops (design run 2)'
description: 'Design run 2: probes.json engine-invisible by extension, worktree isolation at pinned refs, leap segments with context slope, charter-revision and model-variant history keys, n>=3 deltas'
---

# Design: `core/eval` — an evaluation system for loops

## 0. The one architectural decision everything else hangs on

**Evaluation must be split into a deterministic runner (a CLI subcommand of the loop server) and a judging routine (the `core/eval` loop pages).** The repo already has this split: deterministic mechanics live in `src/tools/` (path scanning, inversion, resolution, rendering — all jest-tested), judgment lives in `src/prompts/` (the `qtm` skill routes, the writer interviews). `core/eval` follows the same shape:

- **`loop eval`** (new subcommand next to `--install` in `src/install/args.ts` / `main.ts`): launches flights, harvests transcripts, computes metrics, writes run artifacts. Zero LLM of its own. CI can call it directly with no harness session.
- **`core/eval` routine** (`prompts/workflows/core/eval/charter.md` + `steps/`): the judgment layer. It decides which probes to run, shells out to `loop eval`, reads the computed artifacts, and speaks to the developer. It never launches a flight itself and never does arithmetic.

Why not let the routine fly everything from its own harness session: CI/CD terminals can't run "the same call" if the call requires an LLM to orchestrate. Why not pure CLI with no routine: reading segments, judging discipline, comparing two charter revisions, and saying "your change made grounding cheaper but broke the test gate" are judgment, not arithmetic. The seam between them is a **run artifact directory** — the runner's output, the evaluator's input, and neither's internals leak across it.

A consequence worth stating: the flight itself must be a **fresh harness session that receives the probe's request as a user would type it** (`opencode run --format json --auto --archived -m <model> "@qtm lean.code <request>"`). The flight must not know it is being evaluated — the moment it does, you measure performance-for-the-evaluator, not the loop.

## 1. The probe file

**Verdict on the owner's question: yes — a sibling data file next to the charter, but engine-invisible.** Concretely: `prompts/workflows/<name>/<routine>/probes.json` (or `_probes.json` if you want it visible-but-skipped). Two facts in `entries.ts` make this safe with zero engine changes:

- `walk()` only keeps extensions `.qtm`, `.md`, `.njk` — **a `.json` file is invisible to `scan()`**, so it never becomes an entry, never gets BM25-indexed by `loops.ts`, and never pollutes `leap`'s candidate index. A `.md` or `.qtm` sibling _would_ be scanned and inverted by `name()` into a spurious `{name, routine}` alias that shows up in `loops` search results — a real pollution bug if built naively.
- `_`-prefixed entries are skipped at every level (the convention `_os/` and `_base` already use), so either mechanism works; `.json` gets it for free.

**What it is:** one file per routine, holding the suite of flights that routine can honestly answer. Schema:

```jsonc
{
  "target": { "name": "lean", "routine": "code" },
  "probes": [
    {
      "id": "scope-vague-request",
      "request": "build me a rate limiter",
      "setup": { "ref": "HEAD", "steps": [] },
      "done": [
        "the change touches only the surface scope.md named",
        "the report names what a fuller build would have contained",
      ],
      "legal-early-exit": ["stop-skip: nothing is needed"],
      "origin": "docs/20261214-01-lean-code-shortcoming",
    },
  ],
}
```

Field semantics, grounded:

- **`request`** — verbatim what a user types into the harness. The charter-writing discipline (`core/workflow` steps: "Write in the user's own words"; `instruct`: the reader is your peer) applies to probes too. A probe request that no user would type measures nothing real.
- **`setup`** — the world the flight needs: a base git ref and setup commands run in the sandbox. `lean/code` changes code, so flights must run in an isolated worktree at a pinned ref or they destroy the developer's working tree and cross-contaminate runs. For bundled loops the honest default is this monorepo at a pinned commit.
- **`done`** — done-ness as _checkable statements in charter language_, mirroring the spec's own rule ("Conditions in attributes are checkable statements… There is no evaluator"). Split mechanically checkable anchors (a file exists, `shortcut:` markers greppable — the exact contract form the lean-code proposal argues for) from judgment calls. The runner executes the mechanical ones; the evaluator judges the rest.
- **`legal-early-exit`** — critical and easy to miss: the engine's grammar makes path variance _legal_. `lean/code`'s condition at order 3 can legally halt at `stop-skip`; `bugfix`'s reproduce step is guarded. A probe must state which early exits count as success or the evaluator will score legal behavior as failure.
- **`origin`** — which real event produced this probe. The repo's `docs/` records are exactly this material: `20261214-01` documents the vague-request and test-gate gaps from observed flights. The first suite should be mined from records, not invented.

**Who writes it:** for bundled loops, the loop author (us) — and the file is reviewed like a prompt, because it is one of the two artifacts that define what "this loop works" means. For user loops, two sources: the developer, and — as an appetite-bounded extension — the writer routine offering to draft probes from the confirmed picture at the end of `core/workflow` create (the interview already collects the job in the user's words; that's probe seed material). Drafted probes get approved like every other page.

**Who reads it:** the runner (to launch flights and run mechanical checks), the evaluator (done criteria, legal exits), the developer (what is covered — the post-create moment is partly "here is what your loop will be judged on"), CI (same as runner).

**Who consumes it:** all of the above — but _nothing at flight time_. This is the sharpest rule in the design.

**What must NOT be in it:**

- **Thresholds.** No numbers anywhere. Expectations are recorded as data per run and compared across runs; on a first run there is nothing to compare to.
- **Metric definitions, scoring weights, eval machinery.** The probe describes the job, not the ruler.
- **Engine-generic discipline** (never-peek, gamification rules). Those are universal, already taught by `_os/flight.njk` and `identity.njk`; duplicating them per probe drifts.
- **Anything meant for the worker's eyes.** The probe must never leak into the flight's context. It is a fixture, not a prompt.
- **Another routine's probes.** The sibling placement enforces this physically.

## 2. What one run records

**The flight.** The runner, per probe:

1. Creates a scratch `git worktree` at the probe's base ref in a temp root (deps present — engineering note: the MCP config in `opencode.json` runs `pnpm nx build && node apps/loop/dist/main.js`, which needs `node_modules` in the worktree; either install or override the command to point at the main checkout's built server).
2. Launches a fresh harness session with the flight prompt, model pinned (`-m provider/model` on opencode; `claude -p --output-format stream-json --model` on Claude Code; the flight prompt is `@qtm <name>.<routine> <request>` so the flight exercises the real `qtm` routing path, not a shortcut).
3. Captures the session ID, waits for exit, then **exports the transcript** (`opencode session export <id>`; verified shape above) and the **workspace delta** (`git status --porcelain` + full diff, including untracked files — this catches the `docs` records and `.claim` files a `bugfix` flight writes via `docs next`, and the code a `lean/code` flight writes).
4. Normalizes the transcript into an internal schema via a per-harness adapter (OpenCode / Claude Code / Cursor), records the adapter + harness version, and keeps the raw export alongside.

**What the normalized run artifact holds** (`<run-store>/<date>-<seq>-<probe-id>/`, claim-named with the same `wx`-file lock pattern `docs/next.ts` uses):

- `run.json` —
  - _config_: probe id + **hash of the probe file**, target name/routine, **charter revision** (git commit + content hash of the routine's files — required because a dirty working tree or a rebuilt dist must be distinguishable), model id/providerID/**variant** (the sample session ran `glm-5.3-flash` `variant: "high"` — thinking variants change reasoning-token magnitudes; unrecorded variant makes every comparison meaningless), harness + version, request verbatim, timestamp, n-of-n (run 2 of 3).
  - _totals_: wall time, exit code, tokens summed input / output / reasoning / cache-read, cost where present — **attributed per agent** (flywheel subagent messages carry their own `agent` tag and token counts; a loop that spawns children must show child cost separately or comparisons lie).
  - _segments_: the **leap sequence** — every `leap` tool call in order with its exact input (`{name, routine, step, params}`) and, between consecutive leaps: Δtime, Δtokens (input/output/reasoning), and a tool-name histogram (`read`/`grep`/`edit`/`bash`/`docs.*`/`okfs.*` counts). This one structure is what makes the candidate metrics computable: _agonizing_ is reasoning tokens between leaps; _time/tokens between steps_ is the segment deltas; _context slope_ is input-tokens-at-leap-k plotted across the flight — the direct measurement of the engine's core promise (JIT loading should keep per-message input flat; rot makes it climb); _gamification_ surfaces as order violations, repeated leaps, or leaps of steps whose prerequisites never appear — checkable because the charter's `<workflow>` block is parseable and `leap` deliberately does **not** enforce order (it renders any step on demand); _drift_ starts as the segment tool histograms and diff-surface-vs-plan and is escalated to judgment.
- `checks.json` — mechanical probe checks with pass/fail and evidence (grep hits, file lists).
- `diff.patch` + `transcript.json` — the raw work, kept for audit and for the evaluator to quote.
- `verdict.md` — written later by the evaluator; empty placeholder after the flight.

**Where results live.** Run store default: `.agents/quantm/eval/runs/` in the project. Raw transcripts stay local (they contain the repo's code and are large); `run.json` + `checks.json` + `verdict.md` are small and committable, which is what makes moment-2 comparisons survive across machines and time. Whether run _summaries_ should also sync into the `docs/` records tree (so `docs search --path` maps eval runs to the charter file, making evaluation part of product memory the engine itself can query) is an owner decision — flagged in open questions.

## 3. What the evaluation computes

**Per run — runner (deterministic, no judgment):** the config block, totals, the segment table, charter-order conformance invariants (order violations, repeated steps, unflown charter steps), cycle pass counts (how many `ground` and `hold` passes `lean/code` needed — its `limit="5"` cycles make this a natural pressure gauge), mechanical check results.

**Per run — evaluator (judgment, inside the `core/eval` routine):** a verdict per probe: done / legal-early-exit / failed / error, against the probe's `done` statements; discipline observations read off the segments (drift, gamification, agonizing anomalies), each **with quoted transcript evidence** — judgments that can't show their evidence are assertions. The verdict ranks correctness first: a cheaper flight that fails a check is recorded as a regression, never as an improvement.

**Across runs — the two developer moments:**

**Moment 1 — post-create.** The developer just wrote a loop via `core/workflow`; nothing is known. They need to _see_, per probe:

- Did it finish, and through which path through the grammar (steps flown, conditions taken, cycles, early exits) — compared against the charter's declared steps, so they immediately see "my `sanity` step never flew" or "the ground cycle passed 4 times".
- Cost and shape of the flight: totals, per-segment deltas, context slope, agonizing hotspots ("4.2k reasoning tokens between `plan` and `enrich` — the plan step's instructions were unclear").
- The work itself: the diff, the report, mechanical checks, the evaluator's verdict.
- **Baselines, recorded as data keys** — `baseline: {probe: {tokens, time, steps, checks}}` — asserted by nothing, compared by later runs.

Moment 1's real deliverable is a _profile_: "this loop is correct but agonizes at scope; this loop skips its own test gate" — the same failure discovery that `20261214-01` records as having been done by hand.

**Moment 2 — post-refine.** The developer changed the charter/steps and re-runs the **same probe file**. Comparability rules:

- Same probe ids, same probe-file hash (a probe changed since the baseline run is excluded from deltas and flagged — otherwise deltas measure the fixture, not the loop), same model+variant, same harness, same base ref class.
- **n ≥ 3 per probe for any delta claim.** LLM runs are distributions; an n=1 delta is noise wearing a suit. The runner makes n a flag (`--n 3`); n=1 is explicitly labeled _smoke_.
- The delta report, ranked: (1) **pass-set diff** — did anything that passed stop passing; (2) verdict changes; (3) metric deltas as median ± spread, in plain sentences: "output tokens 31k → 24k (spread ±3k) — your leaner `write` page landed"; "ground cycle passes 4 → 2; reasoning between leaps down 40%"; "steps flown 9 → 11 — the new condition adds a legal path, confirm it's intended."
- Charter revision identity is the x-axis of history: a table of runs grouped by charter revision, so a developer who refined three times sees the trajectory, not just the last diff.

**What is never computed:** pass/fail against absolute thresholds. Deltas and recorded baselines only. On a first evaluation the report says "first baseline recorded" and shows the profile, period.

## 4. The split of responsibilities

|                                                   | knows                                                                                                                                                                                                                                                                                                                      | must not know                                                                                                |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Probe file**                                    | the request, the setup, what done looks like, which early exits are legal, where it came from                                                                                                                                                                                                                              | thresholds, metric definitions, eval machinery, models, how flights launch                                   |
| **Runner (`loop eval` CLI)**                      | harness command lines + transcript export mechanics, adapter schemas, worktree isolation, token/time computation, leap segmentation, charter XML parsing, mechanical checks, run-store layout and claim naming                                                                                                             | what a good loop is; loop semantics; how to judge discipline; the developer's intent                         |
| **Evaluator (the judgment pages of `core/eval`)** | the probe's done criteria and legal exits, the loop's charter + step pages (discipline is judged _against the loop's own rules_ — the lint step's frames: context, drift, gamification, forward referencing, reused as reading lenses, not re-derived), how to read `run.json` segments, how to phrase verdicts and deltas | how flights launch, transcript formats, where the worktree came from — it consumes normalized artifacts only |
| **Neither**                                       | thresholds — they exist nowhere: not in code, not in probes, not in config                                                                                                                                                                                                                                                 |                                                                                                              |

The boundary artifact is `run.json` + `verdict.md`. If the runner's output format changes, only the runner and its adapters change; if judgment changes, only the routine's pages change. This also keeps the existing jest suite's territory untouched: the runner's pure functions (transcript normalization, segmentation, charter parsing, delta computation) are _deterministic_ and belong in jest exactly like `entries.spec.ts` does; the agentic layer stays out of jest because it is judged by flights, not by unit tests.

## 5. End to end: what the developer sees

**`@qtm eval lean.code`** (probe suite):

1. `qtm` judgment maps "eval lean.code" → leap `core / eval` with `params: { target: 'lean.code' }`. The `qtm` SKILL.md route table gains one line ("Evaluate a workflow: …"), one new reference (`references/eval.md`), mirroring how `refine` is wired today.
2. The routine's **validate** step: target exists (`loops`/scan confirms `lean/code` — the exact inversion `entries.ts` performs), `probes.json` exists, model/harness known (unset → one question, best guess attached — the house interview pattern).
3. **Fly** step: for each probe, shell `loop eval --routine lean/code --probe <id> --n 3`. The routine watches nothing during flights.
4. **Evaluate** step: reads each run's `run.json`/`checks.json`/segments, renders verdicts with evidence.
5. **Report** step, what the developer sees:
   - A table: probe → verdict → tokens (in/out/reasoning) → time → steps flown / cycle passes → flags.
   - The three most load-bearing observations in prose ("sanity never flew on `add-env-flag`; the diff touches config only — is that a legal `stop-skip` path or a skipped gate?").
   - "First baseline recorded" (moment 1) or the delta report (moment 2).
   - Where everything lives: the run store path. Raw transcripts one command away.

**`@qtm eval lean.code fix the flaky retry in packages/x`** (ad-hoc): the routine shells `loop eval --routine lean/code --request "<request verbatim>" --n 1`. No probe exists, so the runner uses a synthetic probe: clean worktree, no setup, no mechanical checks — the verdict is judgment-only and is labeled as such. The developer sees the profile of that one flight, cost and discipline included, plus the natural next move offered: _promote this request into `probes.json`_ — turning ad-hoc usage into standing coverage.

**CI/CD terminal** (noted, not focus): `node apps/loop/dist/main.js eval --routine lean/code --n 3 --json` — identical runner, identical artifacts, no harness session for the orchestrator. A later concern: what CI asserts against (stored baselines? pass-set only?) is deliberately left open — it is the threshold question again, and the answer must stay "compare, never assert absolutely."

## 6. Risks — what this gets wrong if built naively

1. **Observer effect / Goodhart.** Eval instructions leaking into the flight session (flying the loop from inside the `core/eval` session, or a probe prompt that hints at scrutiny) measures a different system. The flight prompt is boilerplate plus the request — nothing else.
2. **Threshold creep.** After one good run, someone hardcodes "output < 30k." Model or variant changes shift every number silently; thresholds rot into false alarms and get ignored. The design's defense is structural: thresholds have no home.
3. **Comparing unlike runs.** Deltas across different models, thinking variants, harness versions, base refs, or changed probe files are all lies with confidence intervals. Every one of those is a recorded config key; every delta report must show its comparability preconditions or refuse.
4. **Transcript format coupling.** The `opencode session export` schema is not a contract; adapters per harness, version recorded per run, normalization verified against fixtures in jest. Claude Code's `stream-json` usage fields and Cursor's CLI (not installed on this machine — unverified) are the other two adapters.
5. **n=1 conclusions.** The single biggest statistical trap; the smoke/comparison distinction must be visible in the report, not just the flag.
6. **Legality misread as failure.** The grammar makes early exits, guarded skips, and branch variance _legal by design_ (`stop-skip`, `bugfix`'s reproduce guard). A naive evaluator scores legal paths as violations. Hence `legal-early-exit` as a probe field and path-variance as a first-class report item.
7. **Attribution conflation.** Flights go through `qtm` routing; a routing regression lands as a "loop failure." Record the first successful `leap` of the flight — the loop actually flown is data, and a misroute is its own signal, not the loop's.
8. **Sandbox realism.** Over-cleaned fixtures produce flights that pass and teach nothing. Pinned refs of the real monorepo are the honest default for bundled loops; probes mined from `docs/` records keep requests real.
9. **Working-tree destruction.** Without mandatory worktree isolation, the first `lean/code` eval run against a dirty checkout deletes someone's uncommitted work. Non-negotiable.
10. **Cost of evaluation itself.** n=3 × full suite × code-writing flights is minutes and real tokens. Smoke mode, per-probe tags, and explicit `--n` defaults are part of the contract, not optimizations for later.
11. **The evaluator grading its own team's work.** `core/eval` is authored by the same people as `lean/code`. Mechanical checks stay first-class and every judgment carries evidence quotes so verdicts are auditable rather than oracular.
12. **Subagent inflation misread.** Flywheel can spawn up to five children (`handoff.njk`); a naive total-token comparison punishes or rewards spawn behavior that the delta actually reflects. Per-agent attribution is mandatory in the segment structure.

## Open questions I could not resolve from the repo

- **Cursor flight mechanics** — `cursor-agent` is not installed here; its prompt/JSON-output flags are unverified. Adapter TBD.
- **Claude Code `stream-json` field mapping** to the internal token/time schema — flags exist (`claude -p --output-format stream-json --model`), exact usage-shape to verify at implementation.
- **Whether `opencode run --agent flywheel` can launch a `mode: subagent` agent as primary** (the flywheel agent is `mode: subagent` per its frontmatter). Default design routes flights through the `qtm` skill like a real user, which sidesteps this — but flight-via-flywheel would be higher fidelity for `agent`-kind loops and should be tested.
- **Run store location and git policy** — `.agents/quantm/eval/runs/` committed-summaries/ignored-transcripts is my recommendation; whether run summaries should also land in the `docs/` records tree (product memory, `docs search --path` coverage) is an owner taste decision with a real dogfooding upside.
- **Writer-authored probes** — whether `core/workflow` create should end with an optional "draft probes from the approved picture" step. It fits the interview material but is an appetite call against the writer's current scope.
- **Exact normalization of "reasoning" across harnesses** — opencode exposes `tokens.reasoning` and `cache.read` separately; whether Claude's stream-json reports equivalent thinking and cache-read granularity determines how comparable cross-harness agonizing metrics will be. Until verified, comparisons should be constrained to same-harness runs.
