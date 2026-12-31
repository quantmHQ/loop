# home

Draft copy and structure for the Quantm homepage. Built around one mechanism: hide future steps behind an MCP server so models solve the problem in front of them instead of fitting output to a downstream frame.

## Audience and motion

| Role                  | Motion                | What the page must do                                                                    |
| --------------------- | --------------------- | ---------------------------------------------------------------------------------------- |
| Engineers             | Bottoms-up adoption   | Show the lookahead failure in seconds, explain MCP step-gating, give the install command |
| CTOs and leads        | Technical validation  | Point to real multi-agent execution proof without turning one workflow into the product  |
| Non-engineer builders | Prompt-only authoring | Show that workflows are plain markdown written via interview, not code or a framework    |

## Page copy

### Hero

```text
GOALS → OUTCOMES, WITHOUT STEERING

Agents take the goal and run for hours on plan — bringing you only
the calls that matter, landing the work reviewed.

Just prompts, delivered as an MCP server. Quantm hides future steps and
feeds one at a time so the model solves the problem instead of gaming the frame.

$ npx -y @quantm.io/loop@latest --install   [Copy]
```

Secondary links: `How it works`, `Read a 3h20m flight record`.

### Why upfront workflows fail

Heading: When an agent sees the whole plan, it stops solving the problem.

```text
Step 1: do x → do y → do z
Step 2: do a → do b → do c
```

Once the model sees Step 2, `x` stops working toward the goal and starts working toward `y`. Step 1 stops working toward the goal and starts working to satisfy Step 2's inputs. If Step 2's inputs are met after `y`, the agent skips `z`, regardless of why `z` mattered.

Models map the whole route upfront, over-explore, and fit their output to the downstream frame. With an upfront prompt, the only way to keep an agent on track is constant human feedback.

### What Quantm does instead

Heading: Hide the rest. Feed one step at a time.

Quantm runs as an MCP server. The agent gets a charter with step markers (`scope`, `plan`, `write`, `sanity`), never the contents of future steps. Each step loads through `leap` only when the agent reaches it.

When the model cannot see what comes next, it has no downstream frame to fit onto. It solves the problem in front of it.

Hiding future steps turns the model's failure modes into control levers:

- No route-mapping upfront: the agent stops over-exploring and stops burning context preparing for steps it has not reached.
- Realignment at every transition: because the last instruction carries the most weight (recency bias), loading one step at a time re-anchors the goal, filters context, and re-teaches constraints before drift compounds.
- No framework to wire up: other tools sell a framework or state machine; what you write is plain prompts, and the MCP server hides the rest.

### Efficiency and speed

Pending measurement: replace this block once an upfront-vs-Quantm A/B run exists on the same task (tokens spent, skipped steps, wall time). Do not lead with single-workflow run stats here; the Flight Record sells multi-hour endurance as one example, not as the product.

Two placeholder options until measured:

| Option              | Content                                                                                                                                           | Trade-off                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| A: Link out         | Point directly to the 3h20m Flight Record (`24 agents`, `34 findings → 0`, `5 operator inputs`) as proof that plain prompts + MCP hold under load | Keeps the page honest; no synthetic strip                    |
| B: Structural strip | `1 step loaded per turn` · `0 framework code` · `3 MCP clients supported`                                                                         | Holds visual slot; swaps cleanly for benchmark numbers later |

### Quantm and skills

Heading: Skills are useful. They do not control the step.

Quantm does not replace skills; it ships with them and uses them.

Skill loading is agent-driven, so the model decides whether to read one, and lighter models often skip them or load them late. Quantm provides engine-controlled granularity: the charter exposes markers, and each step loads explicitly as the workflow advances, regardless of which model is running.

### Anyone can write a loop

Heading: Just prompts, not code.

Because a Quantm workflow is plain markdown, anyone who can describe how a job should be done can author one: a developer, a marketer, an operations lead.

```text
/qtm core workflow {what you want}
```

The creator loop interviews you one question at a time, redraws the workflow after each answer, and writes the charter and step files once you approve.

Shipped workflows come in the box (`lean`, `core`, `lab`), along with built-in ADR product memory, an OKF knowledge graph, and BM25 lookup as a bonus when you want loops grounded in project documentation.

### Install

Heading: One command. Works in your existing harness.

Supports OpenCode, Claude Code, and Cursor. Requires Node.js 20.19 or later.

```sh
npx -y @quantm.io/loop@latest --install
```

Secondary links: `Get started`, `Workflows`, `Flight record`.

## Rulings and open questions

- Choice: keep `02-hero.md` headline and subhead, and add the two-sentence MCP mechanism line immediately above the install command so visitors do not leave the first screen thinking Quantm is an orchestration framework.
- Choice: position OKF, ADRs, and BM25 lookup strictly as an in-the-box bonus; `okf-memory` and `heybrain` compete on knowledge indexing, while Quantm competes on step-gated execution.
- Open: decide whether Section "Why upfront workflows fail" keeps the abstract `Step 1 (x, y, z) → Step 2 (a, b, c)` example or pairs it with a concrete engineering trace.
- Open: choose Option A or Option B for the efficiency and speed strip until the controlled A/B benchmark runs.

## References

- [01-website-content-strategy.md](01-website-content-strategy.md) — positioning, voice rules, banned vocabulary
- [02-hero.md](02-hero.md) — approved hero copy and CTA
- [03-numbers.md](03-numbers.md) — competitor baselines and single-run telemetry
- [04-prd-to-pr-flight.md](04-prd-to-pr-flight.md) — 3h20m flight record linked as proof
- `README.md` — shipped workflows, requirements, install command
