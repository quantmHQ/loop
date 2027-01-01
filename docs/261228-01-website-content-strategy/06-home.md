# home

Homepage copy for `quantm.io`, positioned as a context engineering framework for long-running agents, structured on the existing site rhythm: header, two-line hero, OKF compatibility stats strip, seven three-highlight framework blocks, and footer CTA.

## Header

Navigation: `quantm_` · `How it works` · `Workflows` · `Flight record` · `Docs` · `GitHub` · `Discord` · `X`

## Hero

```text
Context Engineering
for long running agents.

The framework for agentic workflows. Quantm controls what enters the model's
context one step at a time — so agents run for hours on plan instead of drifting
or skipping ahead.

$ npx -y @quantm.io/loop@latest --install   [Copy]     [Explore Workflows]
```

Sub-caption: Works with OpenCode, Claude Code, and Cursor.

## Stats strip

| Metric   | Label                           |
| -------- | ------------------------------- |
| `97%`    | Decisions broken without memory |
| `80%`    | Fewer prompt tokens via OKF     |
| `<300µs` | Knowledge lookup                |
| `4.5×`   | Reasoning drop across phases    |

## Framework blocks

### Progressive Disclosure

Subtitle: Hide what's next. Stop the shortcut.

- No lookahead gaming: give an agent the whole plan and it optimizes to reach the next step instead of solving your goal — skipping checks the moment it looks ready to move on. Hiding future steps forces it to finish what is in front of it.
- No route-mapping upfront: agents stop over-exploring and burning context preparing for steps they have not reached.
- One step in focus: each step loads only when the workflow reaches it.

### First-Principles Execution

Subtitle: Upfront instructions set the ceiling, not the floor.

- No invented filler: give an agent a Shape Up pitch template upfront and it surfaces settled decisions as "Open Questions" just to fill the section — even when told not to. Hiding the output format until the thinking is done stops frame-filling.
- Verify without a second agent: put a checklist next to a task and the agent writes to the boxes; spawning a separate reviewer agent burns a fresh context window just to re-gather the codebase. Quantm reveals the checklist after the work, reusing the same warm context.
- Reason before formatting: separating problem-solving from schema and checklist steps lets the model work from first principles instead of fitting a frame.

### Context Alignment

Subtitle: Pulls drifting agents back to work — automatically.

- Contains model sprawl: even capable models default to proving they understand — narrating the obvious, pulling in unrequired context, and burying the objective under noise. Keeping each step tightly scoped stops output from snowballing.
- Auto-recovers via recency bias: even if an agent drifts or starts hallucinating mid-task, disclosing the next step puts fresh, concrete instructions at the end of the context — pulling it straight back onto the work without human intervention.
- Leaves old noise behind: completed step instructions do not linger to muddy later turns, stopping context rot before it compounds over multi-hour runs.

### Context Enrichment

Subtitle: Byte-sized project knowledge, pulled without heavy reading.

- Built-in knowledge graph: compiles project decisions and docs into an [Open Knowledge Format (OKF)](https://github.com/GoogleCloudPlatform/open-knowledge-format)-compliant graph of small, focused markdown nodes — structured like a maintained wiki instead of raw doc dumps.
- BM25 lookup to the exact node: a built-in BM25 index pulls only the matching node for the current step, keeping cold starts fast without stuffing the prompt.
- Graph traversal, not brute-force reading: linked concepts and domain nodes let agents follow exactly what matters and skip reading entire repositories or long history logs.

### Policy Adherence

Subtitle: Rules enforced by the engine, not left to chance.

- Deterministic step loading: unlike agent-driven skills that lighter models often skip, Quantm loads every step and constraint on schedule.
- Hard boundaries per workflow: every loop sets explicit identity, forbidden acts, and mission before work begins.
- Structural linting: checks workflow shape automatically and keeps untouched steps intact when you refine a loop.

### Batteries Included

Subtitle: Shipped workflows, plus a builder for your own.

- Ready-made workflows: ships with loops for code changes (`lean`), bugfixing, workflow creation (`core`), and experiments (`lab`). Link: `See all workflows`.
- Interactive workflow builder: describe a repeatable job and Quantm interviews you one question at a time to write the workflow.
- Plain markdown, not code: no Python DAGs or custom SDKs — readable and editable by anyone on the team.

### Works with Your Agent

Subtitle: Drop into the tools your team already runs.

- One-command install: configures OpenCode, Claude Code, and Cursor with zero framework glue to wire up.
- Complements your skills: keep your existing skills; Quantm coordinates when steps run alongside them.
- No harness lock-in: workflows live as plain markdown files in your repo or home config.

## Footer

`quantm_`

Build workflows visually.
Run across every harness.

Sign up for early access to the visual builder and multi-harness runs.

CTA: Existing waitlist signup form (`Join the Waitlist!`).

Vertical menu: `How it works` · `Workflows` · `Flight record` · `Docs` · `GitHub` · `Discord` · `X`

## References

- `https://quantm.io` — existing layout rhythm (two-line hero + stacked three-highlight blocks)
- [03-numbers.md](03-numbers.md) — source figures for the OKF and telemetry stats strip
- [04-prd-to-pr-flight.md](04-prd-to-pr-flight.md) — standalone Flight Record page
- `apps/loop/README.md` — closing line, failure modes, supported harnesses
