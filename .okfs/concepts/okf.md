---
type: Concept
title: OKF Knowledge-Graph Loop
description: Roster contract of the okf loop: the installed surface, and the one-distill-way ruling that governs wiki page minting.
donts: Not about flying an okf routine (each routine's charter owns that), and not about the content of the wiki's domain pages.
timestamp: 2026-12-18
---

# OKF Knowledge-Graph Loop

> Roster contract of the okf loop: the installed surface, and the one-distill-way ruling that governs wiki page minting.

## Problem

A wiki that mints its pages from records needs exactly one authoring path per page kind. When several surfaces can mint the same pages, the graph forks. The same node takes different shapes under different routines, and consumers cannot tell which surface is current. Retired surfaces compound this: roster entries outlive their removal, and routing keeps sending work to routines that no longer exist. A node's narration also needs one owning page; when that page is missing, the narration cannot be placed without a scope violation.

## Pattern Description

The okf loop's installed surface is six routines, one record or page in, one artifact out:

| Routine        | Artifact                                                     |
| -------------- | ------------------------------------------------------------ |
| `okf/distill`  | domain or concept pages, distilled from one ADR, by lens     |
| `okf/specs`    | one ADR's specs, synced into the wiki registry               |
| `okf/compiler` | one ADR folder, compiled into the wiki                       |
| `okf/classify` | one ADR folder, classified into domains, concepts, and specs |
| `okf/indexer`  | one ADR folder's documents, indexed into its index           |
| `okf/lint`     | one wiki page, checked against the quality rules             |

### One distill way

All page minting flows through `okf/distill`, which takes a lens (`concept` or `domain`) and writes the matching tree: concept pages or domain pages. The rulings make this the one distill way and retire `okf/concepts` and `okf/domains` from the installed surface; a routing charter or document that still names them routes to nothing.

### Narration placement

A page owns the narration about its node. Narration whose owning page does not exist stages in the removed ledger verbatim and restores once the node is minted.

## Anti-patterns

- **Second distill path**: a dedicated routine per page kind forks authoring, minting the same node two ways until the roster stops saying which surface is current. All minting goes through `okf/distill` with a lens. ([ADR-20261218-01](../../docs/20261218-01-workflow-audit/index.md))
- **Neighbor-leaf custody**: placing a node's narration under a leaf that owns no such entity scatters facts across pages that cannot keep them current. Mint the owning node, then restore. ([ADR-20261218-01](../../docs/20261218-01-workflow-audit/index.md))
- **Stale-surface routing**: memory and older documents outlive retirement; routing to `okf/concepts` or `okf/domains` fails at call time. Resolve the installed surface by listing it, never from recall. ([ADR-20261218-01](../../docs/20261218-01-workflow-audit/index.md))

## Variations

No cross-domain variations yet.

## Used In

- [workflows](../domains/workflows/index.md) ([ADR-20261218-01](../../docs/20261218-01-workflow-audit/index.md)) — its recipes leaf carried the roster rulings until this page existed to own them.

## Evolution

| Date       | ADR                                                                | Key Decision                                                                                                            | Change                                                                          |
| ---------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 2026-12-18 | [ADR-20261218-01](../../docs/20261218-01-workflow-audit/index.md) | Roster rulings: `okf/distill` is the one distill way; `okf/concepts` and `okf/domains` retire from the installed surface | Concept minted fresh. Roster-ruling narration restored from the removed ledger. |

## Related
