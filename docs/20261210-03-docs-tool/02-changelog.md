---
title: Docs Tool Changelog
description: What changed when records moved out of okfs into docs
---

# Changelog: Docs Tool

## Summary

Records work left the knowledge-bundle tool. `okfs` now serves only the OKF bundle; a new `docs` tool owns the records root with three modes: `next`, `search`, `show`.

## Interface

| Tool   | Modes                    | Reads                       |
| ------ | ------------------------ | --------------------------- |
| `okfs` | `search`, `show`, `log`  | OKF bundle at `okf.path`    |
| `docs` | `next`, `search`, `show` | records root at `adrs.path` |

Breaking change: `okfs.next` is removed. Callers move to `docs.next` with the same `{ record?, name }` input and the same `{ name }` output.

## Added

- `src/tools/docs/docs.ts`: the dispatcher. Exactly one of `next`, `search`, `show` per call.
- `src/tools/docs/idx.ts`: records index. A claim-named folder is a record with its `.md` documents; a claim-named file is a record with one document. Rebuilds on mtime change.
- `src/tools/docs/show.ts`: `{ page, section?, full? }`. A record id outlines its documents; a document id outlines its headings. `section` returns one heading verbatim; `full` returns the body. Unknown ids return `not_found: <page>`.
- `src/tools/docs/search.ts`: `{ query?, path?, limit? }`, exactly one of `query` or `path`. `query` ranks with BM25 over the record and document pages. `path` lists records whose documents cite the path, flagging references missing on disk, and degrades to a keyword search tagged `by name`.
- `src/core/markdown.ts`: frontmatter, H2 sections, and implementation references, shared by both indexes.
- `src/core/ranker.ts`: the BM25 ranker, moved from `tools/okf` and typed against a minimal `Source` shape.

## Changed

- `src/tools/okf/okfs.ts`: drops the `next` mode and its import.
- `src/tools/okf/idx.ts`: consumes `core/markdown` and `core/ranker` instead of carrying its own copies. Re-exports `Section` and `Ref`.
- `src/main.ts`: registers the `docs` tool.
- `next.ts` and `next.spec.ts`: moved from `tools/okf` to `tools/docs` with `git mv`.

## Verification

- `build`, `test`, `typecheck`, `lint` pass for `@quantm.io/loop`.
- 61 tests pass: 10 next, 8 docs show, 7 docs search, 2 docs dispatch, plus the existing okf and loop suites.
- Run the pipeline with `--parallel=1`: build cleans `dist` while typecheck reads declarations from it.
