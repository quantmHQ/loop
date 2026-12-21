---
type: Subsystem
title: Installed Content
description: what an install places and how it resolves — the workflows homes, the install marker, and the setup handoff
donts: Not about the wizard's prompts and report, not about the development sync, not about authored workflows, not about configuration precedence.
parent: install-experience/
timestamp: 2026-12-21
---

# Installed Content

> what an install places and how it resolves — the workflows homes, the install marker, and the setup handoff

## Problem

A write phase is only half an install. What lands must resolve at runtime, stay distinguishable from user edits, and hand off to a per-project half the installer cannot do. Workflows are user property the flywheel and the user both author in, so an installer that owned their judgment would coerce the owner. The repository guide is user property too, and appending to it from a shell script is coercion. The split: the installer places and stamps; an agent-side skill owns everything per project.

## Architecture

### Installed Workflows

The bundled workflows tree is the install source, never a runtime root. Workflow lookup resolves from two installed homes only, `~/.agents/quantm/workflows` and `{project}/.agents/quantm/workflows`, project winning. Until `--install` runs, no workflows are installed in either home and nothing resolves. Rendering keeps its own pipe on the control plane; only scanning is install-first.

`--install` copies the tree as-is, no rendering and no extension filtering. Command tables and probe files ship beside the workflows that need them and resolve from the installed homes too. User scope targets the user home; project scope targets the project root.

State rolls up exactly like a skill folder: `same` only when every file matches, and any differing file makes the whole tree a conflict. The conflict is skipped as a dim row pointing at `qtm setup`. Every write lands with a backup, so an edited installed workflow is never silently clobbered. Updates are not an installer mode: the copy stays plain, and the update judgment runs agent-side through `qtm setup`'s workflow update.

### The Install Marker

Every installer action stamps the scope's config file with an install section whose version holds the installer version that acted. Project scope stamps the repository root's config file; user scope stamps the user config directory's file. The marker records an action, not configuration: the engine never consults it at runtime, and humans do not edit it. Servers older than the key ignore it silently. It is the baseline that separates installer content from user overrides, the pointer the next agent reads before acting on an installed tree.

### The Setup Handoff

The install splits in two halves. The installer places the skills and stamps the marker. `qtm setup`, a named reference in the router's index, owns the rest: installing workflows, writing the repository guide block, pulling workflow updates. The installer's only role after the write phase is the panel's next-step line. It reads: `Restart <names>, then run qtm setup in a project to finish setup.`

The guide block is ~5 rules-only lines between exact `<!-- quantm:begin -->` and `<!-- quantm:end -->` markers. Its rules: one sentence of what quantm is; route loop-shaped work through `qtm`; installed surfaces are generated and never hand-edited. The rest: read records through the tools; records are append-only. The block ships inside the reference; `same` and `conflict` match the repository's block against that text. Exact string match is the whole mechanism, so re-running setup catches drift on demand.

The write protocol is agent-side and ask-before-write, on one home file at the repository root. `<root>/AGENTS.md` if present, else `<root>/CLAUDE.md`, else create `<root>/AGENTS.md`. Both present is one question, and never both are written.

| State      | Detection                              | Action                                                                              |
| ---------- | -------------------------------------- | ----------------------------------------------------------------------------------- |
| `new`      | no block between the markers           | append the block                                                                     |
| `same`     | block matches the shipped text exactly | say so, stop                                                                         |
| `conflict` | block differs                          | show both; one question: keep the repository's text or replace with the shipped text |

On `conflict` the repository's text stands unless the owner chooses the shipped text. The states reuse the installer's vocabulary, so the report reads uniform next to the installer's own lines.

Workflow updates keep the agent-side shape: pack the marked package version, extract its bundled workflows tree, and diff against the installed tree. Matches pull forward; anything else is the user's and stays. A fresh install has nothing to update; the update runs only on request.

Boundaries:

- No deterministic guide-writer in the installer: the guide file is user property, and appending from a shell script is coercion.
- No per-harness guide variants: one home file, chosen by detection at run time.
- No block versioning, no resolver, no doctor, no uninstall.
- No facts section in the block: tools own facts, the router owns mechanics, the charters own the loops' rules.

## Anti-patterns

| Anti-pattern                                      | Why it fails                                                                                                                         | Correct approach                                                                | Source                                                            |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Serving workflows from the bundled root           | Pages resolve wherever the package cache put them: hashed absolute paths, uneditable and unowned                                     | Resolve only from the two installed homes; the bundled tree is the install seed | [ADR-261215-02](../../../docs/261215-02-cmds-tools-dir/index.md)  |
| Silently overwriting an edited installed workflow | The installed tree is owned and edited in place; a silent overwrite destroys local edits                                             | Conflict on any differing file, backup every write; resolution runs through `qtm setup` | [ADR-261215-02](../../../docs/261215-02-cmds-tools-dir/index.md)  |
| Wrapping agent-executable shell in installer code | The design names an agent as the update flow's consumer; the installer cannot run the flow as written. A three-way resolver landed as wrappers and was cut as scaffolding | Land the pointer; let the consumer define the machinery; the shell lines stay shell | [ADR-261217-05](../../../docs/261217-05-saner-configs/index.md)   |

## Contradictions

None detected.

## Related

- [Installer](installer.md): the write phase that places this content, its conflict vocabulary, and the report that points here.
- [Dev Sync](dev-sync.md): the pipeline that renders and ships the same artifacts in development and release.
- [Control Plane](../../control-plane.md): the runtime side of the split — what resolves from the installed homes once content is placed.
- [Configuration](../../configuration.md): the owner of the config files the marker stamps and of precedence and claim naming.

## Evolution

| Date       | ADR                                                                        | Key Decision                                                                                                                                                                                                                                                                     | Change                    |
| ---------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 2026-12-15 | [ADR-261215-02](../../../docs/261215-02-cmds-tools-dir/index.md)           | Install-first: workflows resolve from the two installed homes only; the installer copies the bundled tree as-is, command tables and probes shipping beside their workflows                                                                                                                                                        | Installed workflows added |
| 2026-12-15 | [ADR-261215-02](../../../docs/261215-02-cmds-tools-dir/index.md)           | A three-way resolver landed and was cut inside the record: the update judgment moved agent-side; the installer copies plain                                                                                                                                                      | Update machinery cut      |
| 2026-12-17 | [ADR-261217-05](../../../docs/261217-05-saner-configs/index.md)            | Authored config leaves the generated directory: reads and installer writes at the repository root and the user config directory. The installer stamps an install-version marker per scope                                                                                          | Config relocated; marker added |
| 2026-12-19 | [ADR-261217-05](../../../docs/261217-05-saner-configs/index.md)            | `qtm setup` owns the skill's half: the guide block write protocol (append, match, or conflict, ask-before-write) and the workflow update diff against the marked version. The installer at the time printed `next: qtm setup`                                                     | Setup handoff added       |

## Implementation References

- `apps/loop/src/tools/loop/entries.ts`: `installed()` — the roots minus the bundled seed; `scan()` walks the installed roots only
- `apps/loop/src/install/sources.ts`: the install-marker readers over the scope's config files
- `apps/loop/src/prompts/skills/qtm/references/setup.md`: the setup guide — home-file rule, the three block states, the shipped block, the workflow-update shape
- `apps/loop/src/prompts/skills/qtm/`: the skill folder whose reference carries the handoff
