# ADR-261211-01: Install Experience

`--install` in `@quantm.io/loop` places the MCP server entry, skill, and agent for every detected harness — OpenCode, Claude Code, Cursor — previewing each write and backing up first.
Stages: harness capabilities → install experience (executed 04) → plan

| Document                                                 | Summary                                                                                                                                                                                                |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [01-harness-capabilities.md](01-harness-capabilities.md) | Where OpenCode, Claude Code, and Cursor take the server entry, skill, and agent, and what each can scope; `~/.agents/skills` is shared by OpenCode and Cursor, not Claude Code.                        |
| [02-install-ux.md](02-install-ux.md)                     | The `--install` contract — the three artifacts write as one unit after prompts for harness, scope, and OKF sources; non-TTY runs never prompt, and nothing writes without a named harness.             |
| [03-implementation-plan.md](03-implementation-plan.md)   | Seven phases from argument parsing to documentation and release, each leaving the package green; JSONC edits keep comments, TOML updates keep claim padding.                                           |
| [04-changelog.md](04-changelog.md)                       | The installer as built — `qtm` skill and `flywheel` agent from per-harness templates, the Claude server entry inlined, and harnesses that fail detection refused.                                      |
