# Design: the Antigravity plugin

## Context

Antigravity users have no quantm install path. The designed route — a fourth harness whose installer writes `~/.gemini/config/mcp_config.json` ([261217-06/01](../261217-06-antigravity-mcp/01-antigravity-mcp-design.md)) — is obsolete: Antigravity's plugin system is the install mechanism, with native skill discovery, custom subagents, and a distribution channel behind it. The plugin form also closes the record's declared Gap: `agent`-kind loops had no subagent vehicle in Antigravity — `agents/flywheel.md` is that vehicle.

The plugin assembles from the seed as a release-channel mirror ([03-sync-dx-design](03-sync-dx-design.md)). Ordering is load-bearing: **the sync dx lands first and sane** — without the hash manifest, nothing proves plugin content matches what shipped.

## Decision

- Decision: the plugin follows the portable Agent Plugins 1.1.0 specification — `plugin.json` and `mcp.json` carry the `agent-plugins.org` `$schema`, with Antigravity-only settings isolated in `extensions.com.google.antigravity` ([specification](https://agent-plugins.org/specification), [Build plugins](https://antigravity.google/docs/build-plugins/)). Not the native `mcp_config.json` format.
- Decision: one stdio server in `mcp.json` — `command: npx, args: [-y, @quantm.io/loop]`, carrying `261217-06/01`'s published-package entry forward. The overlay file stays empty until a live session proves a need.
- Decision: skills ship in the plugin and are discovered natively; the guide block ships as `rules/AGENTS.md`, an always-on rule carrying [the setup skill's block](../261217-05-saner-configs/12-setup-skill-design.md) — in Antigravity projects, `qtm setup` never edits the repository guide.
- Decision: `agents/flywheel.md` ships as a plugin subagent — `agent`-kind loops run.
- Decision: workflows and `quantm.toml` stay out. The installed plugin directory is read-only and replaced on update; project state resolves through `roots()` from the workspace ([entries.ts](../../apps/loop/src/tools/loop/entries.ts)).
- Decision: assembly is a release act. `apps/loop/plugin/` renders from the seed through the sync surface, stamped in the sync manifest, version in lockstep with `@quantm.io/loop` ([03-sync-dx-design](03-sync-dx-design.md)).
- Decision: the wizard points, never writes. Antigravity detection (`agy` binary, `~/.gemini/config` — the sites [261217-06/01](../261217-06-antigravity-mcp/01-antigravity-mcp-design.md) named) runs on a channel separate from `HARNESS`, rendered as one dim line: `Antigravity detected — quantm ships as a plugin: agy plugin install`. The installer never touches `~/.gemini`. This supersedes `261217-06/01`'s Harness proposal.
- Decision: distribution runs in two stages — `agy plugin validate --strict` then GitHub/local install immediately; the [Marketplace intake form](https://antigravity.google/docs/build-plugins/) after the risks below close. Marketplace requires the complete manifest (`name: quantm`, `displayName: Quantm`, description, version, bundled 1:1 logo, `suggestedPrompts`), a `README.md`, and clean validation.

## The plugin

```
apps/loop/plugin/
├── plugin.json               # agent-plugins.org 1.1.0 schema
├── mcp.json                  # one stdio server: npx -y @quantm.io/loop
├── skills/                   # qtm · instruct · krisp — native discovery
├── agents/flywheel.md        # the agent-loop subagent
├── rules/AGENTS.md           # the guide block, always-on
├── README.md                 # marketplace detail view
└── assets/logo.svg           # 1:1, ≥128px — marketplace-required
```

## Risks gating implementation

| #   | Risk                                                                                                                                                                                                                                           | Fallback                                                                            |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 1   | The sync dx is not landed — no manifest, no provenance for plugin content                                                                                                                                                                      | The ordering itself: assembly ships after [03-sync-dx-design](03-sync-dx-design.md) |
| 2   | Bundled MCP tools arrive namespaced `<plugin>_<server>`, breaking the `qtm` skill's "`loops` and `leap` are assumed" contract                                                                                                                  | The skill matches by suffix                                                         |
| 3   | `roots()` resolves project state from `process.cwd()`; Antigravity must spawn the server with the workspace root as cwd — [261217-06/01](../261217-06-antigravity-mcp/01-antigravity-mcp-design.md)'s unvalidated hypothesis, now load-bearing | None portable in the spec; a failed spawn means no project state                    |
| 4   | Two skill channels: the server serves skills over MCP ([main.ts](../../apps/loop/src/main.ts), [261219-02](../261219-02-claude-skills-served/index.md)) while Antigravity discovers `skills/` natively                                         | A serve-skills opt-out flag                                                         |
| 5   | Local stdio plugins do not carry into Remote Agents sessions ([Plugins](https://antigravity.google/docs/plugins/))                                                                                                                             | Local-first presence until a hosted server exists                                   |

Risks 2–4 close in one live Antigravity session: `agy plugin validate --strict`, `agy plugin install`, then a workspace conversation exercising loops, subagent delegation, and skill loading.

## Boundaries

- No hooks. A SessionStart injector would be speculative machinery; quantm is invoked on demand.
- No workflows in the plugin; project state stays in the workspace.
- The installer never writes `~/.gemini` — the pointer line is the whole installer presence.
- The portable spec only; the native format is not shipped alongside it.

## Open questions

- Namespacing and spawn-cwd behavior — resolve in the live session; the skill's suffix-matching edit lands with implementation if risk 2 holds.
- The logo asset is required for the marketplace and unauthored.
