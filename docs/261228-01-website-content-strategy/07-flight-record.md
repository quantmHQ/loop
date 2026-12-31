# From PRD to Pull Request: the flight record

The requirements document committed at 07:10. The pull request landed at 10:12. Between those commits: two phases, seven commits, six review rounds, two live planning inputs, three automated OKF-grounded architect rulings, and twenty-four agents.

The job was two dependent features for a marketing website: content freshness automation (proving every public page date from git history behind a lint-time gate that degrades cleanly when history is unavailable) and migrating the landing page onto the pipeline that record drives, byte-identical in rendered output.

Planning took 18 minutes — one planner, two criteria authors in parallel, 17.7k output tokens. Execution took 181 minutes of wall time and 288 agent-minutes — one orchestrator, peak nine agents in flight, 34 first-round review findings converged to zero standing, zero human interruptions. No failed agents, no rollbacks, no restarts.

Control plane for both legs: Quantm's context engineering framework — a three-construct markdown grammar (`step`, `cycle`, `condition`) and three harness primitives (`fork`, `signal`, `join`), with zero custom Python or TypeScript orchestration code and no external scheduler. Every number below is telemetry from the run: session transcripts, per-agent token accounting, and message timestamps.

## Result

- Subject: the marketing website — content freshness automation, meaning every public page date proven from repository history and enforced by a lint-time gate that degrades honestly when history is unavailable; plus the landing page migrated onto the content pipeline that record drives, byte-identical in rendered output.
- Delivery: a multiphase plan, end to end — one PRD in; decision-and-plan, two phase briefs, automated evaluation criteria, and two change records out — landed in dependency order as one pull request.
- Verification: every phase passed through a parallel review pipeline and closed with zero blocking findings standing.
- Attention required: two live steering inputs during planning, then zero human involvement across three hours of execution — all three execution escalation windows were ruled automatically by an Architect grounded in the repository's Open Knowledge Format (OKF) graph.

## The run at a glance

```mermaid
gantt
 dateFormat HH:mm
 axisFormat %H:%M
 section Planning
 Planner enriches and phases, criteria authors run in parallel :done, p1, 06:51, 18m
 section Phase 1 - freshness gate
 Build in isolated workspace :done, b1, 07:11, 15m
 Review round 1 - 7 reviewers in parallel :done, r1, 07:31, 22m
 Fix pass, escalate 4 items, architect rules via OKF :crit, f1, 07:54, 13m
 Review rounds 2-3 :done, r2, 08:10, 17m
 Architect rules on last finding via OKF :crit, f2, 08:23, 6m
 Single-finding recheck, closed :done, r4, 08:30, 6m
 Docs, commit, land :done, d1, 08:32, 5m
 section Phase 2 - landing pipeline
 Build + research :done, b2, 08:37, 32m
 Review round 1 - 7 reviewers in parallel :done, r5, 09:09, 15m
 Fix pass, escalate 3 items, architect rules via OKF :crit, f3, 09:24, 34m
 Review round 2 - zero findings :done, r6, 09:58, 8m
 Closure, docs, land :done, d2, 10:06, 6m
```

|                   | Planning               | Phase 1: freshness gate                | Phase 2: landing pipeline         |
| ----------------- | ---------------------- | -------------------------------------- | --------------------------------- |
| Wall time         | 18 min                 | 86 min                                 | 95 min                            |
| Agents            | 3                      | 11                                     | 10                                |
| Review rounds     | —                      | 4 (3 designed, 1 architect-sanctioned) | 2 (closed under the cap)          |
| Blocking findings | —                      | 19 → 0                                 | 15 → 0                            |
| Rulings           | 2 live steering inputs | 2 architect windows (OKF), 5 items     | 1 architect window (OKF), 3 items |

End to end: 3 hours 20 minutes from requirements document to landed PR. The plan committed at 07:10:25; the execution loop spawned 36 seconds later. Phase 2 dispatched only after Phase 1 landed — and the lint gate that Phase 1 built gated Phase 2's own landing: the run's first product verified its second.

## The fleet

Twenty-four agents, one machine `[TK: confirm whether the OKF-grounded Architect ran as an additional agent outside the 24-agent telemetry or inside one of those sessions]`. Drawn end to end — planning leg, then the delivery loop both phases ran:

```mermaid
stateDiagram-v2
 state planning {
  [*] --> Enrich : source doc in
  Enrich --> Phase : OKF knowledge + deps + budget
  Phase --> Criteria : fork 2 criteria authors
  Criteria --> [*] : decision + plan + briefs, committed
 }
 state delivery {
  [*] --> Dispatch : fork builder + research
  Dispatch --> Build
  Build --> ExitReport : every order built
  state Review {
   [*] --> Check : each reviewer, own criteria slice
   Check --> Verdict : pass / warning / blocking
   Verdict --> [*]
  }
  ExitReport --> Review : fork 7 reviewers
  Review --> Relay : verdicts verbatim
  Relay --> Fix : blocking findings stand
  Fix --> ExitReport : resolved in license
  Relay --> Escalate : out-of-license or ambiguous
  Escalate --> Relay : architect ruling (OKF), verbatim
  Relay --> Seal : closure gate - every verdict in, zero blocking
  Seal --> ChangeRecord : docs agent
  ChangeRecord --> Land : commit + workspace released
  Land --> Dispatch : next phase ready
  Land --> [*] : every phase landed - PR
 }
 planning --> delivery : handoff - 36 s
```

| Role                 | Count | Lives for      | Job                                                                                                                                                                  |
| -------------------- | ----- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Planner              | 1     | 18 min         | Enrich the PRD from repository knowledge, phase the work, author the test criteria                                                                                   |
| Orchestrator         | 1     | 181 min        | Holds the plan graph and the ledger: dispatch, panels, relays, escalations, landing                                                                                  |
| Builders             | 2     | 46 min active  | Implement one node each in an isolated workspace; fix against verdicts                                                                                               |
| Research agents      | 2     | 13 min active  | Ground each phase in the codebase before code; amend the work order with observed facts                                                                              |
| Reviewers            | 14    | 177 min active | Four standing reviewers by concern (mechanical checks, consumer impact, convention conformance, code reduction) plus role-matched reviewers the plan's criteria name |
| Documentation agents | 2     | 6 min active   | Change records                                                                                                                                                       |

Fifty-one dispatches carried execution. Twenty-four were resumes of a reviewer's existing context — sticky sessions, so each recheck round reuses what the last one learned. Six were verbatim relays: verdicts, rulings, and closure signals move through the orchestrator word for word, never summarized. Nothing edits a finding's language, including the architect.

## What ran it: grammar and three primitives

The orchestrator is not a hand-coded program. The control plane is a plain-markdown grammar — three constructs — evaluated by an agent reading its charter:

- `step` — ordered sequence; instructions load per step name.
- `cycle` — guarded repetition: closure authority named in plain language, state carried across rounds, a round cap, a declared overflow action.
- `condition` — declared selection: every branch named by a guard, and a guard is a checkable sentence. There is no expression evaluator anywhere.

Under it, the harness offers three primitives: fork an agent, signal a live one, join on its result. Concurrency is a declared ceiling that dispatch respects. The run is the grammar's failure-mode table, demonstrated — every lever has an observed counterpart:

| Grammar lever                   | Prevents                       | Observed                                                                                                                             |
| ------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `until` names closure authority | A worker declaring itself done | Both closure gates fired only when every verdict was in and zero blocking findings stood                                             |
| `limit` + `overflow`            | Runaway rounds                 | Phase 1 hit the three-round cap; overflow engaged; the extra round was an architect ruling — a reserved extension, not improvisation |
| `carry`                         | Lost state across rounds       | The verdict ledger survived 4 rounds and 2 phases                                                                                    |
| `resume` delta rule             | Blind re-checking              | 24 sticky resumes; each round cost less than the last                                                                                |
| `each` (control-plane cursor)   | Skipped or doubled work        | Phases landed in dependency order; file locks held; zero conflicts across 7 commits                                                  |
| Guards name every path          | Improvised branching           | The builder re-entered through 7 declared guards across 4 event types, never off-script                                              |
| Verbatim relay contracts        | Language drift between agents  | 6 relays, byte-identical payloads; rulings and verdicts keep their authors' words                                                    |

## Three state machines

The run is not a chat. Each agent class runs a fixed machine; the orchestrator's transitions carry the whole delivery.

### Orchestrator

Ingest plan → dispatch ready phase → review cycle (form panel → collect verdicts → relay to builder) → escalation path (route out-of-scope or ambiguous findings to the OKF-grounded architect, relay ruling verbatim) → closure gate → finalize and land → release locks, dispatch next phase.

The closure gate is a condition, not a judgment: every expected review verdict is in, and zero blocking findings stand. The review cycle is capped at three rounds; a fourth ran once, on explicit architect sanction. The ledger holds node states, round numbers, file locks, and each reviewer's session identity for resumption.

### Builder

Fourteen states under seven entry conditions: prepare → research → implement → reconcile deltas → exit report; then, per event received: fix against verdicts → verify every finding resolved → exit; or apply architect rulings and exit; or, on closure: final sanity pass → documentation → change record → seal.

```mermaid
stateDiagram-v2
 [*] --> Prepare : first spawn
 Prepare --> Implement : research amends the brief
 Implement --> ExitReport : every order built
 ExitReport --> PanelReview : orchestrator forms panel
 PanelReview --> Fix : verdicts relayed, blocking findings stand
 Fix --> ExitReport : every finding resolved or escalated
 ExitReport --> PanelReview : recheck, sticky sessions
 PanelReview --> Rulings : out-of-license or ambiguous
 Rulings --> Fix : architect rules (OKF), relayed verbatim
 PanelReview --> Seal : closure gate - all verdicts in, zero blocking
 Seal --> [*] : docs, commit, landed
```

The builder escalates instead of guessing. A wrong premise, a scope question, an out-of-license fix: it stops that decision and returns it upward. Three escalations occurred; all eight underlying decision items were resolved automatically by the architect grounded in OKF.

### Reviewer

Each reviewer loads its assigned criteria, writes or reuses the instrument that runs each check, executes it, and returns a verdict of pass, warning, or blocking finding — located at file and line, with cause and fix classification. Standing reviewers never run each other's checks. Role-matched reviewers judge only the criteria their plan role names.

## The scrutiny, shown

One of the nineteen, at the resolution the panel returned it:

> Both files carry their creation stamp, November 22, while a November 26 commit substantively edited both description lines — real content under the plan's own strip rule. Git truth is November 26; both stamps are four days stale; a repair write is required. Instrument: day-granularity compare of frontmatter against each file's last content commit, run against the worktree's real history. Fix classification: in license — restamp both to their commit truth, prose format preserved.

Each of the seven reviewers returned this shape: location at file and line, cause, fix classified in license or escalating, criterion cited from the plan. The round's mechanics:

```mermaid
sequenceDiagram
 participant O as Orchestrator
 participant B as Builder
 participant P as Panel - 7 reviewers
 participant A as Architect (OKF)
 B->>O: exit report - implemented
 O->>P: fork 7 reviewers - criteria slice + workspace
 P-->>O: 7 verdicts - 19 blocking findings
 O->>B: relay all verdicts verbatim
 B->>B: fix pass - in-license findings
 B->>A: escalate 4 items out of license
 A->>O: OKF-grounded rulings - about 5 minutes
 O->>B: rulings verbatim
 O->>P: recheck - resume the same 7 sessions
 P-->>O: round 2 - 1 finding standing
 Note over O,P: round 3 returns it - architect rules - round 4 single-finding recheck closes at zero
```

| Round | Phase 1 blocking | Phase 2 blocking |
| ----- | ---------------- | ---------------- |
| 1     | 19               | 15               |
| 2     | 1                | 0                |
| 3     | 3                | — (closed)       |
| 4     | 0                | —                |

The nine criteria the planner authored, which the panels executed: backfill truth, convergence contract, armed gate, verdict names its mode (Phase 1); captured baseline, no body drift, record agreement, no ghost URLs, gate coverage (Phase 2). Each carries an owner, a runnable check, a green clause, and a red clause. Phase 2's round 2 is the clean case: seven reviewers, zero findings, first recheck.

Three findings from the investigation that a summary would hide:

- Reviewers overlapped: the same stale-date fact appeared in up to six of seven Phase 1 verdicts, each reviewer re-deriving the same repository forensics independently. The panel converged anyway — but a consolidation pass before the builder sees verdicts is the next designed improvement, and its absence cost roughly five minutes of fix-churn in Phase 1.
- Two reviewers contradicted each other once: one classified a finding in license, the other escalating, on the same construct. The verbatim-relay contract delivered both; the builder resolved the conflict; the pattern argues for declared conflicts between reviewer scopes at planning time.
- Two reviewer instruments raced on the same workspace once, leaving stray uncommitted writes the release reviewer then had to flag as foreign. Real cost: one false lead, one discard order. The fix is already designed — instruments write outside the product tree.

A run that hides its bends is not evidence.

## Steering: automated via OKF, zero human stops in execution

After two live planning inputs `[TK: confirm whether the 2 planning inputs were human answers or also automated]`, execution ran with zero human intervention. All three execution escalations — scope calls, policy calls, one ambiguous contract — were raised by the builder with exact referents and ruled automatically by the Architect grounded in the repository's OKF knowledge graph.

| When           | Authority       | Input                                                                    | Window                                                  | Effect                                                          |
| -------------- | --------------- | ------------------------------------------------------------------------ | ------------------------------------------------------- | --------------------------------------------------------------- |
| Planning, live | Human `[TK]`    | Answered the lint-engine design question with two doc pointers           | immediate                                               | Planner fetched both documents, folded the answer into the plan |
| Planning, live | Human `[TK]`    | Confirmed the tool covers the page format                                | immediate                                               | Plan finalized                                                  |
| Phase 1        | Architect (OKF) | Ruled 4 escalation items: by-design close, approve deletion, scope calls | ~5 min                                                  | Rulings applied, review round 2 launched                        |
| Phase 1        | Architect (OKF) | Ruled the last standing finding: one-line fix, applied at the boundary   | ~5 min                                                  | One-line fix applied, single-finding recheck, phase closed      |
| Phase 2        | Architect (OKF) | Ruled 3 plan-level items                                                 | ~14 min _(window includes the builder's fix in flight)_ | Rulings applied, one recheck round, closed at zero findings     |

Every ruling was relayed into the builder's session verbatim — the panel's verdict language and the architect's ruling language are contracts, not summaries.

## The economics

Billing recorded zero per-token cost on this run's capacity; token volumes are the real spend.

| Leg                  | Input     | Output  | Reasoning | Cache reads |
| -------------------- | --------- | ------- | --------- | ----------- |
| Planning, 3 agents   | 213,104   | 17,693  | 78,658    | 6,639,488   |
| Execution, 21 agents | 1,802,317 | 317,829 | 657,822   | 66,570,432  |
| Total, 24 agents     | 2,015,421 | 335,522 | 736,480   | 73,209,920  |

### List-price cost equivalents

Priced at published list rates on December 30, 2026 (standard tier, no batch discount, `input` uncached, reasoning at the output rate, cache writes excluded because not in the record, flagship model planning and next tier down executing):

| Provider pair                            | Planning | Execution | Total run |
| ---------------------------------------- | -------- | --------- | --------- |
| Google (`Neon` / `Hydrogen`)             | $3.08    | $15.01    | $18.09    |
| OpenAI (`GPT-6.3 Astra` / `GPT-6.2 Sol`) | $8.21    | $20.02    | $28.23    |
| Anthropic (`Fable 5.2` / `Opus 5.6`)     | $6.89    | $40.03    | $46.92    |

Two behaviors worth reading in these numbers. Resumed reviewer sessions kept review cost per round falling — round 2 checks reused context instead of re-reading the workspace. And the orchestrator's reasoning dropped 4.5× from Phase 1 to Phase 2 (53.6k → 12.0k tokens): the ledger's second pass is cheaper than its first. The loop learned inside one run.

Planning spent 17.7k output tokens on six artifacts — decision record, phased plan, two briefs, two criteria sets. YAGNI shows in the spend: no scaffolding phases, no speculative tooling, nothing commissioned for later — the plan authored exactly nine criteria and the fleet flew exactly those.

Wall time, decomposed: ~63 minutes of review-panel gates across six rounds, ~25 minutes of OKF-grounded architect ruling windows across three escalations, ~93 minutes of build, fix, orchestration, and relays. The 288 agent-minutes sit inside that wall — parallelism is the difference between what the machine spent and what the team waited.

## What held; what one run cannot prove

Held, measurably:

- No failed agents, no rollbacks, no re-created sessions across 51 dispatches and 24 agents.
- Dependency order and single-writer file locks enforced across both phases; no merge conflicts.
- Convergence: 34 round-1 blocking findings resolved to zero at closure, every finding located, classified, and fixed in license or ruled by the OKF-grounded architect.
- Verbatim contracts held at every boundary: verdicts, escalations, and rulings moved unchanged through the orchestrator.
- The control plane held together with Quantm's grammar and charters alone — no hand-coded engine to debug, no external state store to corrupt, nothing to restart.

One run proves the mechanism flew; it does not prove the cost curve. The caveats:

- Sample size one, one model tier, one small plan. The 4.5× orchestrator reasoning drop is one data point.
- Escalation ruling windows dominated the Phase 1 tail; a plan with fewer ambiguity escalations would time differently.
- Round-1 finding duplication is structural — reviewers are scoped to be independent. Consolidation before relay is the proposed next step, and its savings are estimated, not yet measured.

## References

- [03-numbers.md](03-numbers.md) — published list-price cost calculations (December 30, 2026)
- [04-prd-to-pr-flight.md](04-prd-to-pr-flight.md) — source flight telemetry and diagrams
- [06-home.md](06-home.md) — homepage context engineering framework positioning
