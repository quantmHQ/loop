# Changelog: saner configs and the install marker, landed

## Summary

Design 02 (config relocation) and design 04's marker write side were already implemented and committed: reads at `<root>/quantm.toml` and `~/.config/quantm/config.toml` (`apps/loop/src/config.ts`), installer write targets per scope and the `[install] version` stamp (`apps/loop/src/install/sources.ts`), specs at the new paths. This commit lands what was missing: design 04's read side — the three-way update that reads the marker as the baseline and retires the all-or-nothing workflows conflict. The README path fix from grounding rides in the same change.

## Changed

- `apps/loop/README.md` — the Configuration section now names `quantm.toml` at the project root and `~/.config/quantm/config.toml`, replacing the retired `.agents/quantm/` paths.
- `apps/loop/src/prompts/workflows/lean/bugfix/steps/format.njk` and its installed twin — the audited spec demands frontmatter on the charter and the format; the format carried none. Fixed on both surfaces.
- `apps/loop/src/install/sources.ts` — `stamped` reads the `[install]` version from a config file; `marked` builds on it.
- `apps/loop/src/install/tree.ts` — materializes the marked version's workflow tree from the immutable npm version (npm pack + tar; same-version runs reuse the running bundle).
- `apps/loop/src/install/plan.ts` — the workflows copy reads three ways per file: absent installs, the marked version's content pulls forward, anything else is a user override kept and reported. `--force` overwrites overrides as before. `Intent` carries `force`.
- `apps/loop/src/install/run.ts` — passes `force`; the results line reports kept overrides.
- `apps/loop/src/dx/opencode.ts` — dev sync intent carries `force: false`.

## Cost

Cross-version updates fetch the marked npm version once per run (npm cache makes later reads offline). The stale-file trade-off the design accepted stands: uninstall is no longer one `rm -rf .agents/quantm`.

## Decisions

- Skills stay all-or-nothing: design 04 defers their update treatment explicitly.
- Unmarked legacy installs and unresolvable marked trees keep and report — the data-loss-safe reading of "the middle side is unknown"; `--force` remains the escape hatch.
- npm pack is the only dereference of "the marked version stands in for the whole tree the installer wrote"; per-file hashes and shadow trees were rejected in the record.
- The design's `.okfs` domain rows (configuration, install-experience) stay post-signoff work through the okf workflow.

## Verification

- `pnpm nx test @quantm.io/loop`: 184/184 pass — new specs cover pull/keep/install three-way, same-version keep, forced overwrite, and `stamped`; the bugfix-format frontmatter spec passes with the fix above.
- `tsc --noEmit` clean.
