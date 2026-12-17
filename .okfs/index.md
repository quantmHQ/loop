---
okf_version: '0.1'
---

# ADR Wiki Index

_Last compiled: 2026-12-17_
_Total ADRs processed: 18_
_Total wiki pages: 8_

## [Configuration](domains/configuration.md)

how a repository adopts the workflow engine without editing it — one config file deciding where knowledge lives and how records are named
_Not about: the authored workflows themselves, not about the runtime that loads and flies them, not about the installer that materializes the configuration._

## [Control Plane](domains/control-plane.md)

The control plane — the runtime authority that loads dynamic step instructions, resolves their commands to real paths at read time, owns cycle cursors and closure checks, and terminates flows on halt.
_Not about: the authored workflows themselves, and not about the vocabulary they are written in._

## [Install Experience](domains/install-experience.md)

the install experience of the harness — capability survey, install UX, installed workflows, the dev sync, and the published bin
_Not about: authored workflows, not about control-plane runtime semantics, not about knowledge graphs._

## [Knowledge Graphs](domains/knowledge-graphs/index.md)

all about knowledge graphs
_Not about: control plane or workflows_

### [Sources](domains/knowledge-graphs/sources/index.md)

The sources of knowledge graphs: trees on disk, each with its index and serving tool.
_Not about: control plane or workflows_

#### [Filesystem](domains/knowledge-graphs/sources/filesystem.md)

Records and documents on the filesystem: claim binding, search, and reads through the `docs` tool.
_Not about: claim naming strategies or configuration keys (Configuration); not about control plane or workflows._

## [Workflows](domains/workflows.md)

writing, authoring and configuring workflows
_Not about: how workflows are served or consumed._

## Concepts

- [control-grammar](concepts/control-grammar.md) — The flywheel's control-flow vocabulary — step, cycle, condition — as authored in charters; checkable guard statements, nesting rules, closure and termination semantics. _Not about: any specific workflow instance, and not about the engine code that parses charters._

## Specs
