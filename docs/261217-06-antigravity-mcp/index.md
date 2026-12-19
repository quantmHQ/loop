# ADR-261217-06: Antigravity MCP Integration

Antigravity (Gemini) reads MCP server definitions from `~/.gemini/config/mcp_config.json` and plugin-scoped `mcp_config.json` files. The `@quantm.io/loop` server already speaks stdio MCP via `serveStdio`, so exposing `quantm` to Antigravity requires registering the stdio entry under `mcpServers.quantm` without a `type` field, and optionally adding an `antigravity` harness to `apps/loop/src/install/`.

Stages: design — `01-antigravity-mcp-design.md`; discovery, changelogs — none.

| Document                                                     | Summary                                                                                                                                                                                                                |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-antigravity-mcp-design.md](01-antigravity-mcp-design.md) | Design: register `quantm` in `~/.gemini/config/mcp_config.json` (stdio `command` + `args`), or add an `antigravity` harness to `apps/loop/src/install/` with project skills in `.agents/skills` and global MCP config. |
