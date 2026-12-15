# ADR-20261212-02: Template Entries

The loop's template lookup becomes template entries — `Entry` with an ordered `at`, single-form `Leap` calls (named for workflows, `{ at }` for free-form templates), and `not_found` suggestions agents can pass straight back to `leap`.
Stages: proposal → changelog (executed 02)

| Document                           | Summary                                                                                                                                                                                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-proposal.md](01-proposal.md)   | Proposal — the loop's template lookup becomes entries: `Entry` with an ordered `at`, `scan`/`name`/`seek` replace `list`/`invert`/`compose`, free-form calls `{ path }`→`{ at }` — one form per call: workflows named, free-form located, dual-form rejected. |
| [02-changelog.md](02-changelog.md) | Changelog — the rename landed: the `{ path }`→`{ at }` wire break shipped across `leap` input and `loops` output, `not_found` echoes call objects with `did you mean`, and no old `addresses` names remain.                                                   |
