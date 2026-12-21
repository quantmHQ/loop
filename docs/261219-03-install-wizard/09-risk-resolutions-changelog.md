# The Risk Resolutions Changelog

What shipped against the post-execution risk resolutions ([08](08-post-execution-risk-resolutions.md)): the risk-3 resolution is flown on the control plane, and the two settlements carry with the assembly pass. The plugin server now resolves the workspace the way [08](08-post-execution-risk-resolutions.md) specifies — the protocol's roots first, the cwd walk second, a loud failure naming the fix when neither finds a project.

## What changed

- The resolver contract ([entries.ts](../../apps/loop/src/tools/loop/entries.ts)): `locate` walks candidates in order — the first candidate (or its ancestor) carrying `.agents/quantm` wins — and `roots({ protocol })` takes the client's declared workspace roots as the highest-precedence project source. Existing callers are unchanged: an empty protocol is today's behavior.
- The server's space ([main.ts](../../apps/loop/src/main.ts)): per connection, the server asks the client for its roots (the typed `roots/list` request over the tool-call context), resolves the workspace, and builds the render templates, the roots, and the cmds facts from it. `leap` and `loops` consume that resolution; the request-scoped fallbacks to a cwd-only walk are gone.
- The fail-loud: when neither the protocol nor the cwd walk finds a project, the server refuses with `no project found — run qtm setup in the workspace to wire .agents/quantm` instead of silently serving home and bundle content as project state.
- The mirror copies byte-true ([sync.ts](../../apps/loop/src/dx/sync.ts)): the seed walk, hashes, and writes carry Buffers, so the vendored PNG rides the seed→mirror copy with its digests stamped. Digests for utf8 content are unchanged — the manifest carries no churn.
- The manifests declare the 1.0.0 schema ([plugin.json](../../apps/loop/src/prompts/plugin/plugin.json), [mcp.json](../../apps/loop/src/prompts/plugin/mcp.json)); 16 files assemble and `sync-status` reads fresh.
- The icon is the brand mark: the vendored favicon.svg (white q on navy, 1:1, 264×264) replaces the authored placeholder, and `assets/icon.png` joins at 512×512 — the [specification](https://agent-plugins.org/specification) guarantees PNG and leaves SVG per-client.

## What it cost

- The 2026-07-28 protocol era rejects push-style `roots/list` requests; the legacy path serves them during the deprecation window ([main.ts](../../apps/loop/src/main.ts) catches the rejection). A modern-era client lands in the cwd walk and the fail-loud gate until roots move to the multi-round-trip `inputRequired` flow the era prescribes.
- `docs` and `okfs` resolve their surfaces from the spawn directory outside this change's named surface — a plugin-spawned server reads the workspace's records only when the client spawns the server with the workspace as cwd.
- The space snapshots the client's roots once per connection; `roots/list` change notifications are not followed. A session restart picks up a changed workspace.

## Decisions

- The space resolves on the first tool call, not at boot: `serveStdio` pins one server instance per connection and constructs it before the wire is live, so boot time is the one moment the client cannot answer. The first call is the first moment it can.
- The resolution memoizes on success and resets on failure — the fail-loud stays retryable, and a session recovers once the workspace is wired without a restart.
- The skills catalog stays boot-time: the extension loads once, and bundle content is the seed-rendered set every channel carries (risk 4's resolution in [08](08-post-execution-risk-resolutions.md)).
- Risk 2 stays uncoded: the `qtm` suffix-matching fallback waits for the observed namespacing surface, the contrast case [08](08-post-execution-risk-resolutions.md) names. The `mainAgent: false` frontmatter and the 1.0.0→1.1.0 manifest bump ride their own gates.

## Verified

- jest 194/194 across 20 suites; build green.
- 16 files assemble byte-stable; `sync-status` reads fresh; the plugin row reports the vendored pair.

References: [08-post-execution-risk-resolutions.md](08-post-execution-risk-resolutions.md) · [04-antigravity-plugin-design.md](04-antigravity-plugin-design.md) · [03-sync-dx-design.md](03-sync-dx-design.md) · [07-antigravity-plugin-changelog.md](07-antigravity-plugin-changelog.md) · [Agent Plugins specification](https://agent-plugins.org/specification) · [Build plugins](https://antigravity.google/docs/build-plugins/)
