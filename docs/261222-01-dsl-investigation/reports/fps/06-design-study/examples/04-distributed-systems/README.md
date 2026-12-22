# Worked Example — Distributed Systems Lens

`okf/compiler` and its test runner `core/eval`, rewritten in the proposed `.qtm` format. One workflow, one file, three projections. No code — the files are the artifact a designer reasons with.

## The Files

| File                            | What it is                                                                                                                                                                                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `compiler.qtm`                  | The whole compiler workflow: sections, one param, the plan (nine steps, the settle cycle, both condition forms), and the probes with expectations. Replaces seven files: `charter.njk` + six `steps/*.njk` + the (absent today) `probes.yaml`. |
| `eval.qtm`                      | The runner, same format: `kind inline`, the selecting condition, the `each` cycle over probes, and `fly` — a step defined once, referenced from both branches.                                                                                 |
| `render/charter-compiler.md`    | The charter view: what `leap({ name: 'okf', routine: 'compiler' })` serves at entry. The skeleton is byte-identical to today's charter; sections gained `<identity>` markers and a `<params>` section.                                         |
| `render/step-compile-single.md` | The standalone step view: what a direct step leap serves — self-sufficient (frame carries loop, position, mission), framed to run one step and stop. This is the step-lookup fix; also what the language server renders on hover.              |
| `render/step-recheck.md`        | A step inside the settle cycle: the load frame plus the cycle frame restating the contract. The lease against drift — round state stays in the flight's session; the engine is stateless per leap.                                             |
| `render/step-evaluate.md`       | The eval runner's evaluate step: body plus commands appended from the `cmds.toml` override layer. One leap where today needs two (step, then cmds). The `<commands>` marker in the body is gone; the engine appends.                           |
| `render/probes-compiler.md`     | The probes view: what the runner's `probes` leap serves. Requests today; requests plus expectations in the proposal.                                                                                                                           |

## How the Workflow Is Tested

Two tiers, both inside `compiler.qtm`. The probes are designed in this study — the corpus carries no probes for `okf/compiler` (only `lean/code` has a `probes.yaml`) — so the requests name record folders by convention; they pin the contract the corpus never pinned.

Tier one, parse time: the file itself is checked when served — unique step slugs, references resolve, orders unique, no cycle nested in a cycle, condition forms not mixed, the selecting condition carrying `default`, `resume` naming a real child of `settle`, every `{{ okf }}`/`{{ folder }}` interpolation resolving against declared params and engine facts. A broken workflow fails at authoring, not mid-flight.

Tier two, the probes block — flown by `core/eval`, the runner in `eval.qtm`:

- `validate` leaps the probes of the loop under evaluation and states the bill.
- The selecting condition branches: a given request flies once; otherwise the `each` cycle binds one probe per round, up to `limit 20`, overflowing to a halt naming the probe that did not fly.
- `fly` launches the loop under evaluation as a subagent, request unchanged — the flight never sees its probes or its record.
- `evaluate` reads the harness's session export and checks the record against each probe's expectations: the path flown in order, the steps that must never fly, the cycle's rounds within range, the overflow that fired, the halt reason, the token ceiling. Each expectation names one failure mode from the control grammar spec — wrong route, improvised branching, spin, runaway, post-abort fallthrough, token burn.
- `report` reports per-step metrics and the observations.

The three probes pin the compiler's contract:

- `clean-compile` — the spine flies once through `check`, `route` never flies, `settle` closes in one round.
- `rerouted-compile` — `removed.md` routing forces `reroute` before the cycle; `settle` may take up to two rounds.
- `halted-page` — a page that never settles drives the cycle to its `limit`, the overflow fires, and the flight proceeds with the settled pages.

## Reading Order

`compiler.qtm`, then `render/charter-compiler.md`, then `render/step-compile-single.md` — the file is the source; the renders are what the engine hands the agent. `render/step-recheck.md` for the cycle lease, `render/probes-compiler.md` and `eval.qtm` for the testing story.
