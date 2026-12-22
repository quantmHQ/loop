# Decision: the plugin's linked install

## Context

[261219-03](index.md) settled the plugin as the only quantm install path for Antigravity: the installer never touches `~/.gemini` ([04-antigravity-plugin-design](04-antigravity-plugin-design.md)), and derived content is build output — committed links, never copies ([12-skills-link-decision](12-skills-link-decision.md)). The compiler/distill refine merged on `main` ([35db666](https://github.com/quantmHQ/loop/commit/35db666)) left one surface out of that rule: the plugin install for dogfooding.

Seen on this machine: `~/.gemini/config/mcp_config.json` still registers a global `quantm` server (`npx -y @quantm.io/loop`) — the install path [04](04-antigravity-plugin-design.md) superseded ([261217-06/01](../261217-06-antigravity-mcp/01-antigravity-mcp-design.md)). The workspace carries no `.agents/plugins/quantm` link.

## Decision

Boundary: the dogfood install of the quantm plugin is a committed symlink into `apps/loop/dist/plugin` — the same linked-runtime rule that governs `.agents/skills/` ([12](12-skills-link-decision.md)).

- The workspace-local placement is `.agents/plugins/quantm` → `../../apps/loop/dist/plugin`; Antigravity discovers workspace plugins at `.agents/plugins/` ([Plugins — manual installation](https://antigravity.google/docs/plugins/)).
- The global registration retires first: `agy mcp remove quantm`. Ordering is load-bearing — two quantm servers race otherwise (un-namespaced global vs namespaced plugin).
- The links family in AGENTS.md gains the plugin line; `sync-status` link-health covers the new link.

## Execution

1. `agy mcp remove quantm`; `agy mcp list` verifies.
2. `pnpm nx build`; commit `.agents/plugins/quantm` → `../../apps/loop/dist/plugin`.
3. `agy plugin validate --strict .agents/plugins/quantm`.
4. Client gates, live sessions: agy (namespaced server spawn, skills + `flywheel` subagent through the link), then gemini and grok — discovery of `.agents/plugins/` and symlink following is fact only execution reveals ([12](12-skills-link-decision.md)'s gate class).
5. Fallback if a client fails the link gate: the copy install (`agy plugin install apps/loop/dist/plugin`) stands; the fact records here.

## Risks

| Risk                                      | Disposition                                                                             |
| ----------------------------------------- | --------------------------------------------------------------------------------------- |
| Two quantm servers race during the window | Execution order: removal before link                                                    |
| A client rejects the symlink              | Copy install fallback; gate fact recorded                                               |
| Dangling link on fresh clone              | The build norm: dependencies in, serve (or build) up ([12](12-skills-link-decision.md)) |

## References

- [04-antigravity-plugin-design.md](04-antigravity-plugin-design.md) — the installer never touches `~/.gemini`
- [10-mirror-lifecycle-feedback.md](10-mirror-lifecycle-feedback.md) — `dist/` lifecycle for the plugin
- [12-skills-link-decision.md](12-skills-link-decision.md) — the linked-runtime rule
- [Plugins — manual installation](https://antigravity.google/docs/plugins/) — workspace level `.agents/plugins/`
- [35db666](https://github.com/quantmHQ/loop/commit/35db666) — the refine this miss rode on
