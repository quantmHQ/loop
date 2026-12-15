# ADR-20261212-01: Opencode Sync

Gives OpenCode rendered, repo-templated skills and flywheel agent via an Nx sync target — `opencode.json` untouched.
Stages: brief → plan → changelog (executed 03)

| Document                           | Summary                                                                                                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [01-brief.md](01-brief.md)         | Brief: decides rendering repository templates into OpenCode skills and the flywheel agent, `opencode.json` untouched — an Nx dev target over a parts filter. |
| [02-plan.md](02-plan.md)           | Plan: delivers the sync script and target wiring — symlink-safe overwrite of skills and agent; no test file, manual verification.                            |
| [03-changelog.md](03-changelog.md) | Changelog: executed and verified in-repo — skills and agent rendered, no unrendered templates; git is the only undo.                                         |
