<script>
  import comic from './flight-record-comic-1360.webp';
  import comic2x from './flight-record-comic.webp';
  import timeline from './flight-record-timeline-1360.webp';
  import timeline2x from './flight-record-timeline.webp';
</script>

# From PRD to Pull Request: the flight record

The requirements document committed at 07:10. The pull request landed at 10:12. Between those commits: two phases, seven commits, six review rounds, two live planning inputs, three automated OKF-grounded planner rulings, and twenty-four agents.

The job was two dependent features for a marketing website: content freshness automation (proving every public page date from git history behind a lint-time gate that degrades cleanly when history is unavailable) and migrating the landing page onto the pipeline that record drives, byte-identical in rendered output.

Planning took 18 minutes — one planner, two criteria authors in parallel, 17.7k output tokens. Execution took 181 minutes of wall time and 288 agent-minutes — one orchestrator, peak nine agents in flight, 34 first-round review findings converged to zero standing, zero human interruptions. No failed agents, no rollbacks, no restarts.

Control plane for both legs: Quantm's context engineering framework — a three-construct markdown grammar (`step`, `cycle`, `condition`) and three harness primitives (`fork`, `signal`, `join`), with zero custom Python or TypeScript orchestration code and no external scheduler. Every number below is telemetry from the run: session transcripts, per-agent token accounting, and message timestamps.

## Result

- Subject: the marketing website — content freshness automation, meaning every public page date proven from repository history and enforced by a lint-time gate that degrades honestly when history is unavailable; plus the landing page migrated onto the content pipeline that record drives, byte-identical in rendered output.
- Delivery: a multiphase plan, end to end — one PRD in; decision-and-plan, two phase briefs, automated evaluation criteria, and two change records out — landed in dependency order as one pull request.
- Verification: every phase passed through a parallel review pipeline and closed with zero blocking findings standing.
- Attention required: two live steering inputs during planning, then zero human involvement across three hours of execution — all three execution escalation windows were ruled automatically by the planner grounded in the repository's Open Knowledge Format (OKF) graph.

## The run at a glance

<a href={timeline2x}>
  <img
    src={timeline}
    srcset="{timeline} 1360w, {timeline2x} 2720w"
    sizes="(max-width: 1023px) 100vw, 1344px"
    alt="Timeline of the run, 06:50 to 10:15: planning, then Phase 1's build, reviews, fix passes and landing from 07:11 to 08:37, then Phase 2's from 08:37 to its zero-finding close."
    width="2720"
    height="1530"
    loading="lazy"
  />
</a>

<table>
  <thead>
    <tr>
      <th scope="col"></th>
      <th scope="col">Planning</th>
      <th scope="col">Phase 1: freshness gate</th>
      <th scope="col">Phase 2: landing pipeline</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Wall time</th>
      <td data-label="Planning">18 min</td>
      <td data-label="Phase 1: freshness gate">86 min</td>
      <td data-label="Phase 2: landing pipeline">95 min</td>
    </tr>
    <tr>
      <th scope="row">Agents</th>
      <td data-label="Planning">3</td>
      <td data-label="Phase 1: freshness gate">11</td>
      <td data-label="Phase 2: landing pipeline">10</td>
    </tr>
    <tr>
      <th scope="row">Review rounds</th>
      <td data-label="Planning">—</td>
      <td data-label="Phase 1: freshness gate">4 (3 designed, 1 planner-sanctioned)</td>
      <td data-label="Phase 2: landing pipeline">2 (closed under the cap)</td>
    </tr>
    <tr>
      <th scope="row">Blocking findings</th>
      <td data-label="Planning">—</td>
      <td data-label="Phase 1: freshness gate">19 → 0</td>
      <td data-label="Phase 2: landing pipeline">15 → 0</td>
    </tr>
    <tr>
      <th scope="row">Rulings</th>
      <td data-label="Planning">2 live steering inputs</td>
      <td data-label="Phase 1: freshness gate">2 planner windows (OKF), 5 items</td>
      <td data-label="Phase 2: landing pipeline">1 planner window (OKF), 3 items</td>
    </tr>
  </tbody>
</table>

End to end: 3 hours 20 minutes from requirements document to landed PR. The plan committed at 07:10:25; the execution loop spawned 36 seconds later. Phase 2 dispatched only after Phase 1 landed — and the lint gate that Phase 1 built gated Phase 2's own landing: the run's first product verified its second.

## The fleet

Twenty-four agents, one machine. Drawn end to end — planning leg, then the delivery loop both phases ran:

<a href={comic2x}>
  <img
    src={comic}
    srcset="{comic} 1360w, {comic2x} 2720w"
    sizes="(max-width: 1023px) 100vw, 1344px"
    alt="From proposal to done: an eighteen-panel comic of the run, from the proposal arriving to the final recheck clearing at zero issues."
    width="2720"
    height="1530"
    loading="lazy"
  />
</a>

<table>
  <thead>
    <tr>
      <th scope="col">Role</th>
      <th scope="col">Count</th>
      <th scope="col">Lives for</th>
      <th scope="col">Job</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Planner</th>
      <td data-label="Count">1</td>
      <td data-label="Lives for">18 min</td>
      <td data-label="Job">Enrich the PRD from repository knowledge, phase the work, author the test criteria</td>
    </tr>
    <tr>
      <th scope="row">Orchestrator</th>
      <td data-label="Count">1</td>
      <td data-label="Lives for">181 min</td>
      <td data-label="Job">Holds the plan graph and the ledger: dispatch, panels, relays, escalations, landing</td>
    </tr>
    <tr>
      <th scope="row">Builders</th>
      <td data-label="Count">2</td>
      <td data-label="Lives for">46 min active</td>
      <td data-label="Job">Implement one node each in an isolated workspace; fix against verdicts</td>
    </tr>
    <tr>
      <th scope="row">Research agents</th>
      <td data-label="Count">2</td>
      <td data-label="Lives for">13 min active</td>
      <td data-label="Job">Ground each phase in the codebase before code; amend the work order with observed facts</td>
    </tr>
    <tr>
      <th scope="row">Reviewers</th>
      <td data-label="Count">14</td>
      <td data-label="Lives for">177 min active</td>
      <td data-label="Job">Four standing reviewers by concern (mechanical checks, consumer impact, convention conformance, code reduction) plus role-matched reviewers the plan's criteria name</td>
    </tr>
    <tr>
      <th scope="row">Documentation agents</th>
      <td data-label="Count">2</td>
      <td data-label="Lives for">6 min active</td>
      <td data-label="Job">Change records</td>
    </tr>
  </tbody>
</table>

Fifty-one dispatches carried execution. Twenty-four were resumes of a reviewer's existing context — sticky sessions, so each recheck round reuses what the last one learned. Six were verbatim relays: verdicts, rulings, and closure signals move through the orchestrator word for word, never summarized. Nothing edits a finding's language, including the planner.

## What ran it: grammar and three primitives

The orchestrator is not a hand-coded program. The control plane is a plain-markdown grammar — three constructs — evaluated by an agent reading its charter:

- `step` — ordered sequence; instructions load per step name.
- `cycle` — guarded repetition: closure authority named in plain language, state carried across rounds, a round cap, a declared overflow action.
- `condition` — declared selection: every branch named by a guard, and a guard is a checkable sentence. There is no expression evaluator anywhere.

Under it, the harness offers three primitives: fork an agent, signal a live one, join on its result. Concurrency is a declared ceiling that dispatch respects. The run is the grammar's failure-mode table, demonstrated — every lever has an observed counterpart:

<table>
  <thead>
    <tr>
      <th scope="col">Grammar lever</th>
      <th scope="col">Prevents</th>
      <th scope="col">Observed</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row"><code>until</code> names closure authority</th>
      <td data-label="Prevents">A worker declaring itself done</td>
      <td data-label="Observed">Both closure gates fired only when every verdict was in and zero blocking findings stood</td>
    </tr>
    <tr>
      <th scope="row"><code>limit</code> + <code>overflow</code></th>
      <td data-label="Prevents">Runaway rounds</td>
      <td data-label="Observed">Phase 1 hit the three-round cap; overflow engaged; the extra round was a planner ruling — a reserved extension, not improvisation</td>
    </tr>
    <tr>
      <th scope="row"><code>carry</code></th>
      <td data-label="Prevents">Lost state across rounds</td>
      <td data-label="Observed">The verdict ledger survived 4 rounds and 2 phases</td>
    </tr>
    <tr>
      <th scope="row"><code>resume</code> delta rule</th>
      <td data-label="Prevents">Blind re-checking</td>
      <td data-label="Observed">24 sticky resumes; each round cost less than the last</td>
    </tr>
    <tr>
      <th scope="row"><code>each</code> (control-plane cursor)</th>
      <td data-label="Prevents">Skipped or doubled work</td>
      <td data-label="Observed">Phases landed in dependency order; file locks held; zero conflicts across 7 commits</td>
    </tr>
    <tr>
      <th scope="row">Guards name every path</th>
      <td data-label="Prevents">Improvised branching</td>
      <td data-label="Observed">The builder re-entered through 7 declared guards across 4 event types, never off-script</td>
    </tr>
    <tr>
      <th scope="row">Verbatim relay contracts</th>
      <td data-label="Prevents">Language drift between agents</td>
      <td data-label="Observed">6 relays, byte-identical payloads; rulings and verdicts keep their authors' words</td>
    </tr>
  </tbody>
</table>

## Three state machines

The run is not a chat. Each agent class runs a fixed machine; the orchestrator's transitions carry the whole delivery.

### Orchestrator

Ingest plan → dispatch ready phase → review cycle (form panel → collect verdicts → relay to builder) → escalation path (route out-of-scope or ambiguous findings to the OKF-grounded planner, relay ruling verbatim) → closure gate → finalize and land → release locks, dispatch next phase.

The closure gate is a condition, not a judgment: every expected review verdict is in, and zero blocking findings stand. The review cycle is capped at three rounds; a fourth ran once, on explicit planner sanction. The ledger holds node states, round numbers, file locks, and each reviewer's session identity for resumption.

### Builder

Fourteen states under seven entry conditions: prepare → research → implement → reconcile deltas → exit report; then, per event received: fix against verdicts → verify every finding resolved → exit; or apply planner rulings and exit; or, on closure: final sanity pass → documentation → change record → seal.

The builder escalates instead of guessing. A wrong premise, a scope question, an out-of-license fix: it stops that decision and returns it upward. Three escalations occurred; all eight underlying decision items were resolved automatically by the planner grounded in OKF.

### Reviewer

Each reviewer loads its assigned criteria, writes or reuses the instrument that runs each check, executes it, and returns a verdict of pass, warning, or blocking finding — located at file and line, with cause and fix classification. Standing reviewers never run each other's checks. Role-matched reviewers judge only the criteria their plan role names.

## The scrutiny, shown

One of the nineteen, at the resolution the panel returned it:

> Both files carry their creation stamp, November 22, while a November 26 commit substantively edited both description lines — real content under the plan's own strip rule. Git truth is November 26; both stamps are four days stale; a repair write is required. Instrument: day-granularity compare of frontmatter against each file's last content commit, run against the worktree's real history. Fix classification: in license — restamp both to their commit truth, prose format preserved.

Each of the seven reviewers returned this shape: location at file and line, cause, fix classified in license or escalating, criterion cited from the plan. The round's mechanics:

<table>
  <thead>
    <tr>
      <th scope="col">Round</th>
      <th scope="col">Phase 1 blocking</th>
      <th scope="col">Phase 2 blocking</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">1</th>
      <td data-label="Phase 1 blocking">19</td>
      <td data-label="Phase 2 blocking">15</td>
    </tr>
    <tr>
      <th scope="row">2</th>
      <td data-label="Phase 1 blocking">1</td>
      <td data-label="Phase 2 blocking">0</td>
    </tr>
    <tr>
      <th scope="row">3</th>
      <td data-label="Phase 1 blocking">3</td>
      <td data-label="Phase 2 blocking">— (closed)</td>
    </tr>
    <tr>
      <th scope="row">4</th>
      <td data-label="Phase 1 blocking">0</td>
      <td data-label="Phase 2 blocking">—</td>
    </tr>
  </tbody>
</table>

The nine criteria the planner authored, which the panels executed: backfill truth, convergence contract, armed gate, verdict names its mode (Phase 1); captured baseline, no body drift, record agreement, no ghost URLs, gate coverage (Phase 2). Each carries an owner, a runnable check, a green clause, and a red clause. Phase 2's round 2 is the clean case: seven reviewers, zero findings, first recheck.

Three findings from the investigation that a summary would hide:

- Reviewers overlapped: the same stale-date fact appeared in up to six of seven Phase 1 verdicts, each reviewer re-deriving the same repository forensics independently. The panel converged anyway — but a consolidation pass before the builder sees verdicts is the next designed improvement, and its absence cost roughly five minutes of fix-churn in Phase 1.
- Two reviewers contradicted each other once: one classified a finding in license, the other escalating, on the same construct. The verbatim-relay contract delivered both; the builder resolved the conflict; the pattern argues for declared conflicts between reviewer scopes at planning time.
- Two reviewer instruments raced on the same workspace once, leaving stray uncommitted writes the release reviewer then had to flag as foreign. Real cost: one false lead, one discard order. The fix is already designed — instruments write outside the product tree.

A run that hides its bends is not evidence.

## Steering: automated via OKF, zero human stops in execution

After two live planning inputs from a human, execution ran with zero human intervention. All three execution escalations — scope calls, policy calls, one ambiguous contract — were raised by the builder with exact referents and ruled automatically by the planner grounded in the repository's OKF knowledge graph.

<table>
  <thead>
    <tr>
      <th scope="col">When</th>
      <th scope="col">Authority</th>
      <th scope="col">Input</th>
      <th scope="col">Window</th>
      <th scope="col">Effect</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Planning, live</th>
      <td data-label="Authority">Human</td>
      <td data-label="Input">Answered the lint-engine design question with two doc pointers</td>
      <td data-label="Window">immediate</td>
      <td data-label="Effect">Planner fetched both documents, folded the answer into the plan</td>
    </tr>
    <tr>
      <th scope="row">Planning, live</th>
      <td data-label="Authority">Human</td>
      <td data-label="Input">Confirmed the tool covers the page format</td>
      <td data-label="Window">immediate</td>
      <td data-label="Effect">Plan finalized</td>
    </tr>
    <tr>
      <th scope="row">Phase 1</th>
      <td data-label="Authority">Planner (OKF)</td>
      <td data-label="Input">Ruled 4 escalation items: by-design close, approve deletion, scope calls</td>
      <td data-label="Window">~5 min</td>
      <td data-label="Effect">Rulings applied, review round 2 launched</td>
    </tr>
    <tr>
      <th scope="row">Phase 1</th>
      <td data-label="Authority">Planner (OKF)</td>
      <td data-label="Input">Ruled the last standing finding: one-line fix, applied at the boundary</td>
      <td data-label="Window">~5 min</td>
      <td data-label="Effect">One-line fix applied, single-finding recheck, phase closed</td>
    </tr>
    <tr>
      <th scope="row">Phase 2</th>
      <td data-label="Authority">Planner (OKF)</td>
      <td data-label="Input">Ruled 3 plan-level items</td>
      <td data-label="Window">~14 min <em>(window includes the builder's fix in flight)</em></td>
      <td data-label="Effect">Rulings applied, one recheck round, closed at zero findings</td>
    </tr>
  </tbody>
</table>

Every ruling was relayed into the builder's session verbatim — the panel's verdict language and the planner's ruling language are contracts, not summaries.

## The economics

Billing recorded zero per-token cost on this run's capacity; token volumes are the real spend.

<table>
  <thead>
    <tr>
      <th scope="col">Leg</th>
      <th scope="col">Input</th>
      <th scope="col">Output</th>
      <th scope="col">Reasoning</th>
      <th scope="col">Cache reads</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Planning, 3 agents</th>
      <td data-label="Input">213,104</td>
      <td data-label="Output">17,693</td>
      <td data-label="Reasoning">78,658</td>
      <td data-label="Cache reads">6,639,488</td>
    </tr>
    <tr>
      <th scope="row">Execution, 21 agents</th>
      <td data-label="Input">1,802,317</td>
      <td data-label="Output">317,829</td>
      <td data-label="Reasoning">657,822</td>
      <td data-label="Cache reads">66,570,432</td>
    </tr>
    <tr>
      <th scope="row">Total, 24 agents</th>
      <td data-label="Input">2,015,421</td>
      <td data-label="Output">335,522</td>
      <td data-label="Reasoning">736,480</td>
      <td data-label="Cache reads">73,209,920</td>
    </tr>
  </tbody>
</table>

### List-price cost equivalents

Priced at published list rates on December 30, 2026 (standard tier, no batch discount, `input` uncached, reasoning at the output rate, cache writes excluded because not in the record, flagship model planning and next tier down executing):

<table>
  <thead>
    <tr>
      <th scope="col">Provider pair</th>
      <th scope="col">Planning</th>
      <th scope="col">Execution</th>
      <th scope="col">Total run</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Google (<code>Neon</code> / <code>Hydrogen</code>)</th>
      <td data-label="Planning">$3.08</td>
      <td data-label="Execution">$15.01</td>
      <td data-label="Total run">$18.09</td>
    </tr>
    <tr>
      <th scope="row">OpenAI (<code>GPT-6.3 Astra</code> / <code>GPT-6.2 Sol</code>)</th>
      <td data-label="Planning">$8.21</td>
      <td data-label="Execution">$20.02</td>
      <td data-label="Total run">$28.23</td>
    </tr>
    <tr>
      <th scope="row">Anthropic (<code>Fable 5.2</code> / <code>Opus 5.6</code>)</th>
      <td data-label="Planning">$6.89</td>
      <td data-label="Execution">$40.03</td>
      <td data-label="Total run">$46.92</td>
    </tr>
  </tbody>
</table>

Two behaviors worth reading in these numbers. Resumed reviewer sessions kept review cost per round falling — round 2 checks reused context instead of re-reading the workspace. And the orchestrator's reasoning dropped 4.5× from Phase 1 to Phase 2 (53.6k → 12.0k tokens): the ledger's second pass is cheaper than its first. The loop learned inside one run.

Planning spent 17.7k output tokens on six artifacts — decision record, phased plan, two briefs, two criteria sets. YAGNI shows in the spend: no scaffolding phases, no speculative tooling, nothing commissioned for later — the plan authored exactly nine criteria and the fleet flew exactly those.

Wall time, decomposed: ~63 minutes of review-panel gates across six rounds, ~25 minutes of OKF-grounded planner ruling windows across three escalations, ~93 minutes of build, fix, orchestration, and relays. The 288 agent-minutes sit inside that wall — parallelism is the difference between what the machine spent and what the team waited.

## What held; what one run cannot prove

Held, measurably:

- No failed agents, no rollbacks, no re-created sessions across 51 dispatches and 24 agents.
- Dependency order and single-writer file locks enforced across both phases; no merge conflicts.
- Convergence: 34 round-1 blocking findings resolved to zero at closure, every finding located, classified, and fixed in license or ruled by the OKF-grounded planner.
- Verbatim contracts held at every boundary: verdicts, escalations, and rulings moved unchanged through the orchestrator.
- The control plane held together with Quantm's grammar and charters alone — no hand-coded engine to debug, no external state store to corrupt, nothing to restart.

One run proves the mechanism flew; it does not prove the cost curve. The caveats:

- Sample size one, one model tier, one small plan. The 4.5× orchestrator reasoning drop is one data point.
- Escalation ruling windows dominated the Phase 1 tail; a plan with fewer ambiguity escalations would time differently.
- Round-1 finding duplication is structural — reviewers are scoped to be independent. Consolidation before relay is the proposed next step, and its savings are estimated, not yet measured.

## References

- 03-numbers.md — published list-price cost calculations (December 30, 2026)
- 04-prd-to-pr-flight.md — source flight telemetry and diagrams
- 06-home.md — homepage context engineering framework positioning
