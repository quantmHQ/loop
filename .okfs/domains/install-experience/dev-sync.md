---
type: Subsystem
title: Dev Sync
description: the one dx surface that moves authored content between the live tree, the seed, and the shipped surfaces
donts: Not about authored workflows, not about control-plane runtime semantics, not about the installer's user-facing flow.
parent: install-experience/
timestamp: 2026-12-21
---

# Dev Sync

> the one dx surface that moves authored content between the live tree, the seed, and the shipped surfaces

## Problem

The repository runs two planes: control code and prompt content. The same content must reach three surfaces: the repository's own harness at development time, the published package, and the plugin channel. The sync contract between the planes was once prose, and prose enforcement drifted. A forward sync grew a workflows branch and overwrote live edits; a direct seed write shipped broken include paths. The seed's lag behind the live tree was unobservable.

## Architecture

### Two Planes, One Truth

The seed is the single truth; derived content is build output, never a committed copy.

```mermaid
graph TD
    tree["live workflows tree<br/>the authoring home"] -- "loopback: eval-gated, human-sanctioned" --> seed["the seed<br/>the release artifact; promotion is its only writer"]
    seed -- "build renders · assemble mirrors the plugin" --> build["the build output<br/>package · skills · agent · plugin mirror"]
```

One truth per artifact, one writer per edge. The installed skill surfaces and the flywheel agent are committed links into the build output; a fresh clone resolves with no seed step.

### Build and Links

`nx serve` re-renders while working; `nx build` produces the complete output: the compiled package, the rendered skills, the agent, and the plugin mirror. Dependencies flow in, serve and build flow up, and links resolve. The links are never hand-edited: an edit through a link lands in the build output, so text changes go through the seed and a render.

### The Up Edge

Workflows live in `.agents/quantm/workflows`, the same surface users and the flywheel author in. Only stable versions ship back to the seed, through `nx loopback`, the sole writer of the seed. Loopback never runs before an eval, and an eval is only sanctioned by a human. It overwrites without a conflict check: overwriting is its purpose, and git is the only undo.

A down-sync of workflows is the one forbidden direction: every render pass over the live tree would overwrite authoring edits. Skills are the opposite track, which is why the edges never swap. Skills embed the OS runtime and must ship rendered; workflows are authored in place.

### The Manifest

Every act on a committed edge stamps source-to-destination sha256 hashes into the committed sync manifest. Entries are keyed by workspace-relative POSIX destination, each carrying source, source hash, and destination hash. Keys stay sorted and bytes stable, so re-running an act never dirties the manifest. The manifest stamps committed surfaces only, the workflows up-edge; a commit touching the seed workflows must carry its manifest entries. The enforcement point, commit hook or CI, is unsettled: the status report names violations, nothing prevents them yet. The manifest records hashes only; it never mediates conflicts, and git remains the only undo.

### The Status Report

`pnpm nx sync-status @quantm.io/loop` answers what's where in one command: pending promotion, render freshness at the build location, link health, manifest coverage, and plugin presence. Pending promotion means changed, added, or gone files, live tree versus seed. Freshness is stale or missing rendered skills against a fresh render. Coverage is seed files with no manifest entry; presence only, hash staleness is not checked. Freshness covers seed-produced artifacts only: the in-place skills have no bundle source and are invisible to it by design. Until the next sanctioned promotion stamps them, seed workflow files read `unstamped`: a pre-manifest backlog, not a defect.

### The Plugin Mirror

The Antigravity plugin is a release-channel mirror. It assembles from the seed through the sync surface's assemble act, and `nx build` produces it inside the build output. It follows the portable plugin specification, not Antigravity's native config format. One stdio server points at the published package `@quantm.io/loop`, version in lockstep.

Skills ship in the plugin with native discovery; the guide block ships as always-on rules; `qtm setup` never edits the repository guide in Antigravity projects. The agent ships as a plugin subagent, so agent-kind loops run. Workflows and project configuration stay out: the installed plugin directory is read-only and replaced on update, and project state resolves from the workspace at runtime. The wizard points at this channel and never writes it.

### The Published Bin

The built entry ships as both bin and main. Its first bytes are the node shebang, carried as line 1 of the source entry; the build preserves it, so no build-time injection exists. Shell exec of the linked bin hands the file to node instead of the shell. Node strips the hashbang when the same file loads as main, so the two roles coexist; module consumers pay nothing. The cost is one comment line in the source entry.

## Anti-patterns

| Anti-pattern                                      | Why it fails                                                                                                     | Correct approach                                                                            | Source                                                                        |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Copying skill files raw into the harness          | Nunjucks syntax reaches the agent unrendered                                                                     | Render through the prompt pipeline before any placement                                     | [ADR-261212-01](../../../docs/261212-01-opencode-sync/index.md)               |
| Rendering from a global installation's templates  | A global install can supply stale templates over the repository's                                                | Render the repository's own templates only                                                  | [ADR-261212-01](../../../docs/261212-01-opencode-sync/index.md)               |
| Hand-editing through an installed link            | The write lands in the build output and corrupts it                                                              | Change the seed and render; links resolve, nothing writes through them                      | [ADR-261212-01](../../../docs/261212-01-opencode-sync/index.md)               |
| Writing the harness's own config from the pipeline | This project must not change the harness's own configuration                                                     | The pipeline writes only its own surfaces                                                    | [ADR-261212-01](../../../docs/261212-01-opencode-sync/index.md)               |
| Building a parts filter alongside the sync surface | Two mechanisms for the same job, and the shipped parser grows                                                    | Serve development through the pipeline only                                                  | [ADR-261212-01](../../../docs/261212-01-opencode-sync/index.md)               |
| Syncing workflows down from the seed              | Every render pass over the live tree would overwrite authoring edits                                             | Workflows flow up only; promotion is the seed's only writer                                  | [ADR-261215-02](../../../docs/261215-02-cmds-tools-dir/index.md)              |
| Holding the sync contract as prose                | Enforcement lived in convention: a forward sync grew a workflows branch, and a direct seed write shipped broken include paths only a test run caught | Declare surfaces and directions as data in one surface; stamp committed edges in the manifest | [ADR-261219-03](../../../docs/261219-03-install-wizard/index.md)          |
| Leaving the seed's lag unobservable               | Nothing reports pending promotion, so drift surfaces only as breakage                                            | The status report answers pending promotion, freshness, coverage, links, and plugin presence | [ADR-261219-03](../../../docs/261219-03-install-wizard/index.md)              |
| Shipping a bin without the node shebang           | npm links the bin but never rewrites its contents; exec fails and the shell parses JavaScript                    | Carry the shebang as line 1 of the source entry; the build preserves it at byte 0            | [ADR-261216-02](../../../docs/261216-02-loop-bin-shebang/index.md)            |
| Counting on an installed npx version to self-heal | npx caches are version-keyed; an installed version never picks up the fix                                        | Publish a patch release; unblock now with node on the cached build output                    | [ADR-261216-02](../../../docs/261216-02-loop-bin-shebang/index.md)            |

## Contradictions

None detected.

## Related

- [Installer](installer.md): the wizard that places the installed surfaces, and the pointer line toward this channel's plugin.
- [Installed Content](installed-content.md): the homes, marker, and handoff on the surfaces this pipeline renders and ships.
- [Workflows](../../workflows/index.md): the authoring domain whose live tree is this pipeline's up-edge source.
- [Control Plane](../../control-plane.md): the runtime that serves from the rendered output.

## Evolution

| Date       | ADR                                                                        | Key Decision                                                                                                                                                                                                                                                                     | Change                    |
| ---------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 2026-12-12 | [ADR-261212-01](../../../docs/261212-01-opencode-sync/index.md)            | A dev sync target over a parts filter: render the repository's own templates, write the skills and the flywheel agent, never touch the harness's configuration. Overwrite with guards; git the only undo                                                                            | Dev serving path added    |
| 2026-12-15 | [ADR-261215-02](../../../docs/261215-02-cmds-tools-dir/index.md)           | Dev-sync reversal: the forward track carries the rendered skills and the flywheel agent only; the ship-back becomes the sole writer of the seed                                                                                                                                  | Sync directions corrected |
| 2026-12-16 | [ADR-261216-02](../../../docs/261216-02-loop-bin-shebang/index.md)         | The published bin ships the node shebang at byte 0: line 1 of the source entry, preserved by the build. The probed injection fallback was dropped                                                                                                                                 | Executable bin restored   |
| 2026-12-19 | [ADR-261219-03](../../../docs/261219-03-install-wizard/index.md)           | One dx surface declares the surfaces and directions as data and dispatches the acts. Acts on committed edges stamp sha256 hashes into the committed manifest; a status report answers what's where                                                                                 | Sync enforcement mechanized |
| 2026-12-21 | [ADR-261219-03](../../../docs/261219-03-install-wizard/index.md)           | The Antigravity plugin mirror landed: the assemble act renders it from the seed, and the build produces the complete output. The plugin ships skills, agent, always-on rules, and one stdio server at the published package                                                        | Plugin mirror shipped     |
| 2026-12-21 | [ADR-261219-03](../../../docs/261219-03-install-wizard/index.md)           | The seed becomes the single truth: installed skills and the agent turn into committed links into the build output. The down-edge sync act is gone; the manifest narrows to the workflows up-edge                                                                                   | Build-and-links model     |

## Implementation References

- `apps/loop/src/dx/sync.ts`: the one sync surface — surfaces and directions as data; dispatches `loopback`, `assemble`, and `status`
- `apps/loop/sync-manifest.json`: the committed manifest — sha256 per act, entries keyed by workspace-relative POSIX destination
- `apps/loop/project.json`: the build, serve, loopback, and sync-status target wiring
- `apps/loop/src/main.ts`: the line-1 shebang
- `apps/loop/src/prompts/`: the seed root — skills, agents, and workflows
- `apps/loop/src/prompts/agents/flywheel/<harness>.njk`: the agent template the assemble act renders
- `apps/loop/dist/plugin/`: the assembled plugin mirror — plugin manifest, stdio entry, skills, agent, rules, and assets
