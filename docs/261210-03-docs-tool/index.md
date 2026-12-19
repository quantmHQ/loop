# ADR-261210-03: Docs Tool

Records get their own `docs` MCP tool — next, search, show over the records root — while `okfs` keeps only the OKF bundle.
Stages: next relocation → records index → show → search

| Document                           | Summary                                                                                                                                                                           |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-brief.md](01-brief.md)         | Move record serving into a dedicated `docs` tool — `next` relocated, then a records index, `show`, and `search` — with `okfs` keeping only the OKF bundle.                        |
| [02-changelog.md](02-changelog.md) | The `docs` tool serves records — allocation, search, `show` — the old bundle allocator is removed rather than aliased, and parsing and ranking are shared with `okfs`.            |
