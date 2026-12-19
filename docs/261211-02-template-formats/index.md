# ADR-261211-02: Template Formats

Loop pages read from .qtm, .md, or .njk files, resolved root-first, searched by frontmatter description, delivered with frontmatter stripped.
Stages: Pitch → Plan → Changelog (executed 03)

| Document                           | Summary                                                                                                                                                        |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-pitch.md](01-pitch.md)         | Make `.qtm`, `.md`, and `.njk` loop pages addressable and searchable by frontmatter description, with repo-root precedence ahead of extension priority.        |
| [02-plan.md](02-plan.md)           | Resolve pages by extension priority, render them with frontmatter stripped, rank search by description — one phase each, with acceptance criteria.             |
| [03-changelog.md](03-changelog.md) | `.md` and `.qtm` pages render and rank, and the `kind` field selects inline execution only on its exact value.                                                 |
