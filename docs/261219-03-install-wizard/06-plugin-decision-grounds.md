# Decision grounds: the Antigravity plugin

[04-antigravity-plugin-design](04-antigravity-plugin-design.md) decides the plugin; this record holds the grounds that decision stands on and the direction it opens. Nothing here reopens 04's settled boundaries.

## Standing

- The plugin space was free. [03-sync-dx-design](03-sync-dx-design.md) reserved the `apps/loop/plugin/` surface as a dx edge but designed no plugin; [261217-06/01](../261217-06-antigravity-mcp/01-antigravity-mcp-design.md)'s alternative line — packaging under `~/.gemini/config/plugins/` — is a one-line hypothesis, superseded by 04's decisions. No constraint carries over from either.
- Priority across clients: Antigravity first, Cursor second, Gemini CLI least. Gemini CLI is absent from the compatible-clients roster; Antigravity is Google's conformant entry and carries hooks.

## Why the portable spec

04 decides the Agent Plugins 1.1.0 format. The grounds:

| Driver           | Ground                                                                                                                                                                                                                                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Distribution     | One artifact every conformant client loads. Installed per client, not per project — one install covers every repository the client opens. The schemas (`plugin.json`, `mcp.json`, `hooks.json`) are the interface; repositories conform to it instead of quantm writing per-client config.                           |
| Hooks capability | The portable hook contract retires adapter fatigue: stability features build once for every hooks-capable client instead of once per client. The capability 04's v1 boundary defers.                                                                                                                                 |
| Cursor           | Configured manually today; the plugin is the route to a standard interface there, without a per-repo writer.                                                                                                                                                                                                         |
| Governance       | Agent Plugins is a series of LF Projects, LLC ([Agent Plugins](https://agent-plugins.org/)); its Technical Steering Committee seats maintainers from Amazon, Cursor, Microsoft, OpenAI, and Vercel ([Open development](https://agent-plugins.org/)) — the clients that matter defend the format at governance level. |

## The client roster

The [compatible clients](https://agent-plugins.org/compatible-clients) page lists fourteen clients as of this record. MCP support is universal across the roster; skills support is near-universal; hooks ship on five — Cursor, GitHub Copilot, ChatGPT & Codex, Kiro, and Antigravity. Perplexity Computer is HTTP-only (no stdio). Gemini CLI is absent.

Consequences, each stated once:

- 04's stdio `mcp.json` covers thirteen of the fourteen; Perplexity waits on a streamable-http endpoint.
- The hooks feature surface, when built, targets five clients — including both priorities.

## Support posture

The format grants installability; it grants no support. The declared tiers:

| Tier         | Meaning                                                                                       | Clients                                                                                            |
| ------------ | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Supported    | Dogfooded plus smoke-tested; defects are ours to fix                                          | opencode; Antigravity and Cursor as the plugin's first targets                                     |
| Installable  | Loads the package floor (`plugin.json`, `mcp.json` stdio); unverified — unblocked, unpromised | The remaining roster                                                                               |
| Not portable | Capability outside the package floor                                                          | Agent-kind loops on clients without a subagent vehicle; Perplexity until a remote transport exists |

04 ships `agents/flywheel.md`, so Antigravity carries agent-kind loops; other clients vary with their subagent runtimes. The tier list is the whole support contract — "listed on agent-plugins.org" is not a claim we make about any client.

## The hooks direction

04 ships no hooks and stands on that boundary: the SessionStart injector is speculative machinery for a plugin invoked on demand. The driver the format was chosen on — hooks for stability — names what the portable hook contract makes buildable after that boundary, recorded here so it is neither lost nor reopened as v1 scope:

- `PreToolUse` carries a `file.modify` profile: the handler sees the pending operations — kind (`edit`/`write`/`delete`) and path — before the client applies them, and its decision gates the call ([Specification, Tool profiles](https://agent-plugins.org/specification)).
- That is a runtime enforcement point for the contract [03-sync-dx-design](03-sync-dx-design.md) made checkable: deny edits to generated surfaces (`.agents/skills/`, `src/prompts/workflows/`) that carry no manifest entry, and surface `sync-status` pending promotion through a `Stop` handler before a session ends. 03's open question named the enforcement point as commit hook versus CI; this names a third one, inside the agent loop.
- Built once against `hooks.json`, it lands in every hooks-capable client — five of the roster, including both priorities — when sanctioned.
