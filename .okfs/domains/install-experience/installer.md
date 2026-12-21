---
type: Subsystem
title: Installer
description: the wizard that installs the three-artifact unit — detection, two questions, the write rules, the Done report, and the exit contract
donts: Not about authored workflows, not about control-plane runtime semantics, not about the setup handoff, not about the development sync, not about knowledge graphs.
parent: install-experience/
timestamp: 2026-12-21
---

# Installer

> the wizard that installs the three-artifact unit — detection, two questions, the write rules, the Done report, and the exit contract

## Problem

Installing the loop package into an agent harness means placing three coupled artifacts: the MCP server entry, the caller's skill, the worker's agent. Each harness stores them in different files, with different schemas and different abilities to scope one to the other. The three are one unit: a caller with no agent cannot send work anywhere. Hand placement drifts: an entry collides with harness-managed content, and a plain JSON editor destroys a comment-bearing config file. First contact happens in a terminal, with a user who has not yet learned what quantm is.

## Architecture

### The Three-Artifact Unit

The wizard installs one unit: the MCP server entry, the caller's skill, and the worker agent that runs the workflows. No subset is offered.

| Harness     | Server entry                                        | Skill                                        | Agent                                 |
| ----------- | --------------------------------------------------- | -------------------------------------------- | ------------------------------------- |
| OpenCode    | its MCP mapping key, global and project             | the shared skills folder, global and project | its agents folder, global and project |
| Claude Code | none: inlined in the agent                          | none: served over MCP by the quantm server   | its agents folder, global             |
| Cursor      | its MCP mapping key, global and project             | the shared skills folder                     | its agents folder, global             |

The skill folder is copied whole from the package's bundled prompts. One folder serves OpenCode and Cursor, which both read it. Neither speaks the skills extension as a client, so the folder is their only delivery path. Claude Code takes no copy: the quantm server serves the same rendered skills over MCP, and Claude reads them as a client. A folder copy would only duplicate the served catalog and go stale, shadowing the served skills.

The agent body is shared; only the frontmatter differs per harness. OpenCode adds its subagent mode and the quantm tool permissions. Claude Code adds the quantm tools wildcard and an inline server entry. Cursor declares the agent and inherits the parent's tools. Claude Code's server is inlined because its global config file is managed by Claude Code; the installer never edits it.

### Detection

`loop` takes one argument: bare `loop` serves MCP on stdio, `--install` runs the wizard, and anything else throws and prints the shrunken usage line. The program handles `--install` before it starts the stdio server.

A harness is detected by its binary on `PATH` or its config directory in the user home. Cursor is also detected by a project marker in the workspace. Detection is the wizard's competence statement: the opening renders the detected set, and undetected harnesses are never listed or selectable. Nothing detected prints `No supported harness detected.` plus the harness catalog as text, the only place the catalog survives, and exits 1. Exactly one detected harness skips the harness question and goes straight to scope.

Antigravity is not a harness. Its detection runs on a channel of its own and renders one dim line pointing at the plugin install. The installer never touches Antigravity's own configuration.

### Interactive Journey

The wizard runs only when stdin and stdout are terminals. Prompts render through `@clack/prompts`, imported dynamically from the CommonJS build; its `require(esm)` load sets the floor: `engines.node` is `>=20.19.0`.

Two questions; everything else is a statement:

- Opening: the banner names the version, then the detected set.
- Harnesses: a multiselect over the detected harnesses in registry order, all pre-checked; detection order never leaks into rendering.
- Scope: `This machine (~)` (default) or `This project only (./)`, framed by consequence. No `global`, no config-file vocabulary.
- Write: a spinner covers it. Zero confirm: the two selections are the consent.

OKF and records paths are never asked: they default silently, and `qtm setup` owns per-project configuration. Ctrl-C or a deselected-everything submit prints `Cancelled. Nothing written.` and exits 0; nothing is written.

### The Done Report

The panel is the education surface, not per-file rows. It prints one `✓` line per harness naming what was written (`server · skills · agent`), a Workflows row with the file count, a Config row with the path. The next step closes it: `Restart <names>, then run qtm setup in a project to finish setup.`

The report never prints `✓` for a file it did not write. Skipped conflicts render as dim rows pointing at `qtm setup`, without flipping the exit code. Exit code 1 means exactly one thing: the MCP server entry could not be written, and an install without it is useless. Skipped skills, agent, or workflows surface in the report alone. An already-installed run replaces the write with its own pointer and exits 0: `quantm v<version> is already installed for <names> (<scope>). To update or wire a project, run qtm setup inside your harness.`

### Non-Interactive Mode

Without a TTY the installer refuses before any prompt with one sentence and exits 1, writing nothing: `The installer is interactive. Open a terminal and run: npx -y @quantm.io/loop --install`. Scripted and CI installs are gone with the flags, and no flag returns to reintroduce them.

### Write Rules

- An existing file is copied to `file.bak` before its first edit.
- OpenCode JSONC is edited with a JSONC-aware parser: comments and unrelated keys survive. A file that cannot be parsed at all is `unreadable` and left untouched; the lenient parser keeps partially-recoverable server files writable.
- Identical content is skipped as `same`. Different content is a conflict: skipped and reported dim; `qtm setup` resolves it, no flag does.
- The configuration file is updated key by key: only changed keys are written; every other key, claim padding included, stays byte for byte. An existing file gets the same `.bak` backup. No file is written when both values are the default and none exists.
- The installer edits configuration files directly; it never shells out to another tool.
- Each harness is processed independently: one failure does not stop the others.

### Exit Codes

| Code | Meaning                                                                |
| ---- | ---------------------------------------------------------------------- |
| 0    | Installed, skipped, already installed, or cancelled                    |
| 1    | Nothing detected, an unwritable MCP server entry, no TTY, or bad usage |

### Scope Boundaries

- No `--uninstall`, no doctor, no version management: the wizard installs; nothing else.
- No installer flags: harness names, project scope, dry run, and force are gone. Bare `--install` is the only install shape, kept distinct from bare stdio mode.
- No scripted or CI install mechanism: non-TTY means no wizard. Owned trade-off: the installer is unusable in pipes and containers.
- No conflict resolution in the installer: the skip-and-point report is the whole conflict story; `qtm setup` owns resolution as it owns updates.
- No path questions, no advanced mode: defaults are defaults; there is no second tier of questions.
- No Claude Desktop support: it supports neither skills nor agents.
- No remote or cloud agents: they read their own team configuration.
- No version pinning policy for the recorded server command.
- The installer never writes Antigravity's configuration: the pointer line is the whole installer presence there.

## Anti-patterns

| Anti-pattern                                                  | Why it fails                                                                                                         | Correct approach                                                                            | Source                                                                        |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Installing a subset of the artifacts                          | A caller with no agent cannot send work; the three are one unit                                                      | Install the server entry, skill, and agent together                                         | [ADR-261211-01](../../../docs/261211-01-install-experience/index.md)          |
| Editing Claude Code's global config for the server entry      | Claude Code manages that file itself                                                                                 | Inline the server in the agent file, scoped by the quantm tools wildcard                    | [ADR-261211-01](../../../docs/261211-01-install-experience/index.md)          |
| Shelling out to a harness CLI to install                      | Installation inherits each CLI's flags and TTY behavior instead of one testable path                                 | Edit the configuration files directly                                                       | [ADR-261211-01](../../../docs/261211-01-install-experience/index.md)          |
| Rewriting a file that fails to parse                          | A hand-edited JSONC loses comments and unrelated keys                                                                | Report `unreadable` and skip the file; exit 1 only for the server entry                     | [ADR-261211-01](../../../docs/261211-01-install-experience/index.md)          |
| Treating detection as the install list                        | The choice stops being explicit; undetected targets get written                                                      | Render detected harnesses only, all pre-checked; the two selections are the consent         | [ADR-261211-01](../../../docs/261211-01-install-experience/index.md)          |
| Regenerating the configuration file wholesale                 | Claim padding and unrelated keys are lost                                                                            | Update only the keys whose value changed                                                    | [ADR-261211-01](../../../docs/261211-01-install-experience/index.md)          |
| Interrogating first contact                                   | Jargon questions about scopes and bundle roots ask a user who has not yet learned what quantm is                     | Ask two questions (harnesses, scope), then write; state everything else, paths default silently | [ADR-261219-03](../../../docs/261219-03-install-wizard/index.md)          |
| Resolving conflicts with a flag and a rerun                   | First contact meets force-flag vocabulary and a restarted command                                                    | Skip, report dim, and point at `qtm setup`; the installer owns no resolution                | [ADR-261219-03](../../../docs/261219-03-install-wizard/index.md)              |
| Copying the skill folder for a harness that reads skills over MCP | The copy only duplicates the served catalog; an old folder copy shadows the served skills | Serve the bundled skills over MCP; copy only for harnesses with no extension client | [ADR-261219-02](../../../docs/261219-02-claude-skills-served/index.md)        |
| Writing Antigravity's configuration from the installer        | The plugin channel owns that install; an installer write forks the release story                                     | Render one dim pointer line; the plugin install does the rest                               | [ADR-261219-03](../../../docs/261219-03-install-wizard/index.md)              |

## Contradictions

None detected.

## Related

- [Installed Content](installed-content.md): what the write phase places — the workflows homes, the install marker, and the setup handoff the report points at.
- [Dev Sync](dev-sync.md): the development pipeline behind the same artifacts, and the plugin channel the pointer line names.
- [Configuration](../../configuration.md): the owner of the config file the sources defaults write into, and of precedence and claim naming.
- [Knowledge Graphs](../../knowledge-graphs/index.md): the OKF bundle and records trees the silent defaults select.

## Evolution

| Date       | ADR                                                                        | Key Decision                                                                                                                                                                                                                                                                     | Change                    |
| ---------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 2026-12-11 | [ADR-261211-01](../../../docs/261211-01-install-experience/index.md)       | One-command install of the three-artifact unit: detect harnesses, preview every write, edit files directly with backups. Claude Code's server inlined in its agent. Sources recorded in the scope's config file, interactive only                                                 | Domain introduced         |
| 2026-12-19 | [ADR-261219-02](../../../docs/261219-02-claude-skills-served/index.md)     | Claude takes no skills copy: the quantm server serves the bundled skills over MCP; the installer plans server, agent, config, and workflows only for it                                                                                                                          | Skill copy dropped        |
| 2026-12-19 | [ADR-261219-03](../../../docs/261219-03-install-wizard/index.md)           | The wizard is the only install path: the installer loses every argument; two questions, detected harnesses and machine-or-project scope, then write with zero confirm. The Done panel replaces per-file rows; conflicts skip and point at `qtm setup`; non-TTY refuses            | Install surface rebuilt   |
| 2026-12-19 | [ADR-261219-03](../../../docs/261219-03-install-wizard/index.md)           | `@clack/prompts` loads through a dynamic `require(esm)` from the CommonJS build; the Node engines floor moves to `>=20.19.0`                                                                                                                                                      | Node floor raised         |
| 2026-12-21 | [ADR-261219-03](../../../docs/261219-03-install-wizard/index.md)           | Antigravity joins as a pointer, not a harness: detection renders one dim line toward the plugin install, and the installer never writes Antigravity's configuration                                                                                                               | Plugin channel pointed    |

## Implementation References

- `apps/loop/src/install/args.ts`: argument parsing — three shapes only: no arguments serves stdio, `--install` runs the wizard, anything else throws
- `apps/loop/src/install/detect.ts`: harness probes and the Antigravity detection channel
- `apps/loop/src/install/plan.ts`: the pure planner — action list per harness, scope, and conflict state; the skill folder action added only when the target defines one
- `apps/loop/src/install/edit.ts`: JSON/JSONC merge with `.bak` backup
- `apps/loop/src/install/sources.ts`: config file read and key-level update; the install-marker readers
- `apps/loop/src/install/prompt.ts`, `report.ts`, `run.ts`: prompts, the Done panel, orchestration, and the restart/setup pointer
- `apps/loop/src/install/report.spec.ts`: pins the panel contract — the report never prints `✓` for a file it did not write
- `apps/loop/src/main.ts`: dispatches `--install` before the stdio server starts
- `apps/loop/src/prompts/skills/qtm/`: the skill folder copied whole
- `apps/loop/src/prompts/agents/flywheel/<harness>.njk`: agent templates, one per harness
