# ADR-261212-01: Opencode Sync

Gives OpenCode rendered, repo-templated skills and flywheel agent via an Nx sync target — `opencode.json` untouched.
Stages: brief → plan → changelog (executed 03)

| Document                           | Summary                                                                                                                                      |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-brief.md](01-brief.md)         | Render the repo's templates into OpenCode skills and the flywheel agent through an Nx sync target, leaving `opencode.json` untouched.        |
| [02-plan.md](02-plan.md)           | The sync script and target wiring — symlink-safe overwrite of skills and agent, no test file, manual verification.                           |
| [03-changelog.md](03-changelog.md) | Executed and verified in-repo — skills and agent render with no unrendered templates left, and git is the only undo.                         |
