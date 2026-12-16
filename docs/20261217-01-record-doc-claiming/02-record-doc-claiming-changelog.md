# Changelog: document claims bind to their governing record

## What changed

The lean workflows land documents on the record they belong to. `lean.code.changelog` declares the changelog always against the record the work flew against and claims inside it — `docs { next }` with that record; before, the claim named no record and minted its own record home. `lean.bugfix` resolves its record preceding-document-first — the commission's named document is the record, verbatim, no search, with ranked search second and a new record last; before, search decided, and a wrong-subject hit could win. Documents land in the general `{nn}-{name}-{kind}.md` style — the diagnosis as `{nn}-{name}-diagnosis.md`, the changelog as `{nn}-{name}-changelog.md`, `{name}` inherited verbatim from the preceding document.

## Cost

Records claimed before this fix keep their old-style names (`01-diagnosis.md`, `02-changelog.md`); no migration. The okf role patterns (`*changelog*`) still match — the kind suffix survives in the new names.

## Decisions

- The plan survived grounding unchanged after one pass: the tool already carried both mechanics — the `record` argument and the dash-admitting name slug in `docs { next }` — so the fix is two prompt files and no engine change.
- The write step's unresolvable format leap address (`leap({ name: "bugfix", routine: "format" })`) stayed outside scope — recorded as an outside-scope finding in the diagnosis, not fixed here.
