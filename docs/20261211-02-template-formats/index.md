# ADR-20261211-02: Template Formats

Loop pages read from .qtm, .md, or .njk files, resolved root-first, searched by frontmatter description, delivered with frontmatter stripped.
Stages: Pitch → Plan → Changelog (executed 03)

| Document                           | Summary                                                                                                                                                                             |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-pitch.md](01-pitch.md)         | Pitch — makes .qtm, .md, and .njk pages addressable and searchable by frontmatter description, root precedence before extension priority; no YAML, no OKF index change.             |
| [02-plan.md](02-plan.md)           | Plan — phases the work: resolve files by extension priority, render resolved files with frontmatter stripped, rank loop search by description, each phase with acceptance criteria. |
| [03-changelog.md](03-changelog.md) | Changelog — the delivered state: .md and .qtm pages render and rank, and kind metadata selects inline execution only on the exact value.                                            |
