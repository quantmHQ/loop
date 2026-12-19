# ADR-261216-01: Okfs Show Section Miss

okfs `show` resolves the page and rejects the section: exact-heading lookup met a heading lifted from the records vocabulary, and the miss payload offers no valid sections.
Stages: diagnosis — `01-diagnosis.md`; proposals — none; changelogs — `02-diagnosis-changelog.md`.

| Document                                               | Summary                                                                                                                                                                                          |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [01-diagnosis.md](01-diagnosis.md)                     | The okfs page resolves and the section is on no page — exact-heading lookup is by design, so the fix is caller protocol (outline first) with optional hint hardening at `show.ts:67`.            |
| [02-diagnosis-changelog.md](02-diagnosis-changelog.md) | Section misses on okfs and docs `show` name the page's valid sections in the `not_found` payload; the outline-first caller protocol and H2-only indexing stand.                                  |
