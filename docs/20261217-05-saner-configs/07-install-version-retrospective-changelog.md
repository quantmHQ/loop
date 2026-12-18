# Changelog: the install version machinery, cut

## Summary

The retrospective's disposition lands: `apps/loop/src/install/tree.ts` is deleted and the `plan.ts` three-way resolver is reverted to plain copying. The installer no longer reads the `[install]` marker to pull installer content forward or to keep overrides — the workflows copy goes back to copying the bundle as-is, and any file that differs from it is a conflict that only `--force` overwrites. The update judgment returns to the agent-side flow the design named; the two shell lines stay agent-executable shell. The `[install]` stamp, the config relocation, and `stamped`/`marked` in `sources.ts` hold.

## Changed

- `apps/loop/src/install/tree.ts` — deleted. In-process materialization of what `npm pack` + `tar` produce; no consumer outside the change that landed it.
- `apps/loop/src/install/plan.ts` — the workflows copy drops the injected resolver and the per-file pull/keep/install classification; it plans one action with the bundle's files and marks same only when every file matches. `Intent` drops `force`; `plan` drops the `resolve` parameter.
- `apps/loop/src/install/run.ts` — the force plumbing into the plan reverts; the results line stops reporting kept/update counts. `--force` still applies at write time, as before the resolver.
- `apps/loop/src/dx/opencode.ts` — the dev sync intent drops `force: false`.
- `apps/loop/src/install/plan.spec.ts` — the three resolver specs and the `force` churn are gone; the workflows spec pins the restored conflict reading.

## Cost

Cross-version updates no longer pull installer content forward: an edited or stale workflow file is a conflict until `--force`, or until the setup skill reads the marker itself and runs the two shell lines. The `kept`/`update` reporting goes with the machinery.

## Decisions

- Specs cut by the behavior they pin, not by file: only the specs pinning the resolver die; the marker and config-relocation specs from the kept commits stay.
- `stamped`/`marked` keep their in-file consumers (`marked` backs the config write side), so `sources.ts` is untouched.
- The README needed no edit: it already documents the restored behavior — `--force` overwrites a conflicting file.

## Verification

- `pnpm nx test @quantm.io/loop`: 18 suites, 181/181 pass.
- `tsc --noEmit` clean; `pnpm nx lint @quantm.io/loop` and `oxfmt --check` clean.
