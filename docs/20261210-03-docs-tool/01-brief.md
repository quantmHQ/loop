---
title: Docs Tool
description: Records get their own MCP tool: next, search, show
---

# Pitch: A Docs Tool for Records

## Problem

`okfs` dispatches four modes behind one entry. `search`, `show`, and `log` read the OKF bundle at `okf.path`; `next` allocates claim names in the records root at `adrs.path`. A records operation lives inside the knowledge-bundle tool, and the records tree has no reader of its own beyond allocation. An agent can reserve a record but cannot find or read one without shelling out.

## Appetite

Small. One relocated module, a records index, and reuse of the existing ranker and markdown parsing. No new dependencies.

## Solution

Split the tools by what they read.

| Tool   | Modes                    | Reads        |
| ------ | ------------------------ | ------------ |
| `okfs` | `search`, `show`, `log`  | OKF bundle   |
| `docs` | `next`, `search`, `show` | records root |

### docs.next

`next.ts` moves unchanged: `{ record?, name }` returns the finished name, strategy-aware (serial or calendar), allocated atomically through a `.claim` lock keyed by sequence.

### docs.search

Same two-mode shape as `okfs.search`:

- `query`: BM25 over record and document titles, descriptions, record slugs, and bodies.
- `path`: records whose documents cite the path under `Implementation References`; a miss degrades to a keyword search tagged `by name`.
- `limit` defaults to 5, capped at 25.

### docs.show

Parity with `okfs.show`: `{ page, section?, full? }`.

- A record id (`20261210-02-custom-config`) yields an outline of its documents, each with title and section list.
- A document id (`20261210-02-custom-config/02-plan`) yields its outline.
- `section` returns one exact heading; `full` returns the whole body.
- Unknown ids return `not_found: <page>` with `isError`.

A records index walks the records root. A claim-named folder is a record; each `.md` inside is a document; a flat claim-named file at the root is a record with one document. Frontmatter and section parsing move to a shared module instead of being duplicated from the OKF index.

## Rabbit Holes

- Id dialects: record folder, document path, flat file. Normalize once in the index, not per tool.
- Record metadata: a record has no frontmatter of its own. Title and description derive from its documents or its slug.
- Index duplication: `idx.ts` parsing must be factored out before a second index exists.
- Breaking change: `okfs.next` ships today. Removing it breaks callers that use it.

## No-Gos

- No rename of `okfs`. The split is about `docs` owning records.
- No HTTP server.
- No change to allocation semantics or naming strategy.
- No new workflow charters.

## Findings

- `OKFS_SCHEMA` accepts exactly one of `search`, `show`, `log`, `next`.
- `next.ts` allocates in `adrs.path`, or a record folder under it.
- `search.ts` and `show.ts` read `okf.path` through `idx.load()`.
- `ranker.ts` is generic over `Doc`; it needs no bundle-specific code.

## Recommendations

- Move `next` first, as a pure relocation with its spec.
- Add the records index, then `show`, then `search`.
- Keep `okfs` unchanged except for dropping the `next` mode.
