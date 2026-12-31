# home

Revised draft copy for the Quantm homepage. Combines the opening and five failure modes from `apps/loop/README.md` with the lookahead trace, prompt-only authoring, and the skills comparison.

## Hero

```text
HIDE THE REST OF THE WORKFLOW.
FEED ONE STEP AT A TIME.

Agents drift in long sessions because instructions arrive all at once.
Quantm is an MCP server that hides future steps and loads them one at a time —
leveraging recency bias so the model solves the problem instead of fitting a frame.

$ npx -y @quantm.io/loop@latest --install   [Copy]
```

Fly one loop and watch the checklist catch what your upfront prompt would have dropped.

Secondary links: `How it works`, `Read the 3h20m flight record`.

## Why upfront workflows fail

Display heading: When an agent sees the whole plan, it stops solving the problem.

```text
Step 1: do x → do y → do z
Step 2: do a → do b → do c
```

Once the model sees Step 2, `x` stops working toward your goal and starts working toward `y`. Step 1 stops working toward your goal and starts working toward Step 2's inputs. If Step 2's inputs are met after `y`, the agent skips `z` — regardless of why `z` mattered.

With an upfront workflow, the agent maps the entire route, over-explores, and optimizes for finishing steps. Keeping it on track takes constant human feedback.

## Five failure modes it targets

| Failure mode     | What goes wrong upfront                                               | What step-gating changes                                              |
| ---------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Cold starts      | Every new session rebuilds context from scratch                       | Charter sets identity, forbidden acts, and mission immediately        |
| Lossy compaction | Generic harness compaction drops load-bearing facts                   | Each step reloads only the rules and facts that step needs            |
| Context rot      | Long sessions accumulate noise until the agent drifts or hallucinates | Old step instructions stay out of context until needed                |
| Context gravity  | Output grows and feeds rot into every downstream step                 | One step in focus keeps scope bounded per turn                        |
| Prompt gaming    | Seeing later steps lets the agent rush and skip intermediate checks   | Future steps stay hidden behind markers, so there is no frame to game |

## How the MCP fixes it

Display heading: No downstream frame. Continuous realignment.

Quantm runs as an MCP server, not a framework or wrapper. The charter exposes only step markers (`scope`, `plan`, `write`, `sanity`), never the instructions inside future steps. Each step loads through `leap` only when the workflow reaches it.

When the model cannot see what comes next, it has nothing to fit onto — so it solves the problem in front of it. And because the last thing loaded carries the most weight, each step transition uses recency bias to reorient the session, filter context, and reteach constraints before drift compounds.

## Efficiency and proof

Pending measurement: add a controlled upfront-vs-Quantm comparison strip once measured on the same task (tokens spent, skipped steps, wall time). Do not substitute one workflow's run stats as the headline metric.

Until then, link directly to the 3h20m Flight Record as proof that plain prompts and step-gated MCP execution hold together under real load: 24 agents, 6 review rounds, 34 findings converged to zero, 5 operator inputs.

## Quantm and skills

Display heading: Skills are useful. They do not control the step.

Quantm does not replace skills; it ships with them and uses them.

Skill loading is agent-driven, so whether a skill loads depends on the model — a lighter model often skips it or loads it late. Quantm enforces granularity at the engine level: the charter gives markers, and the step loads explicitly at each transition regardless of which model is running.

## Just prompts, not code

Display heading: Anyone can write a loop.

Other tools sell a framework. Quantm is just markdown prompts — the MCP server holds and hides the rest. Anyone who can explain a job can author a workflow, from an engineer to a marketer or an operations lead.

```text
/qtm core workflow {what you want}
```

Quantm interviews you one question at a time, redraws the workflow after every answer, and writes the charter and step files once you approve.

Shipped workflows come in the box (`lean`, `core`, `lab`). Built-in ADR records, an OKF knowledge graph, and BM25 lookup come along as a bonus when you want loops grounded in project docs.

## Install

Display heading: One command. Works in your existing harness.

Supports OpenCode, Claude Code, and Cursor. Requires Node.js 20.19 or later.

```sh
npx -y @quantm.io/loop@latest --install
```

Secondary links: `Get started`, `Workflows`, `Flight record`.

## Supersedes

Supersedes `05-home.md` and `02-hero.md` by replacing the generic outcome-only hero with the mechanism-first opening and five failure modes from `apps/loop/README.md`.

## References

- `apps/loop/README.md` — opening pitch, five failure modes, install and workflow creation commands
- [01-website-content-strategy.md](01-website-content-strategy.md) — voice rules and banned vocabulary
- [02-hero.md](02-hero.md) — earlier hero superseded by this draft
- [04-prd-to-pr-flight.md](04-prd-to-pr-flight.md) — 3h20m flight record linked as proof
- [05-home.md](05-home.md) — initial homepage draft superseded by this draft
