---
type: Domain
title: Install Experience
description: the install experience of the harness — capability survey, install UX, installed workflows, the dev sync, and the published bin
donts: Not about authored workflows, not about control-plane runtime semantics, not about knowledge graphs.
parent: root
timestamp: 2026-12-16
---

# Install Experience

> the install experience of the harness — capability survey, install UX, installed workflows, the dev sync, and the published bin

## Problem

Installing the loop package into an agent harness means placing three coupled artifacts: the MCP server entry, the caller's skill, the worker's agent. Each harness stores them in different files, with different schemas and different abilities to scope one to the other. The three are one unit: a caller with no agent cannot send work anywhere, so a partial install strands half the caller–agent pair. Hand placement drifts: an entry collides with harness-managed content, and a plain JSON editor destroys a comment-bearing config file. The repository's harness needs them at development time; a raw copy delivers unrendered Nunjucks templates and a symlink write corrupts build output in `dist`.

## Architecture

### The Three-Artifact Unit

`loop --install` installs one unit: the MCP server entry, the `qtm` skill for the caller, and the `flywheel` agent that runs the workflows. No subset is offered.

| Harness     | Server entry                                                 | Skill                                        | Agent                                 |
| ----------- | ------------------------------------------------------------ | -------------------------------------------- | ------------------------------------- |
| OpenCode    | `mcp.servers.quantm` in its JSONC config, global and project | the shared skills folder, global and project | its agents folder, global and project |
| Claude Code | none: inlined in the agent                                   | its own skills folder, global and project    | its agents folder, global             |
| Cursor      | `mcpServers.quantm` in its MCP config, global and project    | the shared skills folder                     | its agents folder, global             |

The skill folder is copied whole from the package's bundled prompts. One folder serves OpenCode and Cursor, which both read it; Claude Code keeps its own copy.

The agent body is shared; only the frontmatter differs per harness. OpenCode adds `mode: subagent` and `quantm_*` permissions. Claude Code adds `tools: mcp__quantm__*` and an inline server entry. Cursor declares the agent and inherits the parent's tools. Claude Code's server is inlined because its global config file is managed by Claude Code; the installer never edits it.

### Detection

`--install` must be the first argument; the program handles it before it starts the stdio server, and no arguments serve MCP over stdio as before.

| Harness     | Detected when                                             |
| ----------- | --------------------------------------------------------- |
| OpenCode    | `opencode` on `PATH`, or `~/.config/opencode` exists      |
| Claude Code | `claude` on `PATH`, or `~/.claude` exists                 |
| Cursor      | `~/.cursor` exists, or `.cursor` in the working directory |

Detection decides what the harness prompt offers and gates named harnesses. A named harness that is not detected prints `not found: <names>` and exits 1 before anything is written. Detection is a permission check, never a silent install list: the harness question always asks, even with one harness found, so the choice stays explicit.

### Interactive Journey

Interactive mode runs only when stdin and stdout are terminals. Four prompts, in order: harnesses, scope, sources, confirm.

- Harnesses: the answer selects found harnesses by number or name; `all` or an empty line takes every found harness. Invalid input re-asks.
- Scope: `global` or `project`; an empty line takes global. `--project` selects project scope and skips the question.
- Sources: the OKF bundle and records roots, the only place they are configured. Defaults come from the existing configuration file in the selected scope, else `.okfs` and `docs`; an empty line keeps the shown value.
- Confirm: the preview names every target with its action: `new`, `+ MCP server "quantm"`, `already installed`, `shared`, `cannot edit (invalid JSON)`, `conflict (use --force)`. A Config line lists only the keys to be written, or `defaults, no file written`. An empty line or `y` proceeds; `n` prints `Cancelled. Nothing written.` and exits 0; Ctrl+C exits 130. Nothing is written in either case.

Results print one line per harness: `✓` written, `=` already installed, `✗` failed. The next-steps line names only the harnesses that changed. A `✗` anywhere exits 1; the other harnesses continue. When every action is already in place, the installer prints `quantm is already installed for <names>.` and exits 0. `--dry-run` runs the full planning path, prints the preview plus `Dry run. Nothing written.` when a change is pending, and exits 0 without asking.

### Non-Interactive Mode

Without a TTY the installer never prompts and never reads stdin. Named harnesses install; with none named, the installer prints the detected set and the usage line, exits 1, and writes nothing. No configuration file is written: the server defaults apply.

### Write Rules

- An existing file is copied to `file.bak` before its first edit.
- OpenCode JSONC is edited with a JSONC-aware parser: comments and unrelated keys survive. A file that cannot be parsed is reported `cannot edit (invalid JSON)` and left untouched; the snippet is shown instead.
- Identical content is `already installed` and skipped. Different content is a conflict, skipped unless `--force`. A skill folder is `same` only when every file matches: any differing file makes it a conflict.
- The configuration file is updated key by key: only changed keys are written; every other key, claim padding included, stays byte for byte. An existing file gets the same `.bak` backup. No file is written when both values are the default and none exists.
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

### Installed Workflows

The bundled `workflows/` tree is the install source, never a runtime root. Workflow lookup resolves from two installed homes only, `~/.agents/quantm/workflows` and `{project}/.agents/quantm/workflows`, project winning. Until `--install {harness}` runs, `loops` returns nothing and `leap` answers `not_found`; cmds and probes answer `no_commands` and `no_probes`. Before this rule, `scan()` served the bundled pages straight from the npm cache: hashed absolute paths, uneditable and unowned. Rendering is a different pipe: the nunjucks environment still renders installed pages from the bundled `_os` partials; only scanning is install-first.

`--install` copies the tree as-is, no rendering and no extension filtering. Command tables, probe files, and `_cmds/` ship beside the workflows that need them and resolve from the installed homes too. Global scope targets `~/.agents/quantm/workflows`; `--project` targets the project root.

The preview names a `Workflows (scope)` group and the summary prints a `✓/✗/=` Workflows row like any harness's. State rolls up exactly like a skill folder: `same` only when every file matches, and any differing file makes it a conflict. `--force` overrides; every write lands with a `.bak` backup, so an edited installed workflow is never silently clobbered. Updates are re-install: the package is 0.0.x, the shipped workflows are alpha; there is no `--update`, no versioning, no override policy.

### Dev Sync Target

The repository's own OpenCode harness is served by a development target (`pnpm nx opencode @quantm.io/loop`), not by `--install`. The shipped `--install` parser does not change, and no CLI framework is added. A `parts` filter (`--install --skill`, `--install --agent`) was rejected as the alternative; do not build both: one mechanism serves development. The target serves OpenCode only.

Two artifacts, two directions. Skills embed the OS runtime, so the installed copy must be the rendered whole; a symlink cannot stand in for the render. The forward sync carries the rendered skills and the flywheel agent, nothing else. Workflows are the opposite track: they are developed in the installed tree, and only stable versions ship back through `nx loopback`, the sole writer of `.agents/quantm/workflows`. A down-sync of workflows breaks the track: every skills sync would overwrite live workflow edits in the development tree. A fresh clone needs no seed step: the installed tree is committed.

The sync renders the repository's own templates, never whatever a global installation holds: a global install can supply stale templates. It writes to the installer's project-scope paths, so a path change cannot fork the installer and the sync. The bundled skills (`qtm`, `instruct`) go to the harness's skill folder; the flywheel agent goes to the agent path.

It never writes the harness's own config or the sources file: this project must not change either.

Its write semantics invert the installer's by design: it always overwrites, with no `.bak` and no conflict check. Overwriting local edits is its purpose; git is the only undo. One guard stands: a symlink is removed before any write, per file, because a write through a link changes `dist`. Only links are removed; normal directories holding other skills stay.

The target is not cached: a cached replay would silently skip writes into the repository. It runs at the workspace root, because a wrong working directory writes into another tree. There is no test file; verification is manual.

### The Published Bin

The built entry ships as both `bin` and `main`. Its first bytes are `#!/usr/bin/env node`, carried as line 1 of the source entry; the swc build preserves it, so no build-time injection exists. Shell exec of the bin (`npx --install`, global installs, direct `.bin/loop` calls) hands the file to node instead of the shell. Node strips the hashbang when the same file loads as `main`, so the two roles coexist; module consumers pay nothing. The cost is one comment line in the source entry.

## Anti-patterns

| Anti-pattern                                                  | Why it fails                                                                                                         | Correct approach                                                                            | Source                                                            |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Installing a subset of the artifacts                          | A caller with no agent cannot send work; the three are one unit                                                      | Install the server entry, skill, and agent together                                         | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) |
| Editing `~/.claude.json` for the server entry                 | Claude Code manages the file itself                                                                                  | Inline the server in the agent file, scoped by `mcp__quantm__*`                             | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) |
| Shelling out to a harness CLI to install                      | Installation inherits each CLI's flags and TTY behavior instead of one testable path                                 | Edit the configuration files directly                                                       | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) |
| Rewriting a file that fails to parse                          | A hand-edited JSONC loses comments and unrelated keys                                                                | Report `cannot edit (invalid JSON)`, show the snippet, skip the file                        | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) |
| Treating detection as the install list                        | The choice stops being explicit; named-but-undetected targets get written                                            | Always ask the harness question; gate named harnesses on detection before writing           | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) |
| Regenerating `config.toml` wholesale                          | Claim padding and unrelated keys are lost                                                                            | Update only the keys whose value changed                                                    | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) |
| Copying skill files raw into the harness                      | Nunjucks syntax reaches the agent unrendered                                                                         | Render through the prompt pipeline before writing                                           | [ADR-261212-01](../../docs/261212-01-opencode-sync/index.md)      |
| Rendering the sync target from `homes()`                      | A global installation can supply stale templates over the repository's                                               | Render the repository's own templates only                                                  | [ADR-261212-01](../../docs/261212-01-opencode-sync/index.md)      |
| Writing through a symlink in a skill path                     | The write lands in the link's target (`dist`), corrupting build output                                               | Remove links only before the write; keep normal directories                                 | [ADR-261212-01](../../docs/261212-01-opencode-sync/index.md)      |
| Letting the dev sync write `opencode.json`                    | This project must not change the harness's own config                                                                | Write only the skills and the agent                                                         | [ADR-261212-01](../../docs/261212-01-opencode-sync/index.md)      |
| Building a `--install` parts filter alongside the sync target | Two mechanisms for the same job, and the shipped parser grows                                                        | Serve development through the Nx target only                                                | [ADR-261212-01](../../docs/261212-01-opencode-sync/index.md)      |
| Serving workflows from the bundled root                       | Pages resolve wherever npm cached the package: hashed absolute paths, uneditable and unowned                         | Resolve only from the two installed homes; the bundled tree is the install seed             | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)     |
| Silently overwriting an edited installed workflow             | The installed tree is owned and edited in place; a silent overwrite destroys local edits                             | Conflict on any differing file, `--force` to override, `.bak` every write                   | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)     |
| Writing workflows in the forward dev sync                     | Every skills sync would overwrite live workflow edits in the development tree                                        | Ship stable versions back through `nx loopback`, the sole writer of the installed workflows | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)     |
| Shipping a bin without `#!/usr/bin/env node`                  | npm links `.bin` but never rewrites bin contents; exec returns ENOEXEC and zsh parses the JavaScript as shell script | Carry the shebang as line 1 of the source entry; the swc build preserves it at byte 0       | [ADR-261216-02](../../docs/261216-02-loop-bin-shebang/index.md)   |
| Counting on an installed npx version to self-heal             | npx caches are version-keyed; an installed version never picks up the fix                                            | Publish a patch release; unblock now with `node` on the cached `dist/main.js`               | [ADR-261216-02](../../docs/261216-02-loop-bin-shebang/index.md)   |

## Contradictions

None detected.

## Related

- [Configuration](configuration.md): the owner of the `config.toml` keys the sources prompt writes — `okf.path` and `adrs.path` — and of precedence and claim naming.
- [Knowledge Graphs](knowledge-graphs/index.md): the OKF bundle and records trees those paths select.

## Evolution

| Date       | ADR                                                               | Key Decision                                                                                                                                                                                                                                                                     | Change                    |
| ---------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 2026-12-11 | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) | One-command install of the three-artifact unit: detect harnesses, preview every write, edit files directly with `.bak` backups. Claude Code's server inlined in its agent. Sources recorded in `config.toml`, interactive only                                                   | Domain introduced         |
| 2026-12-12 | [ADR-261212-01](../../docs/261212-01-opencode-sync/index.md)      | Dev sync target `opencode` on `@quantm.io/loop` over a `--install` parts filter. Renders the repository's templates; writes the skills and flywheel agent to the installer's project paths. Never touches `opencode.json`; overwrites with a symlink guard; git is the only undo | Dev serving path added    |
| 2026-12-15 | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)     | Install-first: workflows resolve from the two installed homes only; `--install` copies the bundled tree as-is, with cmds, probes, and `_cmds/` shipping beside their workflows                                                                                                   | Installed workflows added |
| 2026-12-15 | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)     | Dev-sync reversal: the forward sync carries the rendered skills and the flywheel agent only; `nx loopback` is the sole writer of `.agents/quantm/workflows`                                                                                                                      | Sync directions corrected |
| 2026-12-16 | [ADR-261216-02](../../docs/261216-02-loop-bin-shebang/index.md)   | The published bin ships `#!/usr/bin/env node` at byte 0: line 1 of the source entry, preserved by the swc build; the probed injection fallback was dropped                                                                                                                       | Executable bin restored   |

## Implementation References

- `apps/loop/src/install/args.ts`: argument parsing into the install command
- `apps/loop/src/install/detect.ts`: harness probes
- `apps/loop/src/install/plan.ts`: the pure planner — action list per harness, scope, and conflict state, including the shared skill path and the `workflows` copy action
- `apps/loop/src/install/edit.ts`: JSON/JSONC merge with `.bak` backup
- `apps/loop/src/install/sources.ts`: `config.toml` read and key-level update
- `apps/loop/src/install/prompt.ts`, `report.ts`, `run.ts`: prompts, result lines, and orchestration
- `apps/loop/src/main.ts`: line-1 shebang; dispatches `--install` before the stdio server starts
- `apps/loop/src/tools/loop/entries.ts`: `installed()` — the roots minus the bundled seed; `scan()` walks the installed roots only
- `apps/loop/src/prompts/skills/qtm/`: the skill folder copied whole
- `apps/loop/src/prompts/agents/flywheel/<harness>.njk`: agent templates, one per harness
- `apps/loop/src/dx/opencode.ts`: the dev sync — renders the repository's templates, writes the skills and the flywheel agent, nothing else
- `apps/loop/src/dx/loopback.ts`: the ship-back sync — the sole writer of `.agents/quantm/workflows`
- `apps/loop/project.json`: the `opencode` target wiring
