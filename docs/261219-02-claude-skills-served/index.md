# ADR-261219-02: Claude skills served

For claude, the quantm server serves the bundled skills over MCP (`extensions: [skills]` in `main.ts`), so `--install claude` plans only the server entry and the flywheel agent. The `.claude/skills` copy was redundant and never intentional; a comment at the branch keeps it from coming back.

| Document                                                     | Summary                                                                                                                                                                |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-changelog.md](01-changelog.md)                           | Changelog: `plan.ts` makes `Paths.skill` optional, claude plans `server, agent, config, workflows`, and the guard comment marks the served-over-MCP contract at the site. |
