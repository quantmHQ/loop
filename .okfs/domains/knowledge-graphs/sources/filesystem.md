---
type: Subsystem
title: Filesystem
description: Records and documents on the filesystem: claim binding, search, and reads through the `docs` tool.
donts: Not about claim naming strategies or configuration keys (Configuration); not about control plane or workflows.
parent: knowledge-graphs/sources/
timestamp: 2026-12-18
---

# Filesystem

> Records and documents on the filesystem: claim binding, search, and reads through the `docs` tool.

## Problem

Records on the filesystem are claim-named folders of markdown documents, or flat claim-named files, under the records root. The knowledge-bundle tool dispatches four modes behind one entry. `search`, `show`, and `log` read the OKF bundle; allocation is the only records operation. An agent can reserve a record but cannot find or read one without shelling out. One dispatcher for two trees also leaves no home for records parsing and ranking distinct from the bundle's.

## Architecture

### Tool Split

One tool per tree, split by what a tool reads.

| Tool   | Modes                    | Reads                       |
| ------ | ------------------------ | --------------------------- |
| `okfs` | `search`, `show`, `log`  | OKF bundle at `okf.path`    |
| `docs` | `next`, `search`, `show` | records root at `adrs.path` |

Exactly one mode is accepted per call. `okfs.next` is removed, not aliased: callers use `docs.next`, which takes the same input and returns the same output. `okfs` keeps its `search`, `show`, and `log` surface; its internals use the shared machinery.

### Records Index

The records index covers the records root: a claim-named folder is a record with its `.md` documents. A claim-named file at the root is a record with one document. A record has no frontmatter of its own: the title comes from the first document title, the description from the first non-empty document description. Id dialects (record folder, document path, flat file) normalize once in the index, not per tool.

### docs.next

`docs.next` takes `{ record?, name }` and returns `{ name }`, the finished claim name. The allocator is two-branch: with `record`, the claim allocates inside that record. Record-less, the records root is the home, and the claim mints a new record folder as a side effect. The allocator and its spec live in `docs`; allocation semantics and the naming strategy are unchanged.

The lean workflows bind every claim to its governing record. A changelog claims inside the record the work flew against, named by the commission or the preceding document. Bugfix resolves its record preceding-document-first: the commission's named document verbatim, ranked search second, a new record last. The resulting document lands on the governing record, its name governed by the claim naming strategy documented under Configuration.

### docs.search

`docs.search` takes exactly one of `query` or `path`, plus an optional `limit` (default 5, maximum 25).

- `query`: BM25 ranks records and documents over titles, descriptions, record slugs, and bodies.
- `path`: lists the records whose documents cite the repo path under `Implementation References`, most references first. A reference missing on disk is flagged. A miss degrades to a keyword search tagged `by name`.

### docs.show

`docs.show` takes `{ page, section?, full? }`.

- A record id outlines its documents, each with title and section list; a document id outlines its headings.
- `section` returns one exact heading verbatim; `full` returns the body, or every document body for a record.
- An unknown id returns `not_found: <page>` with `isError`.

### Shared Machinery

Both trees' indexes parse and rank through one shared machinery, so records search and bundle search behave alike; a copy drifts from the bundle index.

## Anti-patterns

| Anti-pattern                               | Why it fails                                                                                                                 | Correct approach                                                                                                 | Source                                                                          |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Id dialects normalized per tool            | Record folder, document path, and flat file drift apart when every tool parses its own                                       | Normalize once in the records index                                                                              | [ADR-20261210-03](../../../../docs/20261210-03-docs-tool/index.md)              |
| Frontmatter expected on a record           | A record has no frontmatter of its own, so nothing is there to parse                                                         | Derive the title from the first document title and the description from the first non-empty document description | [ADR-20261210-03](../../../../docs/20261210-03-docs-tool/index.md)              |
| A second index copies the bundle's parsing | Duplicated frontmatter and section parsing diverges from the bundle index                                                    | Factor parsing into one shared module before the second index exists                                             | [ADR-20261210-03](../../../../docs/20261210-03-docs-tool/index.md)              |
| `okfs.next` kept as an alias               | An alias keeps the mixed dispatcher alive and callers on it                                                                  | Remove `okfs.next`; callers move to `docs.next` with the same input and output shape                             | [ADR-20261210-03](../../../../docs/20261210-03-docs-tool/index.md)              |
| A record-less document claim               | The claim mints a new record home as a side effect and lands the document off the record the work flew against               | Claim inside the governing record; a changelog claims where the work flew                                        | [ADR-20261217-01](../../../../docs/20261217-01-record-doc-claiming/index.md)    |
| Search-first record resolution             | Ranked search returns relevance, never identity; a wrong-subject record wins by accident of vocabulary                       | Resolve preceding-document-first: named document verbatim, ranked search second, a new record last               | [ADR-20261217-01](../../../../docs/20261217-01-record-doc-claiming/index.md)    |
| A claim named by its bare kind             | The document lands off the general style (`01-diagnosis.md`), with no `{name}` component tying it to its preceding document | Claim `{name}-{kind}`: `{name}` inherited verbatim from the preceding document, else the record's slug           | [ADR-20261217-01](../../../../docs/20261217-01-record-doc-claiming/index.md)    |

## Contradictions

None detected.

## Related

- [Configuration](../../configuration.md): the configuration keys `okf.path` and `adrs.path`, and the claim naming strategy `docs.next` applies.

## Evolution

| Date       | ADR                                                                          | Key Decision                                                                                                                                                         | Change            |
| ---------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 2026-12-10 | [ADR-20261210-03](../../../../docs/20261210-03-docs-tool/index.md)           | Records get their own tool, split by what a tool reads; records metadata derives from documents; parsing and ranking factored into shared modules                    | Domain introduced |
| 2026-12-17 | [ADR-20261217-01](../../../../docs/20261217-01-record-doc-claiming/index.md) | Document claims bind to their governing record; bugfix resolves preceding-document-first over search-first; pre-fix records keep their old-style names, no migration | Binding protocol  |

## Implementation References

- `src/tools/docs/docs.ts`: the dispatcher and the one-mode schema
- `src/tools/docs/idx.ts`: the records index; rebuilds when a file's mtime changes
- `src/tools/docs/next.ts`: claim allocation for the records root
- `src/tools/docs/search.ts`: keyword ranking and path citation lookup
- `src/tools/docs/show.ts`: outline, section, and full-body reads
- `src/core/markdown.ts`: frontmatter, H2 sections, and `Implementation References` parsing, shared by both indexes
- `src/core/ranker.ts`: the BM25 ranker over a minimal `Source` shape, shared by `docs`, `loops`, and the OKF index
- `src/tools/okf/okfs.ts`: the bundle dispatcher, `next` removed
- `src/main.ts`: registers the `docs` tool next to `okfs`
- `.agents/quantm/workflows/lean/code/steps/changelog.md`: the changelog claims inside the record the work flew against
- `.agents/quantm/workflows/lean/bugfix/steps/record.njk`: the record resolves preceding-document-first — named document, ranked search, new record
