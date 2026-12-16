---
title: 'cmds tools dir — runtime resolution'
description: 'step tables bind string commands or `_cmds/` files; the engine returns real paths, args travel as hints the flying LLM resolves'
---

# cmds tools dir — runtime resolution

A `cmds.toml` entry gains a second shape. The string shape stays as shipped: trusted text, returned untouched. The table shape binds a file from `_cmds/` beside the cmds.toml — the engine resolves the one thing only it knows, the owned copy's real path — and args travel as hints the flying LLM resolves.

## Problem

Commands are cwd-fragile text. A step bound to a relative path only works when the flight's working directory matches the author's assumption; from anywhere else it misses, and the agent must reconstruct the path — agonizing the harness was built to absorb. The `_cmds/` dir has a home (install copies it as-is, loopback folds it back); the command that points at it has no resolution.

## The design

A step table accepts two entry shapes, resolved at read time in `cmds()` (`apps/loop/src/tools/loop/leap.ts`) — the resolver already knows the root and directory of the winning cmds.toml. Together they cover every command: a string for any shell line, a table for commands that need a file the workflow carries.

```toml
[{step}.{alias}]
command = "a command available on path"
filename = "exact filename in _cmds/"                        # optional — resolved to its real path
args = ["literal args", "{hints the flying LLM resolves}"]   # optional
```

- `command` is the leading fragment — a binary, or a binary with flags (`"python3 -O"`).
- `filename` resolves to the absolute path of `_cmds/<filename>` beside the winning cmds.toml; the winning root owns it, no cross-root search.
- `args` travel as written — free-form hints the flying LLM resolves; no vocabulary, no registry.
- Assembly joins `command`, the resolved `filename`, and `args` with single spaces; absent parts leave the line.

Both shapes coexist in one step:

```toml
[build]
quick = "tsc -p . --noEmit"

[build.full]
command = "nx"
filename = "affected-build.mjs"
args = ["--all"]
```

The delivered contract is unchanged: the step still exposes flat `alias: command` lines:

```
quick: tsc -p . --noEmit
full: nx <root>/…/_cmds/affected-build.mjs --all
```

The boundary between engine and agent:

- The engine states mechanical facts it already holds: `filename` → the real path, returned absolute. A file exists at one path or it does not — no judgment enters this.
- Hints are judgment: the resolver substitutes nothing, the flying LLM resolves them — it holds the repo, the config, and the task.
- The resolver never drops an entry. Anomalies warn loudly on stderr — a `_cmds/` file that does not exist, a primitive where a command was meant — and the assembled line still returns, miss visible: the flight agent holds intent and signal together and judges. `no_commands` answers only an empty table.

Choice: resolution happens when the command is read, not when the tree is installed. Baked absolute paths go stale when a tree moves; read-time paths self-heal, and stage 01's as-is copy stays untouched. Cost: one join per entry per call — cheap reads.

## Settled

- Two entry shapes per step table: string (today's contract) and table (`command` required; `filename`, `args` optional).
- `filename` resolves against `_cmds/` beside the winning cmds.toml, returned absolute — the engine states the fact it holds.
- Args are hints: returned verbatim, resolved by the flying LLM. The resolver carries no token machinery.
- The resolver never drops: anomalies warn loudly, the line returns, the flight agent judges. `no_commands` answers only an empty table.
- The lint file renames `mechincal.py` → `mechanical.py` with this flight; its `cmds.toml` binds `mechanical.py`.
- The string shape and the shipped seed files are untouched.
- One change site: `cmds()` in `apps/loop/src/tools/loop/leap.ts`; tests extend the `leap cmds` block — absolute path in the returned line, hint pass-through, missing file warns and still returns, args join, full-line `command`, both shapes in one step.
