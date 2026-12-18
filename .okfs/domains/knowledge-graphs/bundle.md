---
type: Subsystem
title: Bundle
description: The OKF bundle: the knowledge graph itself on disk, its index, and reads through the `okfs` tool.
donts: Not about the records sources or the `docs` tool (Sources); not about control plane or workflows.
parent: knowledge-graphs/
timestamp: 2026-12-18
---

# Bundle

> The OKF bundle: the knowledge graph itself on disk, its index, and reads through the `okfs` tool.

## Problem

The knowledge graph is the OKF bundle: a tree of pages on disk with no reader of its own. An agent that shells out for reads gets no outline, no section, and no search. Callers that parse the pages for themselves drift from the index. The section contract is exact: a caller naming a heading the outline never offered must recover from the miss alone. The records vocabulary is the usual source of such headings.

## Architecture

### Page resolution

`okfs` serves the wiki tree: `search`, `show`, and `log` over the OKF bundle. Page resolution is an exact id lookup with a folder-to-`index` fallback, and the index rebuilds on any mtime change.

### The show ladder

The `show` ladder is outline-first: a call without `section` serves the outline, and the caller requests one exposed heading verbatim.

```text
okfs { show: { page } }             → the outline of `## ` sections
okfs { show: { page, section } }    → one heading, exact case-insensitive match
okfs { show: { page, full: true } } → the body, `### ` content included
not_found: domains/install-experience#What install writes — sections: Problem, Architecture, Anti-patterns, Contradictions, Related, Evolution, Implementation References
```

`section` matches exact and case-insensitive against `## ` headings only; `###` subsections are unaddressable. H2-only indexing is the authored contract, not a defect. A section miss names every section the page serves in the `not_found` payload. The caller picks a valid one from the error alone and retries once. A page with no sections reports `sections: (none)`.

The hint is the only engine-side change. The primary fix stays caller protocol: read the outline first, then request an existing heading verbatim. In Code Mode the `isError` flag throws at the call site and aborts the script, so the hint serves the next attempt.

## Anti-patterns

| Anti-pattern                                  | Why it fails                                                                                                                                | Correct approach                                                       | Source                                                                       |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Naming a section from the records vocabulary  | A record document's description is not a wiki section; the shared `install-experience` slug made one look like a heading the outline offered | Read the outline first, then request an exposed `## ` heading verbatim | [ADR-20261216-01](../../../docs/20261216-01-okfs-show-section-miss/index.md) |
| Requesting a `###` subsection through `section` | Only `## ` headings are sections; the exact match finds nothing                                                                            | Pass `full: true` for content below the outline rungs                  | [ADR-20261216-01](../../../docs/20261216-01-okfs-show-section-miss/index.md) |

## Contradictions

None detected.

## Related

- [Sources](sources/index.md): the records sources behind the graph; the `docs` surface builds the same miss shape.

## Evolution

| Date       | ADR                                                                        | Key Decision                                                                                                                                        | Change            |
| ---------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| 2026-12-16 | [ADR-20261216-01](../../../docs/20261216-01-okfs-show-section-miss/index.md) | Section misses on `show` name the page's valid sections in the `not_found` payload; outline-first caller protocol and H2-only section indexing stand | Serving semantics |

## Implementation References

- `apps/loop/src/tools/okf/show.ts`: the outline-first ladder and the section-miss payload
- `apps/loop/src/tools/okf/idx.ts`: exact id resolution with folder-to-`index` fallback; mtime rebuild
- `apps/loop/src/core/markdown.ts`: the `## `-only section contract, shared by both trees' indexes
