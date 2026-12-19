# ADR-261210-02: Custom Config

Repository-independent configuration for the workflow engine.
Stages: pitch → plan

| Document                           | Summary                                                                                                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-brief.md](01-brief.md)         | Make the engine fit any repository by configuration — one file resolves the records root, the bundle root, and the claim naming.                           |
| [02-plan.md](02-plan.md)           | Five commits from a config module to repo-fitted configuration, each leaving the build green.                                                              |
| [03-changelog.md](03-changelog.md) | Configuration lands with repo-fitted defaults — records in `docs/`, bundle in `.okfs/`, calendar naming — and this repo commits no config file.            |
