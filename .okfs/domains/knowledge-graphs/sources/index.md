---
type: Domain
title: Sources
description: The sources of knowledge graphs: trees on disk, each with its index and serving tool.
donts: not about control plane or workflows
timestamp: 2026-12-15
---

# Sources

> The sources of knowledge graphs: trees on disk, each with its index and serving tool.

## Problem

Knowledge-graph content reaches an agent from trees on disk: the OKF bundle for the wiki, the records root for decisions. A tree with no reader of its own cannot be queried, and a reader mixed into another tree's tool hides what the modes read. An agent that shells out for reads gets no outline, no section, and no search. Callers that parse a tree's dialects for themselves drift apart.

## Subsystems

- [Filesystem](filesystem.md) (subsystem): records and documents on the filesystem, found and read through the `docs` tool.
