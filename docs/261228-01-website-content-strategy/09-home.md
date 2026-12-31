# home

Homepage copy for `quantm.io`, structured on the existing site rhythm: header, two-line hero, OKF compatibility stats strip, four three-highlight blocks, and footer CTA.

## Header

Navigation: `quantm_` · `How it works` · `Workflows` · `Flight record` · `Docs` · `GitHub` · `Discord` · `X`

## Hero

```text
Stop babysitting AI agents.
Automate yourself.

Agents drift when they see the whole plan at once. Quantm feeds one step
at a time — so they solve the problem in front of them instead of skipping ahead.

$ npx -y @quantm.io/loop@latest --install   [Copy]     [Explore Workflows]
```

Sub-caption: Works with OpenCode, Claude Code, and Cursor.

## Stats strip

Eyebrow: `OKF COMPATIBLE` — Built to read OKF bundles and pair with tools like `okf-memory`.

| Metric | Label | Source |
| --- | --- | --- |
| `97%` | Decisions broken without memory | HeyBrain decision study |
| `80%` | Fewer prompt tokens via OKF | okf-memory.dev |
| `<300µs` | Knowledge lookup | okf-memory.dev |
| `4.5×` | Reasoning drop across phases | Quantm telemetry |

## Core blocks

### Solves the problem, not the form

Subtitle: Stop agents from gaming your plan.

- No shortcuts: give an agent the whole plan and it optimizes to reach the next step instead of solving your goal — skipping checks the moment it thinks it can move on. Hiding what comes next stops the shortcut.
- Faster turns: no mapping the entire route upfront or burning tokens preparing for later steps.
- Stays on track: every new step re-anchors the goal before drift compounds.

### Built for long sessions

Subtitle: Fixes what breaks after ten minutes.

- Cold starts and lossy compaction: each step loads only what that step needs, so critical rules never get squeezed out.
- Context rot and bloat: future instructions stay out of the session until needed, keeping output sharp.
- Prompt gaming: agents cannot rush a checklist when they cannot see the end of it.

### Works where skills fall short

Subtitle: Complements skills — without relying on the model.

- Not model-dependent: skills depend on the model deciding to load them; lighter models often skip them. Quantm loads every step on schedule.
- Zero framework: one install command connects to your existing coding agent. Nothing to wire up.
- Drop-in compatibility: supports OpenCode, Claude Code, and Cursor out of the box.

### Just prompts. Built for anyone.

Subtitle: Plain markdown, not code.

- Describe the job, get a workflow: answer a few questions and Quantm builds the workflow for you — whether you write code, run ops, or market a product.
- Ready out of the box: ships with workflows for coding, bugfixing, and experiments. Link: `See all workflows`.
- Grounded in project docs: reads your OKF knowledge graph and decision records when you want workflows tied to team context.

## Footer

`quantm_`

Fly one loop and watch the checklist catch what your upfront prompt would have dropped.

```sh
npx -y @quantm.io/loop@latest --install
```

Links: `How it works` · `Workflows` · `Flight record` · `Docs` · `GitHub` · `Discord` · `X`

## Supersedes

Supersedes `05-home.md`, `06-home.md`, and `07-home.md`:

- Drops the README mechanics dump (`leap()`, `kind: inline | agent`, writing discipline, shipped-workflows table) from the homepage; those belong on `How it works`, `Workflows`, and `Docs`.
- Drops the single-workflow endurance proof strip from the homepage; the Flight Record stays linked in the nav as its own page.
- Places OKF compatibility as the stats strip directly beneath the hero.

## References

- `https://quantm.io` — existing layout rhythm (two-line hero + four three-highlight blocks)
- [03-numbers.md](03-numbers.md) — source figures for the OKF and telemetry stats strip
- [04-prd-to-pr-flight.md](04-prd-to-pr-flight.md) — standalone Flight Record page
- `apps/loop/README.md` — closing line, failure modes, supported harnesses
