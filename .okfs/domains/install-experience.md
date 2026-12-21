---
type: Domain
title: Install Experience
description: the install experience of the harness — capability survey, install UX, installed workflows, the install marker, the setup handoff, the dev sync, and the published bin
donts: Not about authored workflows, not about control-plane runtime semantics, not about knowledge graphs.
parent: root
timestamp: 2026-12-21
---

# Install Experience

> the install experience of the harness — capability survey, install UX, installed workflows, the install marker, the setup handoff, the dev sync, and the published bin

## Problem

Installing the loop package into an agent harness means placing three coupled artifacts: the MCP server entry, the caller's skill, the worker's agent. Each harness stores them in different files, with different schemas and different abilities to scope one to the other. The three are one unit: a caller with no agent cannot send work anywhere, so a partial install strands half the caller–agent pair. Hand placement drifts: an entry collides with harness-managed content, and a plain JSON editor destroys a comment-bearing config file. The repository's harness needs them at development time; a raw copy delivers unrendered Nunjucks templates and a symlink write corrupts build output in `dist`.

## Architecture

### The Three-Artifact Unit

`loop --install` installs one unit: the MCP server entry, the `qtm` skill for the caller, and the `flywheel` agent that runs the workflows. No subset is offered.

| Harness     | Server entry                                                 | Skill                                        | Agent                                 |
| ----------- | ------------------------------------------------------------ | -------------------------------------------- | ------------------------------------- |
| OpenCode    | `mcp.servers.quantm` in its JSONC config, global and project | the shared skills folder, global and project | its agents folder, global and project |
| Claude Code | none: inlined in the agent                                   | none: served over MCP by the quantm server   | its agents folder, global             |
| Cursor      | `mcpServers.quantm` in its MCP config, global and project    | the shared skills folder                     | its agents folder, global             |

The skill folder is copied whole from the package's bundled prompts. One folder serves OpenCode and Cursor, which both read it. Neither speaks the skills extension as a client, so the folder is their only delivery path. Claude Code takes no copy. The quantm server serves the same rendered skills over MCP, and claude reads them as a client. A folder copy would only duplicate the served catalog and go stale, shadowing the served skills.

The agent body is shared; only the frontmatter differs per harness. OpenCode adds `mode: subagent` and `quantm_*` permissions. Claude Code adds `tools: mcp__quantm__*` and an inline server entry. Cursor declares the agent and inherits the parent's tools. Claude Code's server is inlined because its global config file is managed by Claude Code; the installer never edits it.

### Detection

`loop` takes one argument: bare `loop` serves MCP on stdio, `--install` runs the wizard, and anything else throws and prints the shrunken usage line. The program handles `--install` before it starts the stdio server.

| Harness     | Detected when                                             |
| ----------- | --------------------------------------------------------- |
| OpenCode    | `opencode` on `PATH`, or `~/.config/opencode` exists      |
| Claude Code | `claude` on `PATH`, or `~/.claude` exists                 |
| Cursor      | `~/.cursor` exists, or `.cursor` in the working directory |

Detection is the wizard's competence statement: the opening renders the detected set, and undetected harnesses are never listed or selectable. Nothing detected prints `No supported harness detected.` plus the harness catalog as text, the only place the catalog survives, and exits 1. Exactly one detected harness skips the harness question and goes straight to scope.

### Interactive Journey

The wizard runs only when stdin and stdout are terminals. Prompts render through `@clack/prompts`, imported dynamically from the CommonJS build; its `require(esm)` load sets the floor: `engines.node` is `>=20.19.0`.

Two questions; everything else is a statement:

- Opening: the banner names the version, then `Detected: <names>`.
- Harnesses: a multiselect over the detected harnesses in registry order (`opencode`, `claude`, `cursor`), all pre-checked; detection order never leaks into rendering.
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
- No installer flags: harness names, `--project`, `--dry-run`, and `--force` are gone; bare `--install` is the only install shape, kept distinct from bare stdio mode.
- No scripted or CI install mechanism: non-TTY means no wizard. Owned trade-off: `--install` is unusable in pipes and containers.
- No conflict resolution in the installer: the skip-and-point report is the whole conflict story; `qtm setup` owns resolution as it owns updates.
- No path questions, no advanced mode: defaults are defaults; there is no second tier of questions.
- No Claude Desktop support: it supports neither skills nor agents.
- No remote or cloud agents: they read their own team configuration.
- No version pinning policy for the recorded server command.

### Installed Workflows

The bundled `workflows/` tree is the install source, never a runtime root. Workflow lookup resolves from two installed homes only, `~/.agents/quantm/workflows` and `{project}/.agents/quantm/workflows`, project winning. Until `--install` runs, no workflows are installed in either home and nothing resolves. Before this rule, `scan()` served the bundled pages straight from the npm cache: hashed absolute paths, uneditable and unowned. Rendering keeps its own pipe on the control plane; only scanning is install-first.

`--install` copies the tree as-is, no rendering and no extension filtering. Command tables, probe files, and `_cmds/` ship beside the workflows that need them and resolve from the installed homes too. User scope targets `~/.agents/quantm/workflows`; project scope targets the project root.

The Done panel prints a `✓ Workflows` row with the file count. State rolls up exactly like a skill folder: `same` only when every file matches, and any differing file makes it a conflict. The conflict is skipped as a dim row pointing at `qtm setup`. Every write lands with a `.bak` backup, so an edited installed workflow is never silently clobbered. Updates are not an installer mode: the copy stays plain, and the update judgment runs agent-side through `qtm setup`'s workflow update.

### The Install Marker

Every installer action stamps the scope's config file with an `[install]` section whose `version` holds the installer version that acted. Project scope writes `<root>/quantm.toml`; user scope writes `~/.config/quantm/config.toml`. The marker records an action, not configuration: the engine never consults it at runtime, and humans do not edit it. Servers older than the key ignore it silently. It is the baseline that separates installer content from user overrides, the pointer the next agent reads before acting on an installed tree.

### The Setup Handoff

The install splits in two halves. `npx --install` places the skills and stamps the marker. `qtm setup`, a named reference in the router's index, owns the rest: installing workflows, writing the repository guide block, pulling workflow updates. The installer's only role after the write phase is the panel's next-step line. It reads: `Restart <names>, then run qtm setup in a project to finish setup.` Cancel returns before it; an already-installed run replaces the write with its own `qtm setup` pointer.

The guide block is ~5 rules-only lines between exact `<!-- quantm:begin -->` and `<!-- quantm:end -->` markers. Its rules: one sentence of what quantm is; route loop-shaped work through `qtm`; installed surfaces are generated and never hand-edited. The rest: read records through the tools; records are append-only. The block ships inside the reference; `same` and `conflict` match the repository's block against that text. Exact string match is the whole mechanism, so re-running setup catches drift on demand.

The write protocol is agent-side and ask-before-write, on one home file at the repository root. `<root>/AGENTS.md` if present, else `<root>/CLAUDE.md`, else create `<root>/AGENTS.md`. Both present is one question, and never both are written.

| State      | Detection                              | Action                                                                              |
| ---------- | -------------------------------------- | ----------------------------------------------------------------------------------- |
| `new`      | no block between the markers           | append the block                                                                     |
| `same`     | block matches the shipped text exactly | say so, stop                                                                         |
| `conflict` | block differs                          | show both; one question: keep the repository's text or replace with the shipped text |

On `conflict` the repository's text stands unless the owner chooses the shipped text. The states reuse the installer's vocabulary, so the report reads uniform next to the installer's own lines.

Workflow updates keep the agent-side shape: `npm pack @quantm.io/loop@<marked>`, extract `package/dist/prompts/workflows`, diff against `.agents/quantm/workflows`; matches pull forward, anything else is the user's and stays. A fresh install has nothing to update; the update runs only on request.

Boundaries:

- No deterministic guide-writer in the installer: the guide file is user property, and appending from a shell script is coercion.
- No per-harness guide variants: one home file, chosen by detection at run time.
- No block versioning, no resolver, no doctor, no uninstall.
- No facts section in the block: tools own facts, the router owns mechanics, the charters own the loops' rules.

### Dev Sync Target

The repository's own OpenCode harness is served by a development target (`pnpm nx opencode @quantm.io/loop`), not by the wizard. A `parts` filter (`--install --skill`, `--install --agent`) was rejected as the alternative; do not build both: one mechanism serves development. The target serves OpenCode only.

One surface owns every direction; it declares the surfaces and directions as data and dispatches `opencode`, `loopback`, and `status`. The two per-direction scripts are gone. The nx targets keep their names and contract (`cache: false`, `cwd: {workspaceRoot}`); a `sync-status` target runs the report. Edge behavior carries over: directions, always-overwrite, the symlink guards, and exit 1 on a missing live tree.

Two artifacts, two directions. Skills embed the OS runtime, so the installed copy must be the rendered whole; a symlink cannot stand in for the render. The forward sync carries the rendered skills and the flywheel agent, nothing else. Workflows are the opposite track: they are developed in the installed tree, and only stable versions ship back through `nx loopback`, the sole writer of `.agents/quantm/workflows`. A down-sync of workflows breaks the track: every skills sync would overwrite live workflow edits in the development tree. A fresh clone needs no seed step: the installed tree is committed.

The sync renders the repository's own templates, never whatever a global installation holds: a global install can supply stale templates. It writes to the installer's project-scope paths, so a path change cannot fork the installer and the sync. The bundled skills (`qtm`, `instruct`) go to the harness's skill folder; the flywheel agent goes to the agent path.

It never writes the harness's own config or the sources file: this project must not change either.

Its write semantics invert the installer's by design: it always overwrites, with no `.bak` and no conflict check. Overwriting local edits is its purpose; git is the only undo. Symlink guards stand: a write through a link changes `dist`. The down sync removes the top-level skill-dir link before writing; the up sync guards per file. Only links are removed; normal directories holding other skills stay.

Every sync act stamps source→destination sha256 hashes into the committed sync manifest: entries keyed by workspace-relative POSIX destination, each `{ source, source_hash, hash }`. Keys stay sorted and bytes stable, so re-running a sync never dirties the manifest. The manifest records hashes only; it never mediates conflicts, and git remains the only undo.

`pnpm nx sync-status @quantm.io/loop` answers what's where in one command: pending promotion, rendered-skill freshness, and manifest coverage. Pending promotion means changed, added, or gone files, live vs seed. Freshness is stale or missing rendered skills against a fresh render. Coverage is seed files with no manifest entry; presence only, hash staleness is not checked. Freshness covers seed-produced artifacts only: the in-place skills (`standards`, `typescript`) have no bundle source and are invisible to it by design. The plugin row is one presence line, absent until the Antigravity assembly exists.

The manifest rides every act: a commit touching the workflows seed must carry its manifest entries. The enforcement point, commit hook or CI, is unsettled; the report names violations, nothing prevents them yet. Until the next sanctioned promotion stamps them, seed workflow files read `unstamped`: a pre-manifest backlog, not a defect. Bytecode is excluded from the report only: the up sync still copies `__pycache__/` and `*.py[cod]` as-is.

The target is not cached: a cached replay would silently skip writes into the repository. It runs at the workspace root, because a wrong working directory writes into another tree. The manifest logic carries a spec pinning `skip`, `stamp`, promotion, and uncovered states; the targets themselves verify manually.

### The Published Bin

The built entry ships as both `bin` and `main`. Its first bytes are `#!/usr/bin/env node`, carried as line 1 of the source entry; the swc build preserves it, so no build-time injection exists. Shell exec of the bin (`npx --install`, global installs, direct `.bin/loop` calls) hands the file to node instead of the shell. Node strips the hashbang when the same file loads as `main`, so the two roles coexist; module consumers pay nothing. The cost is one comment line in the source entry.

## Anti-patterns

| Anti-pattern                                                  | Why it fails                                                                                                         | Correct approach                                                                            | Source                                                            |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Installing a subset of the artifacts                          | A caller with no agent cannot send work; the three are one unit                                                      | Install the server entry, skill, and agent together                                         | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) |
| Editing `~/.claude.json` for the server entry                 | Claude Code manages the file itself                                                                                  | Inline the server in the agent file, scoped by `mcp__quantm__*`                             | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) |
| Shelling out to a harness CLI to install                      | Installation inherits each CLI's flags and TTY behavior instead of one testable path                                 | Edit the configuration files directly                                                       | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) |
| Rewriting a file that fails to parse                          | A hand-edited JSONC loses comments and unrelated keys                                                                | Report `unreadable` and skip the file; exit 1 only for the server entry                     | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) |
| Treating detection as the install list                        | The choice stops being explicit; undetected targets get written                                                      | Render detected harnesses only, all pre-checked; the two selections are the consent         | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) |
| Regenerating `config.toml` wholesale                          | Claim padding and unrelated keys are lost                                                                            | Update only the keys whose value changed                                                    | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) |
| Interrogating first contact                                   | Jargon questions (`Scope [global:]`, `OKF bundle`, `Records`) ask a user who has not yet learned what quantm is       | Ask two questions (harnesses, scope), then write; state everything else, paths default silently | [ADR-261219-03](../../docs/261219-03-install-wizard/index.md)     |
| Resolving conflicts with a flag and a rerun                   | First contact meets `--force` vocabulary and a restarted command                                                     | Skip, report dim, and point at `qtm setup`; the installer owns no resolution                | [ADR-261219-03](../../docs/261219-03-install-wizard/index.md)     |
| Holding the sync contract as prose                            | Enforcement lived in convention: the forward sync grew a workflows branch, and a direct seed write shipped broken include paths only a test run caught | Declare surfaces and directions as data in one surface; stamp every act in the manifest | [ADR-261219-03](../../docs/261219-03-install-wizard/index.md)     |
| Leaving the seed's lag unobservable                           | Nothing reports pending promotion, so drift surfaces only as breakage                                                | `sync-status` reports pending promotion, rendered-skill freshness, and manifest coverage    | [ADR-261219-03](../../docs/261219-03-install-wizard/index.md)     |
| Copying skill files raw into the harness                      | Nunjucks syntax reaches the agent unrendered                                                                         | Render through the prompt pipeline before writing                                           | [ADR-261212-01](../../docs/261212-01-opencode-sync/index.md)      |
| Rendering the sync target from `homes()`                      | A global installation can supply stale templates over the repository's                                               | Render the repository's own templates only                                                  | [ADR-261212-01](../../docs/261212-01-opencode-sync/index.md)      |
| Writing through a symlink in a skill path                     | The write lands in the link's target (`dist`), corrupting build output                                               | Remove links only before the write; keep normal directories                                 | [ADR-261212-01](../../docs/261212-01-opencode-sync/index.md)      |
| Letting the dev sync write `opencode.json`                    | This project must not change the harness's own config                                                                | Write only the skills and the agent                                                         | [ADR-261212-01](../../docs/261212-01-opencode-sync/index.md)      |
| Building a `--install` parts filter alongside the sync target | Two mechanisms for the same job, and the shipped parser grows                                                        | Serve development through the Nx target only                                                | [ADR-261212-01](../../docs/261212-01-opencode-sync/index.md)      |
| Serving workflows from the bundled root                       | Pages resolve wherever npm cached the package: hashed absolute paths, uneditable and unowned                         | Resolve only from the two installed homes; the bundled tree is the install seed             | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)     |
| Silently overwriting an edited installed workflow             | The installed tree is owned and edited in place; a silent overwrite destroys local edits                             | Conflict on any differing file, `.bak` every write; resolution runs through `qtm setup`     | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)     |
| Writing workflows in the forward dev sync                     | Every skills sync would overwrite live workflow edits in the development tree                                        | Ship stable versions back through `nx loopback`, the sole writer of the installed workflows | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)     |
| Shipping a bin without `#!/usr/bin/env node`                  | npm links `.bin` but never rewrites bin contents; exec returns ENOEXEC and zsh parses the JavaScript as shell script | Carry the shebang as line 1 of the source entry; the swc build preserves it at byte 0       | [ADR-261216-02](../../docs/261216-02-loop-bin-shebang/index.md)   |
| Counting on an installed npx version to self-heal             | npx caches are version-keyed; an installed version never picks up the fix                                            | Publish a patch release; unblock now with `node` on the cached `dist/main.js`               | [ADR-261216-02](../../docs/261216-02-loop-bin-shebang/index.md)   |
| Wrapping agent-executable shell in installer code             | The design names an agent as the update flow's consumer; the installer cannot run the flow as written. `tree.ts` and the `plan.ts` resolver landed as wrappers and were cut as scaffolding | Land the pointer; let the consumer define the machinery; the two shell lines stay shell | [ADR-261217-05](../../docs/261217-05-saner-configs/index.md)      |
| Copying the skill folder for a harness that reads skills over MCP | The copy only duplicates the served catalog; an old folder copy shadows the served skills | Serve the bundled skills over MCP; copy only for harnesses with no extension client | [ADR-261219-02](../../docs/261219-02-claude-skills-served/index.md) |

## Contradictions

None detected.

## Related

- [Configuration](configuration.md): the owner of the config file, the `okf.path` and `adrs.path` keys the installer writes from silent defaults, and of precedence and claim naming.
- [Knowledge Graphs](knowledge-graphs/index.md): the OKF bundle and records trees those paths select.
- [Control Plane](control-plane.md): the runtime side of the split — what `loops`, `leap`, cmds, and probes resolve from the installed homes, and the render pipe behind installed pages.

## Evolution

| Date       | ADR                                                               | Key Decision                                                                                                                                                                                                                                                                     | Change                    |
| ---------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 2026-12-11 | [ADR-261211-01](../../docs/261211-01-install-experience/index.md) | One-command install of the three-artifact unit: detect harnesses, preview every write, edit files directly with `.bak` backups. Claude Code's server inlined in its agent. Sources recorded in `config.toml`, interactive only                                                   | Domain introduced         |
| 2026-12-12 | [ADR-261212-01](../../docs/261212-01-opencode-sync/index.md)      | Dev sync target `opencode` on `@quantm.io/loop` over a `--install` parts filter. Renders the repository's templates; writes the skills and flywheel agent to the installer's project paths. Never touches `opencode.json`; overwrites with a symlink guard; git is the only undo | Dev serving path added    |
| 2026-12-15 | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)     | Install-first: workflows resolve from the two installed homes only; `--install` copies the bundled tree as-is, with cmds, probes, and `_cmds/` shipping beside their workflows                                                                                                   | Installed workflows added |
| 2026-12-15 | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)     | Dev-sync reversal: the forward sync carries the rendered skills and the flywheel agent only; `nx loopback` is the sole writer of `.agents/quantm/workflows`                                                                                                                      | Sync directions corrected |
| 2026-12-16 | [ADR-261216-02](../../docs/261216-02-loop-bin-shebang/index.md)   | The published bin ships `#!/usr/bin/env node` at byte 0: line 1 of the source entry, preserved by the swc build; the probed injection fallback was dropped                                                                                                                       | Executable bin restored   |
| 2026-12-17 | [ADR-261217-05](../../docs/261217-05-saner-configs/index.md)      | Authored config leaves the generated directory: reads and installer writes at `<root>/quantm.toml` and `~/.config/quantm/config.toml`; the installer stamps an `[install] version` marker per scope                                                                             | Config relocated; marker added |
| 2026-12-17 | [ADR-261217-05](../../docs/261217-05-saner-configs/index.md)      | A three-way resolver (`tree.ts`, the `plan.ts` classification) landed and was cut inside the record: the update judgment moved agent-side; the installer copies plain                                                                                                          | Update machinery cut      |
| 2026-12-19 | [ADR-261217-05](../../docs/261217-05-saner-configs/index.md)      | `qtm setup` owns the skill's half: the guide block write protocol (`new`/`same`/`conflict`, ask-before-write) and the workflow update diff against the marked version; the installer prints `next: qtm setup`                                                                    | Setup handoff added       |
| 2026-12-19 | [ADR-261219-02](../../docs/261219-02-claude-skills-served/index.md) | Claude takes no skills copy: the quantm server serves the bundled skills over MCP. `--install claude` plans server, agent, config, and workflows only                                                        | Skill copy dropped        |
| 2026-12-19 | [ADR-261219-03](../../docs/261219-03-install-wizard/index.md)     | The wizard is the only install path: `--install` loses every argument; two questions, detected harnesses and machine-or-project scope, then write with zero confirm. The Done panel replaces per-file rows; conflicts skip and point to `qtm setup`; non-TTY refuses | Install surface rebuilt   |
| 2026-12-19 | [ADR-261219-03](../../docs/261219-03-install-wizard/index.md)     | `@clack/prompts` loads through a dynamic `require(esm)` from the CommonJS build; `engines.node` moves from `>=20` to `>=20.19.0`                                                                                                                                                 | Node floor raised         |
| 2026-12-19 | [ADR-261219-03](../../docs/261219-03-install-wizard/index.md)     | One dx surface: `dx/sync.ts` dispatches `opencode`, `loopback`, and `status`; every act stamps sha256 hashes into the committed `sync-manifest.json`; `sync-status` reports pending promotion, freshness, and coverage                                                           | Sync enforcement mechanized |

## Research

### Antigravity plugin (design)

The Harness proposal in [ADR-261217-06](../../docs/261217-06-antigravity-mcp/index.md) is obsolete: it wrote `~/.gemini/config/mcp_config.json` directly. Antigravity's plugin system is the install mechanism, with native skill discovery, plugin subagents, and a distribution channel behind it. The superseding design ([04-antigravity-plugin-design.md](../../docs/261219-03-install-wizard/04-antigravity-plugin-design.md)) closes that record's declared gap: `agents/flywheel.md` ships as a plugin subagent, so `agent`-kind loops run.

The plugin is a release-channel mirror: `apps/loop/plugin/` assembles from the seed at release, stamped in the sync manifest. Its `mcp.json` points at the published npm package (`npx -y @quantm.io/loop`), version in lockstep with `@quantm.io/loop`. It follows the portable Agent Plugins 1.1.0 spec, not the native `mcp_config.json` format. Skills ship in the plugin with native discovery; the guide block ships as `rules/AGENTS.md`, always-on. In Antigravity projects `qtm setup` never edits the repository guide. Workflows and `quantm.toml` stay out: the installed plugin directory is read-only and replaced on update, so project state resolves through `roots()` from the workspace. The wizard points, never writes: Antigravity detection (`agy` binary, `~/.gemini/config`) renders one dim line pointing at `agy plugin install`, and the installer never touches `~/.gemini`.

Open before any landing, in one live Antigravity session: `agy plugin validate --strict`, then install. Whether Antigravity spawns the stdio server with the workspace root as `cwd` is [261217-06/01](../../docs/261217-06-antigravity-mcp/01-antigravity-mcp-design.md)'s unvalidated hypothesis, now load-bearing for `roots()`. Whether bundled MCP tools arrive namespaced `<plugin>_<server>`, breaking the `qtm` skill's contract, has suffix matching as its fallback. The two skill channels are open too: the server serves skills over MCP while Antigravity discovers `skills/` natively; the fallback is a serve-skills opt-out. Local stdio plugins do not carry into Remote Agents sessions; presence stays local-first.

## Implementation References

- `apps/loop/src/install/args.ts`: argument parsing — three shapes only: no arguments serves stdio, `--install` runs the wizard, anything else throws
- `apps/loop/src/install/detect.ts`: harness probes
- `apps/loop/src/install/plan.ts`: the pure planner — action list per harness, scope, and conflict state; `Paths.skill` optional, the skill folder action added only when the target defines one
- `apps/loop/src/install/edit.ts`: JSON/JSONC merge with `.bak` backup
- `apps/loop/src/install/sources.ts`: `config.toml` read and key-level update; `stamped`/`marked` read the `[install]` version
- `apps/loop/src/install/prompt.ts`, `report.ts`, `run.ts`: prompts, the Done panel, orchestration, and the restart/setup pointer
- `apps/loop/src/install/report.spec.ts`: pins the panel contract — the report never prints `✓` for a file it did not write
- `apps/loop/src/main.ts`: line-1 shebang; dispatches `--install` before the stdio server starts
- `apps/loop/src/tools/loop/entries.ts`: `installed()` — the roots minus the bundled seed; `scan()` walks the installed roots only
- `apps/loop/src/prompts/skills/qtm/`: the skill folder copied whole
- `apps/loop/src/prompts/skills/qtm/references/setup.md`: the setup guide — home-file rule, `new`/`same`/`conflict`, the shipped block, the workflow-update shape
- `apps/loop/src/prompts/agents/flywheel/<harness>.njk`: agent templates, one per harness
- `apps/loop/src/dx/sync.ts`: the one sync surface — surfaces and directions as data; dispatches `opencode`, `loopback`, and `status`
- `apps/loop/sync-manifest.json`: the committed manifest — sha256 per act, entries keyed by workspace-relative POSIX destination
- `apps/loop/project.json`: the `opencode`, `loopback`, and `sync-status` target wiring
