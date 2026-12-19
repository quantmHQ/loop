# ADR-261217-06: Antigravity MCP Integration

Antigravity (Gemini) reads MCP server definitions from `~/.gemini/config/mcp_config.json` and plugin-scoped `mcp_config.json` files. The `@quantm.io/loop` server already speaks stdio MCP via `serveStdio`, so exposing `quantm` to Antigravity requires registering the stdio entry under `mcpServers.quantm` without a `type` field, and optionally adding an `antigravity` harness to `apps/loop/src/install/`.

Stages: design — `01-antigravity-mcp-design.md`; discovery, changelogs — none.

| Document                                                     | Summary                                                                                                                                                                                                                         |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-antigravity-mcp-design.md](01-antigravity-mcp-design.md) | Antigravity (Gemini) reads `~/.gemini/config/mcp_config.json`, so `quantm` registers there as a stdio server, or a new `antigravity` harness lands in `apps/loop/src/install/` with project skills in `.agents/skills`.         |
