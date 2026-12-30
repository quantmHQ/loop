# numbers

## Competitors

### okf-memory.dev

- 80% fewer prompt tokens via progressive disclosure.
- 80.1% prompt token billing reduction on remote cloud APIs.
- Up to 5.2× faster first token on local models.
- Knowledge search under 300µs (example: 268.4µs).
- Cold start under 4ms.
- OpenAI cloud test, September 2026, `gpt-5.6-sol`:
  - Prompt context 3,771 → 917 tokens.
  - First token 11,565ms vs 27,213ms (2.4×).
  - Turn 43.0s vs 84.9s.
  - Policy adherence 9/9 checks.
- Mem0/Letta, same comparison: search 150–800ms; cold start 1.5–3.0s.
- Local models: monolith prefill 18s+ on Metal GPU; under 50ms with OKF.
- OKF v0.3; Convention v0.1; release v0.9.2; MIT.

### heybrain.io

Decision study, November 2026. Claude Code (Sonnet 5.5) and Codex (`gpt-6.2-sol`); six projects, 400–800 lines; 36 sessions per arm per agent; five arms.

Decisions kept, of 36 (Claude Code, Codex):

- Fresh session: 1, 2.
- Vendor resume: 35, 36.
- HeyBrain brief at session start: 33, 36.
- Agent-maintained notes file: 32, 29.
- HeyBrain search tool: 17, 16 (17 calls in 36 sessions).

- Feature tests alone passed in 31–36 of 36, every arm.
- Brief vs fresh session tokens: Codex +3%; Claude Code +37%.
- Brief vs warm resume tokens: Claude Code +38%; Codex +172%.
- Limits, theirs: small projects, simulated user, one run per arm, run by HeyBrain.

Marketing claims:

- 92% fewer tokens per answer; 12× cheaper per question.
- Full history 167,862 → 12,993 tokens; $0.339 → $0.029 per question.
- RAG vs long context: 89% fewer tokens at 92% accuracy.
- 1,400+ teams; 14-day trial; 9 connectors.

## Quantm Workflow Numbers

One run, PRD to pull request.

### End to end

- 3h20m, 07:10 to 10:12.
- 2 phases, 7 commits, 6 review rounds, 5 operator inputs, 24 agents, peak 9 in flight.
- 34 round-1 blocking findings → 0.
- 0 failed agents, rollbacks, or restarts.
- Plan committed 07:10:25; execution spawned 36s later.

### Planning leg

- 18 min wall; 3 agents (1 planner, 2 criteria authors).
- 17.7k output tokens, 6 artifacts.
- 9 criteria, each with owner, runnable check, green clause, red clause.
- 2 operator inputs, both immediate.

### Phase 1: freshness gate

- 86 min wall; 11 agents.
- 4 review rounds (1 operator-sanctioned).
- Blocking findings by round: 19 → 1 → 3 → 0.
- Escalations: 2 windows, 5 items.
- Build 15m (07:11); review 1, 7 reviewers, 22m (07:31); fix, 13m (07:54); reviews 2–3, 17m (08:10); ruling, 6m (08:23); recheck, 6m (08:30); land, 5m (08:32).
- Criteria: backfill truth, convergence contract, armed gate, verdict names its mode.

### Phase 2: landing pipeline

- 95 min wall; 10 agents.
- 2 review rounds, closed under the cap.
- Blocking findings by round: 15 → 0.
- Escalations: 1 window, 3 items.
- Build + research 32m (08:37); review 1, 7 reviewers, 15m (09:09); fix, 34m (09:24); review 2, zero findings, 8m (09:58); land, 6m (10:06).
- Criteria: captured baseline, no body drift, record agreement, no ghost URLs, gate coverage.

### Fleet

- 24 agents, one machine: 3 planning, 21 execution.
- 1 planner, 18 min.
- 1 orchestrator, 181 min.
- 2 builders, 46 min active.
- 2 research agents, 13 min active.
- 14 reviewers, 177 min active: 4 standing (mechanical checks, consumer impact, convention conformance, code reduction), rest role-matched.
- 2 documentation agents, 6 min active.
- 51 dispatches; 24 sticky resumes; 6 verbatim relays.
- Builder: 14 states, 7 entry conditions, 7 guards, 4 event types.

### Review scrutiny

- 7 reviewers per panel, one criteria slice each.
- 34 round-1 blocking findings, each at file and line.
- Duplication: one fact in up to 6 of 7 phase-1 verdicts; ~5 min fix-churn.
- 1 reviewer contradiction; 1 instrument race (1 false lead, 1 discard order).

### Steering

- 5 operator inputs: 2 planning, 3 execution.
- 8 decision items: 5 in phase 1, 3 in phase 2.
- Response: planning immediate; phase 1 ~5 min per ruling; phase 2 ~14 min.

### Token breakdown

#### Recorded

- Planning, 3 agents: 213,104 input; 17,693 output; 78,658 reasoning; 6,639,488 cache reads.
- Execution, 21 agents: 1,802,317 input; 317,829 output; 657,822 reasoning; 66,570,432 cache reads.
- Total, 24 agents: 2,015,421 input; 335,522 output; 736,480 reasoning; 73,209,920 cache reads.

#### Derived

- Per agent, all 24: input ~83,976; output ~13,980; reasoning ~30,687; cache reads ~3,050,413.
- Per agent, planning: input ~71,035; output ~5,898; reasoning ~26,219; cache reads ~2,213,163.
- Per agent, execution: input ~85,825; output ~15,135; reasoning ~31,325; cache reads ~3,170,021.
- Execution share, per kind: input 89.4%; output 94.7%; reasoning 89.3%; cache reads 90.9%.
- Execution per wall-minute (181): input ~9,958; output ~1,756; reasoning ~3,634; cache reads ~367,794.
- Execution per agent-minute (288): input ~6,258; output ~1,104; reasoning ~2,284; cache reads ~231,147.
- Orchestrator reasoning 53.6k → 12.0k between phases (4.5×).

#### Not in the record

- Per-agent and per-step token ledgers; they exist in the run's 24 session transcripts.

### Economics

- Billing: $0 per-token on this run's capacity.
- Reviewer cost per round fell with sticky resumes.

Priced at list, 2026-12-30: standard tier, no batch discount; `input` uncached; reasoning at the output rate; cache writes excluded (not in the record); OpenAI short-context tier; Hydrogen cache read at 5% of input (row not rendered). Billed output = output + reasoning. Planning on the flagship, execution on the tier below.

#### Anthropic: Fable 5.2 plans, Opus 5.6 executes

- Fable 5.2: $8 input / $40 output / $0.20 cache read per MTok.
- Opus 5.6: $4 / $20 / $0.20.
- Planning: input $1.70; output $3.85; cache reads $1.33 → $6.89.
- Execution: input $7.21; output $19.51; cache reads $13.31 → $40.03.
- Run: $46.92.

#### Google: Neon plans, Hydrogen executes

- Neon: $3 / $15 / $0.15.
- Hydrogen: $1.50 / $7.50 / $0.075.
- Planning: $0.64; $1.45; $1.00 → $3.08.
- Execution: $2.70; $7.32; $4.99 → $15.01.
- Run: $18.09.

#### OpenAI: GPT-6.3 Astra plans, GPT-6.2 Sol executes

- GPT-6.3 Astra: $8 / $40 / $0.40.
- GPT-6.2 Sol: $2 / $10 / $0.10.
- Planning: $1.70; $3.85; $2.66 → $8.21.
- Execution: $3.60; $9.76; $6.66 → $20.02.
- Run: $28.23.

### Wall time

- Review gates: ~63 min across 6 rounds.
- Human ruling latency: ~25 min across 3 windows.
- Build, fix, orchestration, relays: ~93 min.
- 288 agent-minutes in 181 min of wall.

### Limits

- n=1; one model tier; one small plan.
- Escalation latency dominated the phase-1 tail.
- Consolidation savings estimated, not measured.

## References

- okf-memory.dev, benchmarks and FAQ, v0.9.2.
- heybrain.io, "AI Coding Agents Broke Earlier Decisions in Up to 97% of Sessions", 2026-11-30; homepage.
- The flight record — workflow telemetry.
- platform.claude.com/docs/en/about-claude/pricing; ai.google.dev/gemini-api/docs/pricing; platform.openai.com/docs/pricing — list prices, 2026-12-30.
