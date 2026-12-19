---
title: 'cmds — commands beside the charter'
description: "Ship the step; its commands belong to the repo that adopts it — leap({cmds}), project ?? machine ?? bundled ?? [], usage stays the step's prompt"
---

# cmds — commands beside the charter

## The shortcoming

one-test ships with lean/code. Its deterministic branch tells the worker to run commands, each must pass. The page cannot name the commands: the test command in this repo is not the test command in yours. The shipped page is not the user's to edit — it belongs to the workflow and is replaced on every upgrade. The step ships in a state that cannot run outside its home repo, or runs with commands the user never chose.

The work at hand: ship one-test, and let others modify its commands. Every shipped step that runs anything carries the same gap.

Boundary: this is not a runtime question, not a sandboxing question, not a compiler. Prompts run in claude/opencode; the design has two facades — mcp and prompts — and nothing else.

> What is the least complicated way to ship a step while letting others modify its commands?

## The split

Principle: the page ships; the commands belong to the repo that adopts it. The page keeps the how and the when — the usage discipline, in text. The commands move to a file beside the charter: the shipped workflow declares defaults there, and the adopting repo's file outranks them.

## The file

Proposed: `cmds.{toml|yaml}` beside each routine's charter — `workflows/{name}/{routine}/cmds.toml`, and `workflows/{name}/cmds.toml` when the workflow has no routine. Shape: step name → named commands.

```
step name:
  command name: command
  command name: command
```

lean/code ships its default beside its charter:

```toml
[one-test]
pass = "pnpm exec nx test loop"
typecheck = "pnpm exec nx run-many -t build"
```

The file is worker-visible by design — no `_` prefix; a worker asking for commands must be able to get them. Serialization is a decision, not the design; the shape is the design.

## The call

```
leap({ cmds: { name, step, routine? } })
```

The query is always "get me the commands for this step."

## The lookup

Proposed: `project ?? machine ?? bundled ?? []`, easy exit at the first root that declares the step:

```ts
project[step] ?? machine[step] ?? bundled[step] ?? [];
```

Precedence: shipped < machine < project — a shipped default is overridden machine- or project-wise because of how the lookup happens. The chain reuses how the engine already resolves every file it serves; no new machinery.

## The return

The step's table, flattened to `command-name: command` lines. Only that step's table; the worker holds nothing about other steps. An empty result is a legal state — a step with no commands is a step with no commands — and it returns quiet: success, not error.

## Usage is the step's text

How and when the step uses its commands depends on the text inside the step. It can be any prompt. one-test's text says run every command, each must pass; another step's text might say start the one named `serve` and keep it running; another treats them as reference. The shipped text reads the same in every repo; the commands differ per repo. That is the ship/modify contract: the text is the workflow's, the commands are the repo's, and how the commands run is still the prompt's job.

The surface is commands-available — not lint, not test. First consumer: lean/code's deterministic branch; the lint-key line in one-test.md is replaced by it, and the page text keeps the usage it already carries.

## Facade verdict

Boundary: two facades only — mcp and prompts. The prompts-only facade, worker reads the file at a path, fails for shipped workflows: the shipped file sits where a worker cannot be prompted to look. Choice: the mcp facade delivers, usage stays in prompts. Trade-off: delivery depends on the engine's roots resolution — the same dependency every leap already carries.

## Fences

- Not runtime, not sandboxing, not a compiler — the harness runs commands the way it already runs everything; the design adds no execution semantics.
- Not global config — beside the charter wins; the override sits next to the thing it overrides.
- Not a permission system — the binding reading, a step may run only what is bound to it, is deferred to its own pass.

## Open

- The empty result hides typos: a misspelled step name returns `[]` exactly like an undeclared one. Accepted while the call is cheap to re-check.
- A shipped workflow with no cmds file runs with an empty result; the shipped page text carries its own empty case. Whether lean/code's deterministic branch requires a file or accepts the assert-based self-check alone is the refine's call once this lands.
- `{toml|yaml}` stays open in the name; the shape does not change with the serialization.
