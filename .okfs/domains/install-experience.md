---
type: Domain
title: Install Experience
description: the install experience of the harness — capability survey, install UX, and its implementation
donts: Not about authored workflows, not about control-plane runtime semantics, not about knowledge graphs.
timestamp: 2026-12-15
---

# Install Experience

> the install experience of the harness — capability survey, install UX, and its implementation

## Problem

Installing the loop package into an agent harness means placing three coupled artifacts: the MCP server entry, the caller's skill, the worker's agent. Each harness stores them in different files, with different schemas and different abilities to scope one to the other — and the three are one unit: a caller with no agent cannot send work anywhere. Hand placement drifts: an entry collides with content the harness manages itself, a plain JSON editor destroys a comment-bearing config, a partial install strands one half of the caller–agent pair. During development the repository's own harness needs the same artifacts; a raw copy delivers unrendered Nunjucks templates, and a write through a symlink lands in `dist`, corrupting build output.

## Architecture

### The Three-Artifact Unit

`loop --install` installs one unit: the MCP server entry, the `qtm` skill for the caller, and the `flywheel` agent that runs the workflows. No subset is offered.

| Harness     | Server entry                                                                                         | Skill                                                           | Agent                                                                                      |
| ----------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| OpenCode    | `mcp.servers.quantm` in `~/.config/opencode/opencode.json(c)` (global), `opencode.json(c)` (project) | `~/.agents/skills/qtm` (global), `.agents/skills/qtm` (project) | `~/.config/opencode/agents/flywheel.md` (global), `.opencode/agents/flywheel.md` (project) |
| Claude Code | none — inlined in the agent                                                                          | `~/.claude/skills/qtm` (global), `.claude/skills/qtm` (project) | `~/.claude/agents/flywheel.md`                                                             |
| Cursor      | `mcpServers.quantm` in `~/.cursor/mcp.json`, `.cursor/mcp.json`                                      | `~/.agents/skills/qtm` — shared with OpenCode                   | `~/.cursor/agents/flywheel.md`                                                             |

The skill folder is copied whole from the package (`src/prompts/skills/qtm`). One folder serves OpenCode and Cursor through `~/.agents/skills`, which both read; Claude Code keeps its own copy under `~/.claude/skills`. The agent body is shared; only the frontmatter differs per harness: OpenCode adds `mode: subagent` and `quantm_*` permissions, Claude Code adds `tools: mcp__quantm__*` and an inline server entry, Cursor declares the agent and inherits the parent's tools. Claude Code's server is inlined because `~/.claude.json` is managed by Claude Code — the installer never edits it.

### Detection

`--install` must be the first argument; the program handles it before it starts the stdio server, and no arguments serve MCP over stdio as before.

| Harness     | Detected when                                             |
| ----------- | --------------------------------------------------------- |
| OpenCode    | `opencode` on `PATH`, or `~/.config/opencode` exists      |
| Claude Code | `claude` on `PATH`, or `~/.claude` exists                 |
| Cursor      | `~/.cursor` exists, or `.cursor` in the working directory |

Detection decides what the harness prompt offers and gates named harnesses: a named harness that is not detected prints `not found: <names>` and exits 1 before anything is written. Detection is a permission check, never a silent install list — the harness question always asks, even with one harness found, so the choice stays explicit.

### Interactive Journey

Interactive mode runs only when stdin and stdout are terminals. Four prompts, in order: harnesses, scope, sources, confirm.

- Harnesses: the answer selects found harnesses by number or name; `all` or an empty line takes every found harness. Invalid input re-asks.
- Scope: `global` or `project`; an empty line takes global. `--project` selects project scope and skips the question.
- Sources: the OKF bundle and records roots — the only place they are configured. Defaults come from the existing `config.toml` in the selected scope, else `.okfs` and `docs`; an empty line keeps the shown value.
- Confirm: the preview names every target with its action — `new`, `+ MCP server "quantm"`, `already installed`, `shared`, `cannot edit (invalid JSON)`, `conflict (use --force)` — and a Config line listing only the keys that will be written, or `defaults, no file written`. An empty line or `y` proceeds; `n` prints `Cancelled. Nothing written.` and exits 0; Ctrl+C exits 130. Nothing is written in either case.

Results print one line per harness — `✓` written, `=` already installed, `✗` failed — and the next-steps line names only the harnesses that changed. A `✗` anywhere exits 1; the other harnesses continue. When every action is already in place, the installer prints `quantm is already installed for <names>.` and exits 0. `--dry-run` runs the full planning path, prints the preview plus `Dry run. Nothing written.` when a change is pending, and exits 0 without asking.

### Non-Interactive Mode

Without a TTY the installer never prompts and never reads stdin. Named harnesses install; with none named, the installer prints the detected set and the usage line, exits 1, and writes nothing. No `config.toml` is written — the server defaults apply.

### Write Rules

- An existing file is copied to `file.bak` before its first edit.
- OpenCode JSONC is edited through `jsonc-parser`: comments and unrelated keys survive. A file that cannot be parsed is reported `cannot edit (invalid JSON)` and left untouched; the snippet is shown instead.
- Identical content is `already installed` and skipped. Different content is a conflict, skipped unless `--force`. A skill folder is `same` only when every file matches — any differing file makes it a conflict.
- `config.toml` is updated key by key: only changed keys are written; every other key, claim padding included, stays byte for byte. An existing file gets the same `.bak` backup. No file is written when both values are the default and none exists.
- The installer edits configuration files directly; it never shells out to another tool.
- Each harness is processed independently: one failure does not stop the others.

### Exit Codes

| Code | Meaning                                                                    |
| ---- | -------------------------------------------------------------------------- |
| 0    | Installed, skipped, already installed, dry run, or cancelled               |
| 1    | No harness found, named harness not detected, bad usage, or a write failed |
| 130  | Interrupted with Ctrl+C                                                    |

### Scope Boundaries

- No `--uninstall`.
- No Claude Desktop support: it supports neither skills nor agents.
- No remote or cloud agents: they read their own team configuration.
- No version pinning policy for the recorded server command.

### Dev Sync Target

The repository's own OpenCode harness is served by a development target — `pnpm nx opencode @quantm.io/loop` — not by `--install`. The shipped `--install` parser does not change, and no CLI framework is added. A `parts` filter (`--install --skill`, `--install --agent`) was rejected as the alternative; do not build both — one mechanism serves development. The target serves OpenCode only.

The sync renders the repository's own templates, never whatever a global installation holds — a global install can supply stale templates. It writes to the installer's project-scope paths — the bundled skills (`qtm`, `instruct`) to `.agents/skills` and the flywheel agent to `.opencode/agents/flywheel.md` — so a path change cannot fork the installer and the sync.

It never writes `opencode.json` or `.agents/quantm/config.toml`: this project must not change the harness's own config or its sources.

Its write semantics invert the installer's by design: it always overwrites — no `.bak`, no conflict check — because overwriting local edits is its purpose and git is the only undo. One guard stands: a symlink in a skill path is removed before the write, because a write through a link changes `dist`; only links are removed, normal directories holding other skills stay.

The target is not cached — a cached replay would silently skip writes into the repository — and runs at the workspace root, because a wrong working directory writes into another tree. There is no test file; verification is manual.

## Anti-patterns

| Anti-pattern                                                  | Why it fails                                                                         | Correct approach                                                                  | Source                                                                |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Installing a subset of the artifacts                          | A caller with no agent cannot send work; the three are one unit                      | Install the server entry, skill, and agent together                               | [ADR-20261211-01](../../docs/20261211-01-install-experience/index.md) |
| Editing `~/.claude.json` for the server entry                 | Claude Code manages the file itself                                                  | Inline the server in the agent file, scoped by `mcp__quantm__*`                   | [ADR-20261211-01](../../docs/20261211-01-install-experience/index.md) |
| Shelling out to a harness CLI to install                      | Installation inherits each CLI's flags and TTY behavior instead of one testable path | Edit the configuration files directly                                             | [ADR-20261211-01](../../docs/20261211-01-install-experience/index.md) |
| Rewriting a file that fails to parse                          | A hand-edited JSONC loses comments and unrelated keys                                | Report `cannot edit (invalid JSON)`, show the snippet, skip the file              | [ADR-20261211-01](../../docs/20261211-01-install-experience/index.md) |
| Treating detection as the install list                        | The choice stops being explicit; named-but-undetected targets get written            | Always ask the harness question; gate named harnesses on detection before writing | [ADR-20261211-01](../../docs/20261211-01-install-experience/index.md) |
| Regenerating `config.toml` wholesale                          | Claim padding and unrelated keys are lost                                            | Update only the keys whose value changed                                          | [ADR-20261211-01](../../docs/20261211-01-install-experience/index.md) |
| Copying skill files raw into the harness                      | Nunjucks syntax reaches the agent unrendered                                         | Render through the prompt pipeline before writing                                 | [ADR-20261212-01](../../docs/20261212-01-opencode-sync/index.md)      |
| Rendering the sync target from `homes()`                      | A global installation can supply stale templates over the repository's               | Render the repository's own templates only                                        | [ADR-20261212-01](../../docs/20261212-01-opencode-sync/index.md)      |
| Writing through a symlink in a skill path                     | The write lands in the link's target — `dist` — corrupting build output              | Remove links only before the write; keep normal directories                       | [ADR-20261212-01](../../docs/20261212-01-opencode-sync/index.md)      |
| Letting the dev sync write `opencode.json`                    | This project must not change the harness's own config                                | Write only the skills and the agent                                               | [ADR-20261212-01](../../docs/20261212-01-opencode-sync/index.md)      |
| Building a `--install` parts filter alongside the sync target | Two mechanisms for the same job, and the shipped parser grows                        | Serve development through the Nx target only                                      | [ADR-20261212-01](../../docs/20261212-01-opencode-sync/index.md)      |

## Contradictions

None detected.

## Related

- [Configuration](configuration.md): the owner of the `config.toml` keys the sources prompt writes — `okf.path` and `adrs.path` — and of precedence and claim naming.
- [Knowledge Graphs](knowledge-graphs/index.md): the OKF bundle and records trees those paths select.

## Evolution

| Date       | ADR                                                                   | Key Decision                                                                                                                                                                                                                                                                     | Change                 |
| ---------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| 2026-12-11 | [ADR-20261211-01](../../docs/20261211-01-install-experience/index.md) | One-command install of the three-artifact unit: detect harnesses, preview every write, edit files directly with `.bak` backups; Claude Code's server inlined in its agent; sources recorded in `config.toml`, interactive only                                                   | Domain introduced      |
| 2026-12-12 | [ADR-20261212-01](../../docs/20261212-01-opencode-sync/index.md)      | Dev sync target `opencode` on `@quantm.io/loop` over a `--install` parts filter: renders the repository's templates, writes the skills and flywheel agent to the installer's project paths, never touches `opencode.json`, overwrites with a symlink guard; git is the only undo | Dev serving path added |

## Implementation References

- `apps/loop/src/install/args.ts`: argument parsing into the install command
- `apps/loop/src/install/detect.ts`: harness probes
- `apps/loop/src/install/plan.ts`: the pure planner — action list per harness, scope, and conflict state, including the shared skill path
- `apps/loop/src/install/edit.ts`: JSON/JSONC merge with `.bak` backup
- `apps/loop/src/install/sources.ts`: `config.toml` read and key-level update
- `apps/loop/src/install/prompt.ts`, `report.ts`, `run.ts`: prompts, result lines, and orchestration
- `apps/loop/src/main.ts`: dispatches `--install` before the stdio server starts
- `apps/loop/src/prompts/skills/qtm/`: the skill folder copied whole
- `apps/loop/src/prompts/agents/flywheel/<harness>.njk`: agent templates, one per harness
- `apps/loop/src/dx/opencode.ts`: the dev sync — renders the repository's templates, writes the skills and the flywheel agent
- `apps/loop/project.json`: the `opencode` target wiring
