# Discovery: the charters carry the bans, not the tripwires

Counting rule: occurrences of `forbidden` and lines containing `Never` in `charter.*` files, measured 2026-12-19. Roots as in `08-rexun-prompt-discipline-discovery.md`.

## Problem

The port's discipline loss was to be measured, not assumed: what do quantm's live charters carry against rexun's, and which forms are missing?

## Measurement

| Metric                                        | rexun             | quantm           |
| --------------------------------------------- | ----------------- | ---------------- |
| `forbidden` occurrences in the workflows tree | 38                | 31               |
| Lines containing `Never` in `charter.*` files | 102 (20 charters) | 65 (14 charters) |
| Charters with a dedicated forbidden block     | all               | 13 of 14         |

The one charter without a block is `lab/charter.njk` — a single conduct line: "Never carry work across a step boundary" (`lab/charter.njk:7`).

## Evidence

Well-formed blocks exist on our side: "Never run `git log` to infer commit style — this specification is the format. … Never push, amend, or bypass hooks (`--no-verify`)" (`lean/commit/charter.md:15-21`); "Never let a flight see its probes or its record. / Never answer from outside the record" (`core/eval/charter.md:14-19`); "Never push `main` — the only push is the pr branch" (`lean/pr/charter.md:18`); "Never add a dependency, abstraction, wrapper, option, or config nobody asked for" (`lean/code/charter.md:13-19`).

Two forms are missing:

- The conditional tripwire. Rexun's bans carry a condition and an escape channel: "A pointer that is wrong, stale, or missing is a collision. Stop. Resume `recon` with the delta. Never resolve drift by exploring" (`smith/steps/implement.njk:15`). Ours are flat scope and role bans, with no condition and no channel.
- The delta recipient. A tripwire needs somewhere to send. Rexun's smith resumes `recon`; bench does the same — "A check the dump cannot ground is a delta for recon — `expected X, found Y`" (`bench/runner/steps/world.njk:1-5`). No quantm charter names a recipient: the dump-delta layer that rexun's repo guide and charters shared is carried by neither surface here.

Input bounding, the same gap: rexun steps close the input set by enumeration — "You read only three documents: the brief, the plan, the raise file" (`recon/steps/read.njk:1-4`). Ours state inputs open-ended: "Read the task and the code it touches. List every place the change must reach" (`lean/code/steps/scope.md:5`). Exceptions: `okf/lint` closes by "the page path and nothing else" (`okf/lint/charter.njk:5`); `lean/bugfix` tool-gates the record read — "No read of a bundle or a records folder. The tools are the only door" (`lean/bugfix/steps/trace.njk:12`) — while leaving the code read unbounded; `okf/indexer` closes by document kind, not enumeration (`okf/indexer/steps/read.njk:6`).

## Cost

Every step re-grounds itself against an unbounded input set, and drift has no typed escalation. The step-at-a-time engine still bounds what the agent sees next; nothing bounds what the step reads now.

## Root cause

The bans are role-internal and survived the roster collapse; the tripwires are role-external — they address another agent — and had no target once the roster was gone.

## Direction

Repo-guide verdict, refined from `09`: the workflow skill is an accelerator, not a precondition. It is absent from both of rexun's skill lists (`R/AGENTS.md:15-23`, `R/CLAUDE.md:237-248`), is a self-contained relay, and every charter bounds its own reads and writes — the loops function without the guide. What degrades is routing and bypass protection for the agents around them. An install without a repo-level guide ships loops that receive no commissions.

Open, for the owner: who owns the delta layer in a single-agent charter. The banned forms port without a roster; the delta channel does not, because a single agent has no upstream to resume.
