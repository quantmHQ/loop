---
type: Domain
title: Sources
description: The sources of knowledge graphs: trees on disk, each with its index and serving tool.
donts: not about control plane or workflows
timestamp: 2026-12-17
---

# Sources

> The sources of knowledge graphs: trees on disk, each with its index and serving tool.

## Problem

Knowledge-graph content reaches an agent from trees on disk: the OKF bundle for the wiki, the records root for decisions. A tree with no reader of its own cannot be queried, and a reader mixed into another tree's tool hides what the modes read. An agent that shells out for reads gets no outline, no section, and no search. Callers that parse a tree's dialects for themselves drift apart.

## Subsystems

- [Filesystem](filesystem.md) (subsystem): records and documents on the filesystem, found and read through the `docs` tool.

## Research

### Bundle serving: exact section lookup

`okfs.show` resolves the page by exact id with a folder-to-`index` fallback and rebuilds the index on any mtime change. The ladder is outline-first: a call without `section` serves the outline, and the caller requests one exposed heading verbatim. `section` matches exact and case-insensitive against `## ` headings only; `###` subsections are unaddressable. A caller skipped the outline and named a heading lifted from a records description. The shared `install-experience` slug made a record document's description line look like a wiki section.

The `not_found` payload carries the error string alone, with no valid-section hints; `leap` appends `did you mean` hints instead. In Code Mode the `isError` flag throws at the call site and aborts the rest of the script. Fix: outline-first caller protocol, no code; one optional line of hardening at `apps/loop/src/tools/okf/show.ts:67` appends the page's sections to the miss payload. H2-only indexing stays; it is the authored contract, not a defect. Source: [ADR-20261216-01](../../../../docs/20261216-01-okfs-show-section-miss/index.md).
