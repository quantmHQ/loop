# Changelog

## Calver format: yyyymmdd → yymmdd

`apps/loop/src/tools/docs/next.ts`:

- `day()` now emits a two-digit year: `String(d.getFullYear()).slice(-2)` + month + day.
- `CALENDAR` narrows from `^(\d{8})-(\d+)-` to `^(\d{6})-(\d+)-`; calendar names are six date digits.
- `idx.ts` claim-shape comment example updated; the regex itself was already width-agnostic.

`apps/loop/src/tools/docs/next.spec.ts`: calendar fixtures and expectation move to six-digit dates (`261210-01-alpha`, `261210-02-beta`, `251231-09-old`, expect `261210-03-auth-redesign`). 181 tests pass.

## Migration

- All 23 record folders under `docs/` renamed with `git mv`, stripping the `20` century prefix.
- One sweep rewrote every `20<YYMMDD>-<NN>` token to `<YYMMDD>-<NN>` across `docs/**/*.md`, `.okfs/**/*.md`, `apps/loop/README.md`, and the docs tool specs; `.okfs/domains/configuration.md` states the allocation shape as `<yymmdd>-<seq>`.
- The live workflow tree carries the new shape: `lean/commit/charter.md` teaches `YYMMDD-NN`, and the okf lint fixture names a six-digit record.
- Left alone: `apps/loop/CHANGELOG.md` and git history (release trailers mirror immutable commits); the historical `<yyyymmdd>` prose inside `261210-02-custom-config` (dated design narrative, superseded by this record); the seed copies under `apps/loop/src/prompts/workflows/`, which fold in at the next sanctioned loopback.
- Verified: `rg '20\d{6}-\d{2}'` repo-wide reports only the excluded surfaces; a live `docs next` call allocated this record as `261219-01-calver-yymmdd`.
