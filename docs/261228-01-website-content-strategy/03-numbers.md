# numbers

## Competitors

### okf-memory.dev

- 80% fewer prompt tokens through progressive disclosure (in-memory BM25).
- 80.1% prompt token billing reduction on remote cloud APIs.
- Up to 5.2× faster time to first token on local models (Ollama, LM Studio, Qwen, Mistral).
- Knowledge search under 300µs; example run 268.4µs.
- Cold start under 4ms (pure Go binary, zero runtime dependencies).
- OpenAI cloud test, September 2026, `gpt-5.6-sol`:
  - 75.7% prompt context overhead reduction: 3,771 tokens → 917 tokens.
  - 2.4× faster time to first token: 11,565ms vs 27,213ms.
  - Total turn 43.0s vs 84.9s: 41.9s saved, 2.0× faster.
  - 100% policy adherence: 9 of 9 checks passed.
- Monolith context dump baseline: 3,771 tokens per turn.
- Vector-database alternatives (Mem0, Letta), per the same comparison: search latency 150–800ms; cold start 1.5–3.0s.
- Local models: monolith prefill latency 18s+ on Metal GPU; OKF query plus 300-token concept ingestion under 50ms.
- Architecture: 5 layers; OKF v0.3; Convention v0.1; release v0.9.2; MIT license.

### heybrain.io

Decision study, November 2026:

- Setup: Claude Code (Sonnet 5.5) and Codex (`gpt-6.2-sol`); six Python projects, 400–800 lines each; two chains of four sessions per project; 36 sessions per arm per agent; five arms per agent.
- Fresh session keeps earlier decisions: Claude Code 1 of 36 (97% broke); Codex 2 of 36 (94% broke).
- Vendor's own resume keeps decisions: Claude Code 35 of 36; Codex 36 of 36.
- HeyBrain brief at session start: Codex 36 of 36; Claude Code 33 of 36.
- Agent-maintained notes file: Claude Code 32 of 36; Codex 29 of 36.
- HeyBrain search tool: Claude Code 17 of 36; Codex 16 of 36; 17 tool calls in 36 sessions per agent.
- Feature tests alone passed 31–36 of 36 sessions in every arm.
- Token cost of the brief vs a fresh session: Codex +3% (range −5% to +7%); Claude Code +37% (range +4% to +91%).
- Brief vs warm-cache resume: Claude Code +38%; Codex +172%.
- Stated lesson: pushing memory into the session beat offering a tool the agent must remember to call.
- Stated limits: small projects, simulated user, one run per configuration, local test server, specs reviewed by the study agent, run by the team that builds HeyBrain.

Marketing claims:

- 92% fewer tokens per answer; 12× cheaper per question.
- Example: full history 167,862 tokens → 12,993 tokens; $0.339 → $0.029 per question.
- RAG vs long context: 89% fewer tokens at 92% accuracy, 60,000-character evidence budget.
- Long AI chats cost up to 12× more without prompt caching.
- 1,400+ teams; 14-day free trial; 9 connectors; 5.0 Product Hunt rating.

## Quantm

Compiled charter budget, `review.qtm` worked example (~4 chars per token):

- Full code-mode flight: ~425 unique tokens; charter ~366 of them.
- Just-in-time pages, paid once at their step: `ingest` ~13; `index-targets` ~14; `inspect-file` ~15 per audit round; `draft-remediation` ~17.
- Launch metadata: ~56 tokens, never delivered.
- Charter, decomposed: map skeleton ~200; cycle vocabulary ~50; inline bodies ~60; `halt` reasons ~29; guards ~22; title ~3.
- Dead prose emitted: zero; the grammar-faithful XML charter carries ~60.
- Docs-only flight, halting at `lint-docs`: ~366 tokens, no page loaded.
- Code diff, 5 files, confirmed findings: ~485 tokens.
- All-inline counterfactual: ~59 tokens of page prose become rent — ~2.4k token-reads over 40 messages.
- A 300-token charter over a 40-message flight: 12k token-reads.
- Leap overhead per page fetch: ~60–100 tokens (estimate).

First eval flight, `lean/code` on "write a hello world program":

- 92s; 8 steps.
- ~2,100 reasoning tokens resolving the test guard's two readings.
- Two soft failures; the full chain flew on an already-satisfied request; zero diff.

## Workflow numbers

Telemetry from one run: PRD to pull request.

### End to end

- 3 hours 20 minutes from requirements document to landed pull request (07:10 to 10:12).
- 2 phases, 7 commits, 6 review rounds, 5 operator inputs, 24 agents.
- Peak 9 agents in flight.
- 34 first-round blocking findings converged to zero standing.
- No failed agents, no rollbacks, no restarts.
- Plan committed 07:10:25; execution loop spawned 36 seconds later.
- Phase 2 dispatched only after phase 1 landed; phase 1's lint gate gated phase 2's own landing.

### Planning leg

- 18 minutes wall; 3 agents: 1 planner, 2 criteria authors in parallel.
- 17.7k output tokens across 6 artifacts: decision record, phased plan, 2 briefs, 2 criteria sets.
- 2,949 output tokens per artifact (derived).
- 9 criteria authored, each with an owner, a runnable check, a green clause, and a red clause.
- 2 live steering inputs from the operator, both answered immediately.

### Phase 1: freshness gate

- 86 minutes wall; 11 agents.
- 4 review rounds: 3 designed, 1 operator-sanctioned.
- Blocking findings by round: 19 → 1 → 3 → 0.
- Escalations: 2 windows, 5 items ruled (4 items, then the last standing finding).
- Timeline: build 15m (07:11); review round 1, 7 reviewers in parallel, 22m (07:31); fix pass with 4 escalations, 13m (07:54); rounds 2–3, 17m (08:10); operator rules on last finding, 6m (08:23); single-finding recheck, 6m (08:30); docs, commit, land, 5m (08:32).
- Criteria: backfill truth, convergence contract, armed gate, verdict names its mode.

### Phase 2: landing pipeline

- 95 minutes wall; 10 agents.
- 2 review rounds, closed under the cap.
- Blocking findings by round: 15 → 0.
- Escalations: 1 window, 3 plan-level items ruled.
- Timeline: build + research 32m (08:37); review round 1, 7 reviewers in parallel, 15m (09:09); fix pass with 3 escalations, 34m (09:24); review round 2, zero findings, 8m (09:58); closure, docs, land, 6m (10:06).
- Criteria: captured baseline, no body drift, record agreement, no ghost URLs, gate coverage.

### The fleet

- 24 agents on one machine; 3 on planning, 21 on execution.
- 1 planner, alive 18 minutes.
- 1 orchestrator, alive 181 minutes.
- 2 builders, 46 minutes active.
- 2 research agents, 13 minutes active.
- 14 reviewers, 177 minutes active: 4 standing reviewers by concern (mechanical checks, consumer impact, convention conformance, code reduction) plus role-matched reviewers.
- 2 documentation agents, 6 minutes active.
- 51 dispatches during execution.
- 24 sticky resumes: a reviewer's existing context reused per recheck round.
- 6 verbatim relays: verdicts, rulings, and closure signals moved word for word.
- Builder: 14 states under 7 entry conditions; re-entered through 7 declared guards across 4 event types.

### Review scrutiny

- 7 reviewers per panel, each on its own criteria slice.
- 34 round-1 blocking findings across both phases, every one located at file and line, with cause and fix classification.
- Duplication: the same stale-date fact appeared in up to 6 of 7 phase-1 verdicts; absent consolidation cost roughly 5 minutes of fix-churn.
- 1 contradiction: two reviewers classified the same construct in license vs escalating.
- 1 instrument race: two reviewer instruments wrote to the same workspace; cost 1 false lead and 1 discard order.

### Steering

- 5 operator inputs total: 2 live answers during planning, 3 rulings during execution.
- All 3 execution escalations were escalations on confusion: scope calls, policy calls, 1 ambiguous contract.
- 8 decision items answered in total: 4 + 1 in phase 1, 3 in phase 2.
- Response time: planning inputs immediate; phase 1 rulings ~5 minutes each; phase 2 ruling window ~14 minutes, including the builder's fix in flight.
- Every ruling relayed verbatim.

### Token breakdown

Recorded, by leg and token kind:

- Planning, 3 agents: 213,104 input; 17,693 output; 78,658 reasoning; 6,639,488 cache reads.
- Execution, 21 agents: 1,802,317 input; 317,829 output; 657,822 reasoning; 66,570,432 cache reads.
- Total, 24 agents: 2,015,421 input; 335,522 output; 736,480 reasoning; 73,209,920 cache reads.

Derived, non-cache tokens (input + output + reasoning):

- Total non-cache: 3,087,423 — planning 309,455 (10%), execution 2,777,968 (90%).
- Composition: input 2,015,421 (65.3%); reasoning 736,480 (23.9%); output 335,522 (10.9%).
- Per agent, all 24: ~128,643 non-cache — input ~83,976, reasoning ~30,687, output ~13,980.
- Per agent, planning: ~103,152 non-cache — input ~71,035, reasoning ~26,219, output ~5,898.
- Per agent, execution: ~132,284 non-cache — input ~85,825, reasoning ~31,325, output ~15,135.
- Output per agent, planning vs execution: ~5,898 vs ~15,135.

Derived, cache:

- Cache reads per non-cache token: ~23.7 (73,209,920 over 3,087,423).
- Cache reads per agent: ~3,050,413.
- Execution carries 90.9% of all cache reads.

Derived, rates:

- Execution non-cache tokens per wall-minute (181): ~15,347.
- Execution non-cache tokens per agent-minute (288): ~9,646.
- Execution cache reads per wall-minute: ~367,794.

Not in the record: per-agent and per-step token ledgers. They exist in the run's 24 session transcripts and are not published.

### Other economics

- Billing: zero per-token cost on this run's capacity; token volume is the real spend.
- Orchestrator reasoning dropped 4.5× from phase 1 to phase 2: 53.6k → 12.0k tokens.
- Resumed reviewer sessions: review cost per round fell each round; round 2 checks reused context instead of re-reading the workspace.

### Wall time, decomposed

- ~63 minutes of review-panel gates across 6 rounds.
- ~25 minutes of human ruling latency across 3 windows.
- ~93 minutes of build, fix, orchestration, and relays.
- 288 agent-minutes inside 181 minutes of wall.

### Limits of this run

- Sample size one; one model tier; one small plan.
- The 4.5× orchestrator reasoning drop is one data point.
- Human escalation latency dominated the phase 1 tail.
- Round-1 finding duplication is structural to independent reviewers; consolidation savings are estimated, not measured.

## References

- okf-memory.dev, benchmarks page and FAQ, release v0.9.2.
- heybrain.io, "AI Coding Agents Broke Earlier Decisions in Up to 97% of Sessions", November 30, 2026; homepage claims.
- `docs/261222-01-qtm-dsl/reports/03-improved/examples/03-prompt-engineering-token-economics/budget.md` — compiled charter budget.
- `docs/261222-01-qtm-dsl/reports/02-corrupt/03-prompt-engineering-token-economics.md` — leap overhead estimate.
- `docs/261214-02-loop-eval/04-eval-changelog.md` — first eval flight.
- The flight record — workflow telemetry.
