# The Antigravity Plugin Changelog

What shipped against the plugin design ([04](04-antigravity-plugin-design.md)), on the grounds [06](06-plugin-decision-grounds.md) holds: the release-channel mirror assembles from the seed through the sync dx ([03](03-sync-dx-design.md)), and the installer points at Antigravity without writing to it.

## What changed

- The sync dx gained the assemble act: [sync.ts](../../apps/loop/src/dx/sync.ts) composes the whole mirror from the seed, writes `apps/loop/plugin/`, and stamps source→destination marks into the committed manifest ([sync-manifest.json](../../apps/loop/sync-manifest.json)). The `assemble` nx target joins `opencode` and `loopback` on the same contract ([project.json](../../apps/loop/project.json)).
- The installer detects Antigravity on a channel separate from `HARNESS` — [detect.ts](../../apps/loop/src/install/detect.ts) matches the `agy` binary or `~/.gemini/config` — and [run.ts](../../apps/loop/src/install/run.ts) renders one dim pointer line (`Antigravity detected — quantm ships as a plugin: agy plugin install`) at the no-harness exit and beside the Detected line.
- The status report's plugin row answers assembly state: absent keeps the release line; present reads `fresh` or names `stale`/`missing` against a fresh compose.

Every mirror file derives from one source:

| Mirror file                                | Source                                                                                        | Derivation                                                             |
| ------------------------------------------ | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `skills/**`                                | the rendered bundle skills                                                                    | rendered whole, the skills-sync direction                              |
| `agents/flywheel.md`                       | [antigravity.njk](../../apps/loop/src/prompts/agents/flywheel/antigravity.njk) (new template) | rendered; `mainAgent: false` marks the subagent vehicle                |
| `rules/AGENTS.md`                          | [setup.md](../../apps/loop/src/prompts/skills/qtm/references/setup.md)                        | the guide block between its markers; missing markers fail the assembly |
| `plugin.json`                              | [plugin.json](../../apps/loop/src/prompts/plugin/plugin.json)                                 | parsed, `version` stamped from the package version at every assembly   |
| `mcp.json`, `README.md`, `assets/icon.svg` | [src/prompts/plugin/](../../apps/loop/src/prompts/plugin/) (new seed surface)                 | copied as-is                                                           |

## Verified

- jest 192/192 across 20 suites; build green; re-assembly is byte-stable and the status row reads `fresh`.
- `agy plugin validate --strict` passes on the assembled tree: skills 3 · agents 1 · rules 1 · mcpServers 1 · hooks 0.

## What it cost

- Antigravity gates the portable spec behind feature flags (`enable-agent-plugins-spec`, `enable-agent-plugins-spec-1-1`); with them off, `mcp.json` is unused and the plugin loads no MCP servers. The flags are the live-session territory the design's risk table assigns.
- The portable schema has no `logo` or `suggestedPrompts` field, so the marketplace-only manifest fields wait for the marketplace stage the design gates behind the risks; a missing `logo` field is a note (generic icon), never a validation failure.
- Subagent tool visibility for the bundled server, tool namespacing, and spawn-cwd behavior stay open for the live session — risks 2–4, unresolved by design.

## Decisions

- The plugin's authored files live in one seed surface, `apps/loop/src/prompts/plugin/`, so every mirror file carries a manifest-stampable source; `plugin.json` ships a `0.0.0` placeholder that assembly always replaces.
- `rules/AGENTS.md` is derived, not authored: the setup skill's reference stays the block's single home ([12](../../docs/261217-05-saner-configs/12-setup-skill-design.md) — no separate artifact carries the block); the markers stay out of the rule file, as they are the repository-guide resolver's mechanism, not rule content.
- The icon ships at `assets/icon.svg`, the path the [specification](https://agent-plugins.org/specification) reserves for plugin icons, where the design sketch wrote `assets/logo.svg`; a `logo` manifest field is not portable.
- The flywheel template registry widens with `antigravity` ([prompts.ts](../../apps/loop/src/core/prompts.ts)); the installer's `Harness` plumbing stays untouched, honoring the design's supersession of the Harness proposal.
- `apps/loop/plugin/` is committed: GitHub and local distribution ([04](04-antigravity-plugin-design.md), [Build plugins](https://antigravity.google/docs/build-plugins/)) need the files in the repository, and the manifest rides with it.

## Boundaries held

No hooks, no workflows, no `quantm.toml` in the mirror; the installer never writes `~/.gemini` — the pointer line is the whole installer presence.

References: [04-antigravity-plugin-design.md](04-antigravity-plugin-design.md) · [06-plugin-decision-grounds.md](06-plugin-decision-grounds.md) · [03-sync-dx-design.md](03-sync-dx-design.md) · [05-sync-dx-changelog.md](05-sync-dx-changelog.md) · [Agent Plugins specification](https://agent-plugins.org/specification) · [Build plugins](https://antigravity.google/docs/build-plugins/)
