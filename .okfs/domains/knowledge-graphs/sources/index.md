---
type: Domain
title: Sources
description: The graph's source material lives here: records and documents on disk, read through the `docs` tool; for the served wiki itself, open Bundle.
donts: not about control plane or workflows
timestamp: 2026-12-18
---

# Sources

> The graph's source material lives here: records and documents on disk, read through the `docs` tool; for the served wiki itself, open Bundle.

## Problem

The sources of the knowledge graph are records and documents on disk under the records root. A tree with no reader of its own cannot be queried, and a reader mixed into another tree's tool hides what the modes read. An agent that shells out for reads gets no outline, no section, and no search. Callers that parse a tree's dialects for themselves drift apart.

## Subsystems

- [Filesystem](filesystem.md) (subsystem): records and documents on the filesystem, found and read through the `docs` tool.
