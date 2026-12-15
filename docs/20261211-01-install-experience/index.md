# ADR-20261211-01: Install Experience

`--install` in `@quantm.io/loop` places the MCP server entry, skill, and agent for every detected harness — OpenCode, Claude Code, Cursor — previewing each write and backing up first.
Stages: harness capabilities → install experience (executed 04) → plan

| Document                                                 | Summary                                                                                                                                                                                       |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-harness-capabilities.md](01-harness-capabilities.md) | Harness capabilities — where each harness takes the MCP server entry, skill, and agent, and what it can scope; `~/.agents/skills` shared by OpenCode and Cursor, not Claude Code.             |
| [02-install-ux.md](02-install-ux.md)                     | Install experience — the `--install` contract: three artifacts as one unit, prompts for harness, scope, and OKF sources, and non-TTY never prompts — nothing written without a named harness. |
| [03-implementation-plan.md](03-implementation-plan.md)   | Plan — seven phases from argument parsing to documentation and release, each leaving the package green; JSONC edits keep comments, TOML updates keep claim padding.                           |
| [04-changelog.md](04-changelog.md)                       | Changelog — the installer as built: `qtm` skill and `flywheel` agent from per-harness templates, the Claude server inlined, named harnesses must be detected.                                 |
