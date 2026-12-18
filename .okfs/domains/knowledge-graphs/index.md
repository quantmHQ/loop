---
type: Domain
title: Knowledge Graphs
description: The knowledge graph itself: the OKF bundle `okfs` serves, fed by records on disk.
donts: not about control plane or workflows
timestamp: 2026-12-18
---

# Knowledge Graphs

> The knowledge graph itself: the OKF bundle `okfs` serves, fed by records on disk.

## Problem

Agents work from knowledge the code cannot give them: what to do, what not to do and why, and what is retired or never chosen. That knowledge lives scattered across records and documents, serving only in bite-sized pieces. Unlinked, it never compounds: an agent re-derives the same lesson instead of reading the one page that holds it. A tree of such knowledge with no reader of its own cannot be queried: no outline, no exact section, no search.

## Subsystems

- [Bundle](bundle.md) (subsystem): the OKF bundle, the knowledge graph itself, read through the `okfs` tool.
- [Sources](sources/index.md) (sub-domain): the sources of knowledge graphs, records and documents on disk, with their index and serving tool.
