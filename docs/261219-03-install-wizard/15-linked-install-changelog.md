# The Linked Install Changelog

What shipped against the plugin's linked install ([14-plugin-linked-install.md](14-plugin-linked-install.md)): the global registration retires, the workspace link enables the project-local agy install, and the record's linked-runtime rule ([12](12-skills-link-decision.md)) now covers every install surface.

## What changed

- The global registration retired first: `agy mcp remove quantm`, and `~/.gemini/config/mcp_config.json` holds only unrelated servers. Two quantm servers would race — the global one un-namespaced against the plugin's — and removal before link is the ordering that closes it.
- The build re-rendered before the link landed: `sync-status` read the plugin `stale` on `plugin.json` — the release bump re-stamps the version — and fresh after. The linked install renders at the package version.
- The workspace link is committed: `.agents/plugins/quantm` → `../../apps/loop/dist/plugin`, and AGENTS.md carries the plugin line in the links family.
- `agy plugin validate --strict .agents/plugins/quantm` passes through the link: skills 3 · agents 1 · rules 1 · mcpServers 1.

## What it cost

- A release bump leaves the linked install stale until the next build — the build norm reaching the plugin link, the same class the skills links pay ([13](13-linked-skills-changelog.md)).
- No product code changed: the change is config, a link, and the record — the verification is the validation and `sync-status`, reading fresh and resolved.

## Decisions

- The only remaining `quantm` string in `~/.gemini/config` is Antigravity's own workspace record pointing at the repository folder — not installer-written, not a trace of the install, left untouched.

## Risks

- The client gates stand where [14](14-plugin-linked-install.md) puts them: the namespaced server spawn, the skills, and the `flywheel` subagent through the link are facts the live sessions (agy, then gemini and grok) reveal; the copy install (`agy plugin install apps/loop/dist/plugin`) is the recorded fallback if a client rejects the link.

References: [14-plugin-linked-install.md](14-plugin-linked-install.md) · [13-linked-skills-changelog.md](13-linked-skills-changelog.md) · [12-skills-link-decision.md](12-skills-link-decision.md) · [AGENTS.md](../../AGENTS.md)
