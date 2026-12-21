---
okf_version: '0.1'
---

# ADR Wiki Index

_Last compiled: 2026-12-21_
_Total ADRs processed: 26_
_Total wiki pages: 15_

## [Configuration](domains/configuration.md)

how a repository adopts the workflow engine without editing it — one config file deciding where knowledge lives and how records are named
_Not about: the authored workflows themselves, not about the runtime that loads and flies them, not about the installer that materializes the configuration._

## [Control Plane](domains/control-plane.md)

The control plane — the runtime authority that loads dynamic step instructions, resolves their commands to real paths at read time, owns cycle cursors and closure checks, and terminates flows on halt.
_Not about: the authored workflows themselves, and not about the vocabulary they are written in._

## [Install Experience](domains/install-experience/index.md)

the install experience of the harness — capability survey, install UX, installed content, the setup handoff, the dev sync, the published bin, and the plugin mirror
_Not about: authored workflows, not about control-plane runtime semantics, not about knowledge graphs._

### [Dev Sync](domains/install-experience/dev-sync.md)

the development pipeline — build-and-links rendering, the up-edge loopback, the manifest, the status report, and the release mirrors
_Not about: authored workflows, not about control-plane runtime semantics, not about the installer's user-facing flow._

### [Installed Content](domains/install-experience/installed-content.md)

what an install places and how it resolves — the workflows homes, the install marker, and the setup handoff
_Not about: the wizard's prompts and report, not about the development sync, not about authored workflows, not about configuration precedence._

### [Installer](domains/install-experience/installer.md)

the wizard that installs the three-artifact unit — detection, two questions, the write rules, the Done report, and the exit contract
_Not about: authored workflows, not about control-plane runtime semantics, not about the setup handoff, not about the development sync, not about knowledge graphs._

## [Knowledge Graphs](domains/knowledge-graphs/index.md)

The knowledge graph itself: the OKF bundle `okfs` serves, fed by records on disk.
_Not about: control plane or workflows_

### [Bundle](domains/knowledge-graphs/bundle.md)

The OKF bundle: the knowledge graph itself on disk, its index, and reads through the `okfs` tool.
_Not about: the records sources or the `docs` tool (Sources); not about control plane or workflows._

### [Sources](domains/knowledge-graphs/sources/index.md)

The graph's source material lives here: records and documents on disk, read through the `docs` tool; for the served wiki itself, open Bundle.
_Not about: control plane or workflows_

#### [Filesystem](domains/knowledge-graphs/sources/filesystem.md)

Records and documents on the filesystem: claim binding, search, and reads through the `docs` tool.
_Not about: claim naming strategies or configuration keys (Configuration); not about control plane or workflows._

## [Workflows](domains/workflows/index.md)

writing, authoring and configuring workflows
_Not about: how workflows are served or consumed._

### [Authoring](domains/workflows/authoring.md)

the writing path and the template substrate workflows are authored in
_Not about: flying the deterministic recipes; not about how workflows are served or consumed._

### [Recipes](domains/workflows/recipes.md)

the deterministic recipes: lean discipline, pull requests, step commands, probes, and loop evaluation
_Not about: the writing path that authors workflows; not about how workflows resolve or install._

## Concepts

- [control-grammar](concepts/control-grammar.md) — The flywheel's control-flow vocabulary — step, cycle, condition — as authored in charters; checkable guard statements, nesting rules, closure and termination semantics. _Not about: any specific workflow instance, and not about the engine code that parses charters._
- [okf](concepts/okf.md) — Roster contract of the okf loop: the installed surface, and the one-distill-way ruling that governs wiki page minting. _Not about: flying an okf routine (each routine's charter owns that), and not about the content of the wiki's domain pages._

## Specs
