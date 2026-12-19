# ADR-261212-02: Template Entries

The loop's template lookup becomes template entries — `Entry` with an ordered `at`, single-form `Leap` calls (named for workflows, `{ at }` for free-form templates), and `not_found` suggestions agents can pass straight back to `leap`.
Stages: proposal → changelog (executed 02)

| Document                           | Summary                                                                                                                                                                                                 |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-proposal.md](01-proposal.md)   | Template lookup becomes entries — an `Entry` with an ordered `at`, `scan`/`name`/`seek` replacing `list`/`invert`/`compose`, and one form per call: workflows by name, free-form by `{ at }`.           |
| [02-changelog.md](02-changelog.md) | The `{ path }` to `{ at }` wire break ships across `leap` input and `loops` output, `not_found` echoes the call with `did you mean` suggestions, and no old `addresses` names remain.                   |
