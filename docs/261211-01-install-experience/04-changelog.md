---
title: Install Experience Changelog
description: What loop --install detects, asks, writes, and returns
---

# Changelog: Install Experience

## Summary

`loop --install` adds the MCP server entry, the `qtm` skill, and the `flywheel` agent to OpenCode, Claude Code, or Cursor. It detects which harnesses exist, asks for the target harness, scope, and source paths, previews every write, then installs. The installer edits files directly and makes a `.bak` copy before changing an existing file.

## Interface

```sh
loop --install                          # interactive on a TTY
loop --install opencode claude          # named harnesses; no harness prompt
loop --install all                      # every supported harness
loop --install --project                # repo scope; default is global
loop --install --dry-run                # full preview, no writes
loop --install --force                  # replace conflicting content
```

`--install` must be the first argument. No arguments serve MCP over stdio. An unknown argument prints the usage line and exits 1.

The harness argument is one or more of `opencode`, `claude`, `cursor`, or `all`. A named harness must also be detected; otherwise the installer prints `not found: <names>` and exits 1 before writing anything.

Interactive mode runs only when stdin and stdout are both TTYs. Named harnesses install without a TTY. `--project` selects project scope and skips the scope question. Without it, the default scope is global and interactive mode still asks.

## Detection

| Harness     | Detected when                                                    |
| ----------- | ---------------------------------------------------------------- |
| OpenCode    | `opencode` is on `PATH`, or `~/.config/opencode` exists          |
| Claude Code | `claude` is on `PATH`, or `~/.claude` exists                     |
| Cursor      | `~/.cursor` exists, or `.cursor` exists in the working directory |

Detection decides what the prompt offers and what a named harness may target. No detected harness prints the supported list and exits 1.

## Interactive flow

When no harness is named on the command line, the prompt lists the detected harnesses and always asks, even when only one is found:

```text
Found:
  1  OpenCode
  2  Claude Code
  3  Cursor

Install for [1,2,3]:
```

The answer accepts numbers (`1,3`), names (`opencode,cursor`), `all`, or an empty line for every found harness. Invalid input prints `Choose from: opencode, claude, cursor.` and asks again.

The scope prompt runs unless `--project` was passed:

```text
Scope [global]:
```

It accepts `global`, `project`, `g`, `p`, or an empty line for `global`.

The source prompt always runs in interactive mode and is the only place the OKF bundle and records roots are configured:

```text
  OKF bundle [.okfs]:
  Records    [docs]:
```

The defaults come from the existing `config.toml` in the selected scope; without a file they are `.okfs` and `docs`. Empty input keeps the shown value. An entered path is written as given; the installer does not echo a resolved path.

The preview names every target and its action:

```text
Will write:
  OpenCode (global)
    ~/.config/opencode/opencode.json  + MCP server "quantm"
    ~/.agents/skills/qtm  new
    ~/.config/opencode/agents/flywheel.md  new
  Config
    ~/.agents/quantm/config.toml  okf .okfs · adrs docs
```

Action details are `new`, `+ MCP server "quantm"`, `already installed`, `shared`, `cannot edit (invalid JSON)`, `conflict (use --force)`, or the changed config keys. When no config file is needed, the Config line reads `defaults, no file written`.

`Continue? [Y/n]:` accepts an empty line or `y`. Any other answer prints `Cancelled. Nothing written.` and exits 0. Ctrl+C exits 130. Neither writes a file. `--dry-run` prints the preview and, when a change is pending, `Dry run. Nothing written.`, then exits 0 without asking.

When every action is already in place, the installer prints `quantm is already installed for <names>.` and exits 0.

## Artifacts

Each harness receives a skill folder and an agent file. OpenCode and Cursor also receive a JSON MCP entry; Claude Code receives the server inline in its agent file.

| Harness     | Server entry                                                           | Skill                                        | Agent                                                                   |
| ----------- | ---------------------------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------- |
| OpenCode    | `~/.config/opencode/opencode.json` (global), `opencode.json` (project) | `~/.agents/skills/qtm`, `.agents/skills/qtm` | `~/.config/opencode/agents/flywheel.md`, `.opencode/agents/flywheel.md` |
| Claude Code | none; inlined in the agent                                             | `~/.claude/skills/qtm`, `.claude/skills/qtm` | `~/.claude/agents/flywheel.md`                                          |
| Cursor      | `~/.cursor/mcp.json`, `.cursor/mcp.json`                               | `~/.agents/skills/qtm`, `.agents/skills/qtm` | `~/.cursor/agents/flywheel.md`                                          |

For OpenCode, the target is the first existing file among `.opencode/opencode.json(c)` and `opencode.json(c)` under the scope root, falling back to `opencode.json`. The entry is `mcp.servers.quantm` with `{ type: "local", command: ["npx", "-y", "@quantm.io/loop"] }`. For Cursor, the entry is `mcpServers.quantm` with `{ type: "stdio", command: "npx", args: ["-y", "@quantm.io/loop"] }`.

The skill folder is `skills/qtm` from the package, copied whole: `SKILL.md`, `references/agent.md`, and `references/bootstrap.md`.

The agent is rendered from `agents/defs/flywheel/<harness>.njk` around the shared `body.njk`. Claude Code and Cursor declare `name: flywheel` and a description; OpenCode declares the description without a `name`. OpenCode adds `mode: subagent` and `quantm_*` permissions; Claude Code adds `tools: mcp__quantm__*` and an inline `quantm` server using `npx -y @quantm.io/loop@latest`; Cursor carries only the description and inherits the parent tools.

## Write rules

- An existing file is copied to `<file>.bak` before its first edit.
- JSONC edits go through `jsonc-parser`, so comments and unrelated keys survive. A file that cannot be parsed is reported as `cannot edit (invalid JSON)` and left untouched.
- A server entry with identical content is `already installed`. A different entry is a conflict and is skipped unless `--force` is set.
- A skill file or agent file with identical content is skipped. Different content is a conflict and is skipped unless `--force` is set.
- A skill folder is `same` only when every file matches, `conflict` when any file differs, and `new` otherwise.
- The skill path shared by OpenCode and Cursor appears once; a new shared folder is marked `shared`.
- `config.toml` is updated only with the keys whose value differs. Every other key, including claim padding, stays. An existing file is copied to `.bak`. If both values are the default and no file exists, no file is written.
- Non-interactive mode never reads stdin and never writes `config.toml`; the server defaults apply.
- Each harness is processed independently. One failure does not stop the others.

## Results and exit codes

Results print one line per harness: `✓` written, `=` already installed, `✗` failed. The line lists `server added`, `skill installed`, `agent installed`, or the failure reason. A `✗` on any harness makes the exit code 1. A successful write prints `Restart <harnesses> to load quantm.` and names only the harnesses that changed.

| Code | Meaning                                                                    |
| ---- | -------------------------------------------------------------------------- |
| 0    | Installed, skipped, already installed, dry run, or cancelled               |
| 1    | No harness found, named harness not detected, bad usage, or a write failed |
| 130  | Interrupted with Ctrl+C                                                    |

## Decisions

- Edit configuration files directly; the installer does not shell out to another tool.
- Ask for the harness even when detection finds one, so the choice stays explicit.
- Keep the source prompt interactive only. Without a TTY, the server defaults or an existing file apply and no config is written.
- Inline the Claude Code server in the agent so the installer never edits `~/.claude.json`.
- Treat detection as a permission check for named harnesses, not as a silent install list.
- Use one skill folder for OpenCode and Cursor through `~/.agents/skills`, and a separate copy for Claude Code under `~/.claude/skills`.

## Verification

`pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --parallel=1` passes all four targets. The test run is 17 suites and 96 tests, including the install suites for arguments, detection, planning, editing, skills, and sources.
