# The Mirror Lifecycle Changelog

What shipped against the mirror-lifecycle correction ([10](10-mirror-lifecycle-feedback.md)): the committed mirror is gone, the assembly is a build-graph act, and the manifest scopes back to committed surfaces.

## What changed

- The mirror left the repository: `apps/loop/plugin/` is deleted, and the assembly writes `apps/loop/dist/plugin/` — gitignored, the same lifecycle as `dist/`.
- The assembly is a build-graph act, shaped like rexun's `apps/api` worker building (`apps/api/project.json` in the sibling repo): the swc compile is the `compile` target carrying the clean, and `build` is the composite — `dependsOn: ["compile"]`, running the assemble act — so one `pnpm nx build` yields the complete `dist`, ordered after the clean. `prune-lockfile` and `copy-workspace-modules` follow `build` with `buildTarget: "compile"` ([project.json](../../apps/loop/project.json)). The standalone `assemble` nx target is gone; the `assemble` verb stays in [sync.ts](../../apps/loop/src/dx/sync.ts) as the command the build runs.
- The manifest scopes to committed surfaces: the `apps/loop/plugin/*` entries left the committed manifest, and `assemble` stamps nothing — a build artifact's provenance is the release pipeline that produces it deterministically from the stamped seed ([10](10-mirror-lifecycle-feedback.md)). With no manifest edge, `Seed` lost its per-file `source` field.
- `sync-status` reports the assembly edge at the build location; `fresh`, `stale`, and `missing` stay meaningful for local validation before a release.

## What it cost

- The version stamp reads the package version at build time, and `nx release`'s `preVersionCommand` builds before the bump — the plugin copy riding the published npm package carries the prior patch version. The npm package shipping `dist/plugin` at all is the shipped `files` contract; narrowing it to the release asset is its own decision.
- The release workflow ships untouched: `preVersionCommand` builds through the same composite, and any release-side validation or asset publication is not this change's surface.

## Decisions

- One writer, destination changed: `compose` and `assemble` stay in [sync.ts](../../apps/loop/src/dx/sync.ts) exactly as the correction requires; the version still stamps at assembly time from the package version, now with zero commit noise.
- The build graph owns the lifecycle; the release workflow owns nothing of the assembly. The correction's release-side sentence is superseded by direction — the release is not this problem's owner.

## Verified

- jest 194/194 across 20 suites; `pnpm nx build` yields the complete `dist` with the plugin at the package version, the vendored PNG byte-true; `sync-status` reads fresh at the build location.

References: [10-mirror-lifecycle-feedback.md](10-mirror-lifecycle-feedback.md) · [09-risk-resolutions-changelog.md](09-risk-resolutions-changelog.md) · [03-sync-dx-design.md](03-sync-dx-design.md) · [04-antigravity-plugin-design.md](04-antigravity-plugin-design.md)
