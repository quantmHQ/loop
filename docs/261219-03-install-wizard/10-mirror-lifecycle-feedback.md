# Feedback on the risk-resolutions changelog: the mirror lifecycle

[09-risk-resolutions-changelog](09-risk-resolutions-changelog.md) records the execution faithfully — every line matches what was built. The feedback is about what the record describes without questioning: the committed mirror. Its own lines — "the mirror copies byte-true", "16 files assemble", "the plugin row reports the vendored pair" — describe a second committed copy of the seed, and none names it as the violation it is.

## The reprimand

The sync design exists to end duplication: one truth per artifact, one writer per edge ([03-sync-dx-design](03-sync-dx-design.md)). The plugin is a release artifact — consumed by Antigravity users at install time, never by this repository's working tree — and therefore carries `dist/`'s lifecycle: built on the fly at release, never committed. The flown build instead committed the mirror into the repository ([07-antigravity-plugin-changelog](07-antigravity-plugin-changelog.md)) and built byte-stable re-assembly to keep it in step — machinery whose only reason to exist is the duplication itself. Every seed edit re-syncs a mirror; every release rewrites stamped manifest entries. The sync back-and-forth was built to solve exactly this, and the implementation repeats it.

Where it entered: [04-antigravity-plugin-design](04-antigravity-plugin-design.md) pinned `apps/loop/plugin/` as the assembly target without pinning its lifecycle. The record and the execution own it together; this record supersedes the location decision.

## The correction

Decision: the mirror dies; the assembly becomes a build act.

- The assembly output moves to the release build — `dist/plugin/`, gitignored, the same lifecycle as `dist/`. The mirror files leave the repository.
- The dx machinery survives: `compose` and `assemble` stay in [sync.ts](../../apps/loop/src/dx/sync.ts), one writer, destination changed; the version stamps at assembly time from the package version, with zero commit noise.
- The manifest scopes to committed surfaces: the skills down-edge and the workflows up-edge keep their stamps; the plugin entries leave — a build artifact's provenance is the release pipeline that produces it deterministically from the stamped seed.
- The release wires the act: [release.yml](../../.github/workflows/release.yml) assembles, runs `agy plugin validate --strict` against the artifact, and publishes it as a GitHub release asset — the stage-one distribution [04](04-antigravity-plugin-design.md) already names; the marketplace intake rides its own gate.

## What stands untouched

The seed as the single truth; the manifest for committed surfaces; `sync-status` reporting the assembly edge against the build location — `assembled` and `fresh` stay meaningful for local validation before a release; the installer pointer; the risk-3 resolution and its recorded costs — the protocol era, the docs/okfs spawn resolution, and the per-connection snapshot ([09](09-risk-resolutions-changelog.md)) stand as written there.
