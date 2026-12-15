# ADR-20261210-03: Docs Tool

Records get their own `docs` MCP tool — next, search, show over the records root — while `okfs` keeps only the OKF bundle.
Stages: next relocation → records index → show → search

| Document                           | Summary                                                                                                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-brief.md](01-brief.md)         | Splits records into their own `docs` tool — relocated `next`, a records index, then `show` and `search` — bounded: no `okfs` rename, no allocation change. |
| [02-changelog.md](02-changelog.md) | Records served by `docs` — allocation, search, show — with the old bundle allocator removed, not aliased, and parsing plus ranking shared.                 |
