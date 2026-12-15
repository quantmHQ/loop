# ADR-20261210-02: Custom Config

Repository-independent configuration for the workflow engine.
Stages: pitch → plan

| Document                           | Summary                                                                                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-brief.md](01-brief.md)         | Pitch — the engine adapts to any repository by configuration: records root, bundle root, and claim naming resolve from one file; the server owns the name.                |
| [02-plan.md](02-plan.md)           | Plan — five commits from config module to repo config, each green: allocation scans entries and retries atomic claims, padding never truncates, templates take variables. |
| [03-changelog.md](03-changelog.md) | Changelog — lands roots and claim naming from config with repo-fitted defaults: records in docs, bundle in .okfs, calendar; this repo commits no config file.             |
