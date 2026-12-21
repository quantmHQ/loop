# The linked skills runtime

The mirror correction ([10](10-mirror-lifecycle-feedback.md), [11](11-mirror-lifecycle-changelog.md)) made template compilation a build act — and the build's render exposed the last committed mirror in the repository: `.agents/skills/` is a committed copy of `render(seed)`, kept in step by the down-sync writer. This record applies the mirror rule to that surface and states the correction as decision.

## The rule, applied to the last instance

Derived content is a build output, not a committed copy ([10](10-mirror-lifecycle-feedback.md)). `.agents/skills/` is the same violation class the plugin mirror was — the seed rendered and committed beside the seed — surviving only because it is the repository's runtime and must resolve. A symlink keeps it resolvable while un-duplicating it; the correction is a link, not a deletion.

## The decision

- The build renders the seed skills to `apps/loop/dist/skills/{name}` — the one render, riding the same build-graph act that assembles the plugin ([11](11-mirror-lifecycle-changelog.md), [sync.ts](../../apps/loop/src/dx/sync.ts)). The plugin package keeps real copies rendered from the same seed — packaged skills must sit inside the plugin root, and the [specification](https://agent-plugins.org/specification) rejects package paths resolving outside it.
- `.agents/skills/{name}` becomes committed relative symlinks; the flywheel agent surface (`.opencode/agents/flywheel.md`) rides the same mechanism.
- The down-sync writer dies. The dx surface loses the skills act and its manifest stamps; the dx minimum is workflows flowing up (eval-gated, unchanged), links as plumbing, and `sync-status` as the witness. This supersedes [03-sync-dx-design](03-sync-dx-design.md)'s down-sync decision for skills — rendered, always overwrite — in favor of the render-once contract.
- `sync-status` gains link health and render freshness: it verifies the links resolve and compares `dist/skills` against a fresh render byte-stably, so `fresh` and `stale` keep their meaning at the build location.
- Hand-editing the runtime becomes structurally impossible: the links target gitignored build output that dies on rebuild — loud by construction, no convention required.

## The norm

`nx serve` keeps the render continuous during development: seed edits re-render while working, and staleness windows shrink to seconds. Dangling links exist only before the dev loop starts — the `node_modules` class. CONTRIBUTING and AGENTS carry the norm: dependencies in, serve (or build) up, links resolve. CI and pre-release checks run the build and `sync-status`.

## The gate

Whether Antigravity's workspace discovery follows `.agents/skills/` symlinks is fact only its execution can reveal — the [risk-2 class](08-post-execution-risk-resolutions.md), routed to the live session. opencode reads links as files. The gate touches the dogfood surface only: the plugin's packaged skills are real copies inside the package root and are unaffected either way.

## What stands untouched

Workflows flow up as the authored surface, eval-gated ([03](03-sync-dx-design.md)); the seed stays the single truth; the manifest scopes to committed surfaces ([11](11-mirror-lifecycle-changelog.md)); user-facing channels keep copies by their nature — user repositories carry no build of ours.
