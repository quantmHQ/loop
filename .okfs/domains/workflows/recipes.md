---
type: Subsystem
title: Recipes
description: the deterministic recipes: lean discipline, pull requests, step commands, probes, and loop evaluation
donts: Not about the writing path that authors workflows; not about how workflows resolve or install.
parent: workflows/
timestamp: 2026-12-18
---

# Recipes

> the deterministic recipes: lean discipline, pull requests, step commands, probes, and loop evaluation

## Problem

The deterministic recipes change code and close flights, and their discipline is the contract a worker and a tool can both hold. A flow that is strict where it was ruled and silent where it was not leaves its decisions to whoever flies it. Commands and probes differ per adopting repo, so the shipped pages cannot name them. And no loop is known to work until a flight measures one: the eval loop flies a loop and bills the flight.

## Architecture

### Lean Discipline

`lean/code` changes code, and its pages state every contract its flow decides. Whatever the flow must decide, the flow states, in a form a worker and a tool can both hold. Five contracts govern the loop:

- **The vague-request default.** A vague request builds the smallest version that does the core job, and the report names what a fuller build would have contained. The writer decides the core job, and the disclosure keeps that decision visible.
- **The test gate.** The gate fires on new logic with a branch, a loop, a parser, money, or security, or a whole new file. An empty diff needs no test. The exemption is flat: trivial changes need none, decidable at plan time. A `classify` step routes one-test by kind: the eval flight is the test, deterministic runs the step's commands, the original text stays the default branch. The gate stays honest by correspondence: a test counts only when its case is the use case added or the edge case fixed.
- **The shortcut form.** Known limits take the contract form `shortcut: <limit>, <when to upgrade>`. One template, greppable, keeps the loop's deferred work as findable as its bugs.
- **Decline and offer.** `stop-skip` stays a halt. The report's last line names what was built and left, and the smaller or fuller build that existed with what it would have contained. The user holds the decision at zero cost to the single intensity. One report line, not a mode: no levels, no intensity settings.
- **The grounded exit.** When the plan keeps what the codebase already has, and that satisfies the request, the loop verifies it the way its user would. It runs it, reads it, reports what was already true and how it verified, and halts. The branch flies after the ground cycle; the guard is a grounded claim, not a survey's guess.

### Pull Request Route

`lean` flies a `pr` route: completed work lands as an open pull request. On `main` unpushed it cuts the pr branch off the last pushed position of `main`, and `main` falls back to it. In a worktree it cuts a fresh pr branch from the worktree's head. With neither it stops: nothing pushed. It pushes the branch and opens the pull request: title from the commit subject, body from the record's changelog, a `Refs: ADR-…` footer. It stops at the open pr; merging stays a separate word.

The route reads its own state, so it flies the same whether `lean/code` just closed or a hand typed it. Every step is inline: the charter flies with no step page open. The worktree cut stands as a labeled assumption until a real flight confirms it; the worktree's own branch stays untouched. The route is live-only in `.agents/quantm/workflows/` until the owner orders the seed fold.

### Step Commands

A shipped step that runs anything cannot name the commands. The test command here is not the test command there, and the shipped page is replaced on every upgrade.

The ship/modify contract splits them. The page ships the how and the when in its text. The commands belong to the repo that adopts it, in a commands file beside the routine's charter. A workflow with no routine keeps the file beside its own charter. The file's shape is step name → named commands. The shape is the design; toml ships, yaml stays unshipped until asked.

`leap({ cmds: { name, routine?, step } })` answers one query: get me this step's commands. The walk runs over the installed homes only, the same installed filter that retires the seed from scan: `project ?? machine`. The first root that declares the step wins, with no merge and no cross-level fallback. The winning root owns the command's `_cmds/` file, with no cross-root search. A shipped default is overridden machine- or project-wise.

A step table takes two entry shapes. The string stays as shipped: trusted text, returned untouched. The table binds a file the workflow carries: `command` is the leading fragment, and `args` travel verbatim as hints the flying LLM resolves. `filename` resolves to the absolute path of `_cmds/<filename>` beside the winning commands file; the winning root owns it. `{okf}` and `{adrs}` resolve from the config paths the engine already passes to pages: the `filename` class of fact, engine-held, not judgment. Every other `{braced}` word stays a hint.

Assembly joins the parts with single spaces; absent parts leave the line. The delivered contract is unchanged: flat `command-name: command` lines, only that step's. The worker holds nothing about other steps.

The resolver never drops an entry. A missing `_cmds/` file or a primitive where a command was meant warns loudly on stderr, and the line still returns, miss visible. The flight holds intent and signal together and judges. An empty result is a legal state: `no_commands`, success, not error; a malformed root warns and is skipped, and the chain continues.

The resolver carries no purpose vocabulary: the surface is commands-available, not lint, not test. A `serve` command works identically to a `pass`.

Usage is the step's text: one page says run every command, each must pass; another starts the one named `serve` and keeps it running. The shipped text reads the same in every repo; the commands differ per repo. `lean/code` ships its default beside its charter. An adopting repo overrides it with its own file beside the charter, and the next flight runs theirs, no page edited.

Delivery goes through the engine's tools, not the filesystem. A prompts-only walk fails for shipped workflows: a worker reading the file raw carries no `_cmds/` resolution and no `{okf}`/`{adrs}` facts. The engine states the facts it holds; the flying LLM resolves the hints. The OS carries purpose and signal only. The call's schema carries the form.

Fences: not runtime, not sandboxing, not a compiler. Not global config: the override sits next to the thing it overrides. Not a permission system: the binding reading, a step may run only what is bound to it, is deferred to its own pass. Known limit: an empty result hides a misspelled step name, accepted while the call is cheap to re-check.

### Probes

An authored loop can carry its evaluation requests in a data file beside the charter. The file is one per routine, or one beside the workflow's charter when the workflow has no routine. It holds `probe-name: request` lines.

The ship/modify contract governs them like cmds, across both serializations. Toml outranks yaml, and the bundled seed ships yaml. An adopting repo overrides with its own file beside the charter. The next eval flies theirs, no page edited.

Requests are user-voiced, imperative, and verbatim what a user would type: never a mention of steps, probes, or evaluation. The eval charter forbids the flight seeing its probes. A flight that can read them works for the evaluator instead of the user. Probes stay engine-invisible by extension: the file's format sits outside the indexed set. The file is never an entry, never ranked in search, and never reachable by a leap, so no `_` prefix is needed. The line is enforced by the format, not by politeness.

The shipped probes cover the loop's branches: `lean/code` ships five, one per branch. They cover the already-satisfied exit, the vague-request default, the whole-new-script and parser-shaped test gates, and the trivial exemption.

### Loop Evaluation

`core/eval` is the authored loop that evaluates another loop: it flies the named workflow once on a request and reports what the flight cost. `validate` confirms the loop, holds the request or the carried probes, and states the bill. The flight is a subagent: the loop under evaluation runs in its own context inside the current harness. It is entered with the request verbatim, whatever its `kind`. A request given flies once; without one, a cycle flies every saved probe of the loop under evaluation. `evaluate` reads the harness's own session record against a checklist.

The eval charter's boundaries: never work the loop's steps here. Never alter a request. Never judge a flight. Never let a flight see its probes or its record. Never launch a flight before the bill is stated. Never answer from outside the record.

Measurement commands obey the same ship/modify contract as any step's. A commands file beside the eval charter names the ledger export and the projection:

```toml
[evaluate]
ledger = "opencode session export <session>"
jq = "jq <args>"
```

The checklist puts a floor under every flight. The floor holds the request as written, the prompt the flight started with, provider, model, and effort. It also holds time and total token consumption with breakdown. Per step it holds the time, prompt breakdown, and tool calls.

The ceiling stays open: anything else that helps evaluate and improve the instructions. `report` states the numbers beside the loop's own step names. No earlier record for the loop, harness, and model closes with "baseline recorded".

## Anti-patterns

| Anti-pattern                            | Why it fails                                                                                                                                                                      | Correct approach                                                                                                                                | Source                                                                      |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Implied contracts in the flow           | The loop is strict where it was ruled and silent where it was not. The test boundary, the limit form, the vague-request default, and the offer each get inferred by whoever flies | Whatever the flow must decide, the flow must state, in a form a worker and a tool can both hold                                                 | [ADR-261214-01](../../../docs/261214-01-lean-code-shortcoming/index.md)     |
| Vague requests built at full size       | Every part of the ask is the ask, so nothing is skipped, and the writer's core-job decision stays inside the writer                                                               | The smallest version that does the core job; the report names what was built and what a fuller build would have contained                       | [ADR-261214-01](../../../docs/261214-01-lean-code-shortcoming/index.md)     |
| Coverage theater to answer a wider gate | A test that exercises different behavior is decoration, and decoration is what makes suites lie                                                                                   | Widen the trigger and keep the test pointed: its case is the use case added or the edge case fixed                                              | [ADR-261214-01](../../../docs/261214-01-lean-code-shortcoming/index.md)     |
| Paraphrased limit comments              | A limit marker no tool can tell from any other comment, phrasing drifting per worker                                                                                              | The contract form `shortcut: <limit>, <when to upgrade>`: one template, greppable                                                               | [ADR-261214-01](../../../docs/261214-01-lean-code-shortcoming/index.md)     |
| Commands inside shipped pages           | The shipped page is replaced on every upgrade and cannot name another repo's commands: the step ships unable to run outside its home repo                                         | The page keeps the how and when; commands live beside the charter, the adopting repo's file outranking the shipped default                      | [ADR-261214-01](../../../docs/261214-01-lean-code-shortcoming/index.md)     |
| Purpose-coupled command surface         | A resolver that knows test from serve couples usage to the lookup and stops being generic                                                                                         | The resolver carries no purpose vocabulary; usage stays the step's prompt                                                                       | [ADR-261214-01](../../../docs/261214-01-lean-code-shortcoming/index.md)     |
| Intensity settings to carry an offer    | The offer is one report line of information; a mode around it multiplies the loop's intensities                                                                                   | One report line: what was built, what a smaller build would have been; `stop-skip` stays a halt                                                 | [ADR-261214-01](../../../docs/261214-01-lean-code-shortcoming/index.md)     |
| Probes the flight can reach             | A flight that can read its probes works for the evaluator instead of the user                                                                                                     | Invisibility by extension: the probe file is never an entry, never searchable, never leapable; the charter forbids the flight seeing its probes | [ADR-261214-02](../../../docs/261214-02-loop-eval/index.md)                 |
| Engine vocabulary in probe requests     | A request that names steps, probes, or evaluation teaches the worker the machinery, not the job                                                                                   | User-voiced, imperative requests: verbatim what a user would type                                                                               | [ADR-261214-02](../../../docs/261214-02-loop-eval/index.md)                 |
| A resolver that drops anomalies         | A dropped entry hides the miss, and the flight loses intent and signal together                                                                                                   | Warn loudly on stderr and return the assembled line, miss visible; `no_commands` answers only an empty table                                    | [ADR-261215-02](../../../docs/261215-02-cmds-tools-dir/index.md)            |
| Judgment left for engine-held facts     | A hardcoded relative `--wiki` is cwd-fragile, and leaving a config path to a hint makes the flight guess a fact the engine holds                                                  | The engine resolves `filename` and `{okf}`/`{adrs}` from what it already holds; every other `{braced}` word stays a hint                        | [ADR-261215-02](../../../docs/261215-02-cmds-tools-dir/index.md)            |
| A seed fold without the owner's order   | The fold happens only on the owner's order; a seed copy written without one was removed                                                                                           | The route stays live-only in `.agents/quantm/workflows/`; fold into the seed on the owner's order                                               | [ADR-261217-02](../../../docs/261217-02-lean-pr-route/index.md)             |
| The unrecorded removal                  | An orphaned step page is a silent state. Nothing asserts that every page beside a charter is named by its workflow, and no record rules the removal deliberate                    | Between a recorded restoration and an unrecorded removal, restoration is the grounded default                                                   | [ADR-261217-07](../../../docs/261217-07-worktree-check-regression/index.md) |
| A coined process name in the charter    | Vocabulary like `sealed` names a state nothing asserts, and the reader derives a guarantee no machinery provides                                                                  | The charter names its work plainly: the flow closes with its test and its record in one commit                                                  | [ADR-261217-07](../../../docs/261217-07-worktree-check-regression/index.md) |

## Contradictions

None documented.

## Related

- [Authoring](authoring.md): the writing path and the template substrate the recipes are authored in.
- [Control Grammar](../../concepts/control-grammar.md): the control-flow vocabulary the recipe charters are written in.
- [Install Experience](../install-experience.md): the install surfaces that receive the shipped commands and probes.
- [Configuration](../configuration.md): the configuration surface the recipe flights resolve through.
- [Control Plane](../control-plane.md): the server machinery that serves and flies the recipes.

## Evolution

| Date       | ADR                                                                         | Key Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Change                                                                                                              |
| ---------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| 2026-12-14 | [ADR-261214-01](../../../docs/261214-01-lean-code-shortcoming/index.md)     | lean/code's four contracts stated in its own pages: the vague-request default, the widened test gate with `classify` routing one-test by kind. The `shortcut:` contract form. The report's build disclosure, with `stop-skip` still a halt. Commands beside the charter: `cmds.toml` resolved `project ?? machine ?? bundled`, usage staying the step's prompt                                                                                                                                                                                                           | Lean authoring rules refined; the step-command surface added                                                        |
| 2026-12-14 | [ADR-261214-02](../../../docs/261214-02-loop-eval/index.md)                 | Probes land as saved user-voiced requests beside the charter: engine-invisible by extension, no `_` prefix, ship/modify contract across toml and yaml. `core/eval` lands as the eval loop: subagent flights entered with the request verbatim, measurement commands in `cmds.toml`, checklist floor with open ceiling. lean/code gains the grounded already-satisfied exit and a plan-time test guard                                                                                                                                                                    | Three design runs converged on the landing: the probe surface and the eval loop added, lean authoring rules refined |
| 2026-12-15 | [ADR-261215-02](../../../docs/261215-02-cmds-tools-dir/index.md)            | Commands, probes, and `_cmds/` ship beside the workflows that need them. Step tables gain the table shape: `command`, engine-resolved `filename` and `{okf}`/`{adrs}`, args as hints; the resolver never drops                                                                                                                                                                                                                                                                                                                                                           | The shipped command surface and the table shape added                                                               |
| 2026-12-17 | [ADR-261217-02](../../../docs/261217-02-lean-pr-route/index.md)             | `lean` flies a `pr` route that reads where the work sits. `main` unpushed cuts from the last pushed position with the `main` fallback; a worktree cuts fresh from its head. With neither it stops: nothing pushed. The route pushes the branch and opens the pr: title from the commit subject, body from the record's changelog, `Refs: ADR-…` footer. It stops at the open pr; merging stays a separate word. All steps are inline, no step page open. The worktree cut stands as a labeled assumption. The route stays live-only until the owner orders the seed fold | The `pr` route added                                                                                                |
| 2026-12-17 | [ADR-261217-07](../../../docs/261217-07-worktree-check-regression/index.md) | `lean/code` closes its flights again: `worktree` runs after `verify`, `changelog` and `commit` at the tail, `report` last, orders 1–11. The removal that orphaned the pages was unrecorded, so restoration is the grounded default; the charter names its work plainly, with no coined process vocabulary                                                                                                                                                                                                                                                                | The closing steps restored                                                                                          |
| 2026-12-18 | [ADR-261218-01](../../../docs/261218-01-workflow-audit/index.md)            | `lean/code`'s `enrich` and `reach` run inline, their pages deleted                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | The audit's inline ruling landed                                                                                    |

## Implementation References

- `apps/loop/src/prompts/workflows/core/eval/`
- `apps/loop/src/prompts/workflows/lean/bugfix/`
- `apps/loop/src/prompts/workflows/lean/code/`
