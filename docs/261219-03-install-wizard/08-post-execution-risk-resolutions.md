# Post-execution risk resolutions: the Antigravity plugin

[04-antigravity-plugin-design](04-antigravity-plugin-design.md) stated the risk table before implementation; [07-antigravity-plugin-changelog](07-antigravity-plugin-changelog.md) records the execution. This record states where each risk stands after execution, the two settlements execution surfaced, and the discipline finding the cwd framing produced.

## The finding: risk 3 was misframed, and the framing is the lesson

Risk 3 — which cwd Antigravity spawns the bundled server with — arrived dressed as an open question awaiting a live session. That framing invented process bureaucracy. The MCP server already works: project-scoped configs in claude, opencode, and cursor spawn the server with the workspace at cwd ([261217-06/01](../261217-06-antigravity-mcp/01-antigravity-mcp-design.md)). The plugin changed exactly one condition — the server now spawns globally — and a changed spawn condition is an implementation requirement, not an epistemic gap. The server's own code owns it.

The rule that holds from here: a risk is either handleable in the product's code — then it is handled, never awaited — or it is a fact only an external system's execution can reveal — then, and only then, it is an open question. Risk 3 was the first kind framed as the second.

## Risk table, post-execution

| # | Risk (04) | State |
| --- | --- | --- |
| 1 | The sync dx is not landed | Resolved by execution. [03-sync-dx-design](03-sync-dx-design.md) shipped in `@quantm.io/loop` 0.0.44; assembly stamps every plugin file into the sync manifest; re-assembly is byte-stable and `sync-status` reads fresh ([07](07-antigravity-plugin-changelog.md)). |
| 2 | Bundled tool namespacing | Documented fact, not hypothesis: Antigravity names bundled tools `<plugin-name>_<server-name>` ([Build plugins](https://antigravity.google/docs/build-plugins/)). The concrete surface a live session exposes is fact only execution can reveal; the `qtm` suffix-matching fallback is the named fix, and pre-coding it before the observed surface would be speculative code. This is the rule applied correctly — the contrast case to risk 3. |
| 3 | Server spawn cwd | Rejected as an open question — see the finding. Resolution, specified on the control plane: the server resolves the workspace from the protocol first — the MCP roots capability, taken as the highest-precedence source in [roots()](../../apps/loop/src/tools/loop/entries.ts) — keeps the cwd walk second, and fails loud naming the fix when no project is found ([main.ts](../../apps/loop/src/main.ts)). Never silent wrong-context through the home and bundle roots. Flown before the plugin is announced anywhere. |
| 4 | Two skill channels | Resolved by decision: `.agents/skills/` is the standard workspace directory and Antigravity discovers it from workspace roots ([261217-06/01](../261217-06-antigravity-mcp/01-antigravity-mcp-design.md)); both channels carry the same seed-rendered content ([03-sync-dx-design](03-sync-dx-design.md)). The serve-skills opt-out fallback is retired, not deferred. |
| 5 | Remote Agents | Unchanged, documented: local stdio plugins do not carry into remote sessions ([Plugins](https://antigravity.google/docs/plugins/)). Local-first presence until a hosted server exists. |

## Found in execution, settled by decision

- **Schema version.** The flown manifests declare the 1.1.0 schema while shipping no hooks. The documented gate is a version gate, not feature flags: 1.0.0 loads on App v2.29.0+ and CLI v1.5.9+, 1.1.0 on App v2.39.0+, and a plugin declaring an unsupported schema version is rejected outright — there is no half-loaded state ([Build plugins](https://antigravity.google/docs/build-plugins/)). Declaring 1.1.0 excluded the CLI for a feature the v1 boundary defers. Decision: v1 declares the 1.0.0 schema; the bump to 1.1.0 lands in the release that ships hooks ([06-plugin-decision-grounds](06-plugin-decision-grounds.md) holds the direction). The manifests carry the bump with the next assembly pass.
- **Icon.** The brand mark exists: the web repo's `apps/console/static/favicon.svg` and `apps/www/static/favicon.svg` are byte-identical — white q on navy, 1:1, 264×264. The authored placeholder is replaced by the vendored brand SVG plus a 512×512 PNG candidate; the portable spec guarantees PNG and leaves SVG per-client.

## The live session's role

Confirmation, not oracle. It verifies which source Antigravity actually provides — protocol roots or workspace cwd — against a server engineered to work either way, and exercises the documented namespacing surface. A client that supports neither is a client defect reported upstream with a working server, not a deferred product.
