---
title: Docs Tool Changelog
description: Records get their own tool, and okfs keeps the bundle
---

# Changelog: Docs Tool

## Summary

Records left the knowledge-bundle tool. `okfs` serves the OKF bundle with `search`, `show`, and `log`; `docs` serves the records root with `next`, `search`, and `show`. Both indexes read their roots from `config.ts` and parse pages through `core/markdown.ts`; both rank with `core/ranker.ts`. Exactly one mode is accepted per call.

## Interface

| Tool   | Modes                    | Reads                              |
| ------ | ------------------------ | ---------------------------------- |
| `okfs` | `search`, `show`, `log`  | OKF bundle at `okf.path`           |
| `docs` | `next`, `search`, `show` | records root at `adrs.path`        |

`docs.next` takes `{ record?, name }` and returns `{ name }`, the finished claim name. `okfs.next` is removed.

`docs.search` takes exactly one of `query` or `path`, plus an optional `limit` (default 5, maximum 25). `query` ranks records and documents with BM25. `path` lists the records whose documents cite a repo path under `Implementation References`, most references first, flags a reference that is missing on disk, and degrades to a keyword search tagged `by name` when nothing cites the path.

`docs.show` takes `{ page, section?, full? }`. A record id outlines its documents and each document's headings; a document id outlines its headings. `section` returns one heading verbatim; `full` returns the body, or every document body for a record. A missing id returns `not_found: <page>` with `isError`.

## Added

- `src/tools/docs/docs.ts`: the dispatcher and the one-mode schema.
- `src/tools/docs/idx.ts`: the records index. A claim-named folder is a record with its `.md` documents; a claim-named file is a record with one document. Record title and description come from the first document title and the first non-empty document description. The index rebuilds when a file's mtime changes.
- `src/tools/docs/next.ts`: claim allocation for the records root.
- `src/tools/docs/search.ts`: keyword ranking and path citation lookup.
- `src/tools/docs/show.ts`: outline, section, and full-body reads.
- `src/core/markdown.ts`: frontmatter, H2 sections, and `Implementation References` parsing, shared by both indexes.
- `src/core/ranker.ts`: the BM25 ranker over a minimal `Source` shape, shared by `docs`, `loops`, and the OKF index.

## Changed

- `src/tools/okf/okfs.ts`: no longer accepts `next`; it dispatches `search`, `show`, and `log` only.
- `src/tools/okf/idx.ts`: imports `meta`, `refs`, and `split` from `core/markdown` and `ranker` from `core/ranker`. It re-exports `Section` and `Ref`.
- `src/tools/okf/search.ts`: still ranks through the local `src/tools/okf/ranker.ts`; the bundle index it searches is built by `core/ranker`.
- `src/tools/okf/next.ts` and `next.spec.ts`: no longer exist under `tools/okf`; the allocator and its tests live under `tools/docs`.
- `src/main.ts`: registers the `docs` tool next to `okfs`.

## Decisions

- Split by what a tool reads. `okfs` reads the OKF bundle; `docs` reads the records root.
- `docs.next` returns the complete name. The caller formats nothing.
- The records index derives record metadata from its documents because a record has no frontmatter of its own.
- `okfs.next` is removed rather than aliased. Callers move to `docs.next` with the same input and output shape.

## Verification

`pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --parallel=1` passes all four targets. The test run is 17 suites and 96 tests. The docs suites hold 10 `next`, 8 `show`, 7 `search`, and 2 dispatcher tests.
