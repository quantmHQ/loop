# Diagnosis: changelog and diagnosis claims land off-record and off-style

## Symptom

Two behaviors in how lean workflows land documents in records.

- `lean.code.changelog` instructs "Claimed through `docs { next }`, landed at `{nn}-{work}-changelog.md` in the record home" (`.agents/quantm/workflows/lean/code/steps/changelog.md:9`) without naming which record. Run as written, the changelog lands in its own freshly minted record home instead of the record the work flew against.
- `lean.bugfix` resolves its record search-first — "`docs { search }` for its subject. A hit is that record" (`.agents/quantm/workflows/lean/bugfix/steps/record.njk:3`) — and claims the diagnosis under the bare name `diagnosis`, landing `01-diagnosis.md`. Observed verbatim in `docs/20261216-02-loop-bin-shebang/`: `01-diagnosis.md`, `02-changelog.md` — no `{name}` component on either.

The general document style is `{nn}-{name}-{kind}.md`: nn is the document number, name the kebab-case document name, kind the document kind (proposal, brief, plan, retrospective, incident, prd, brd, diagnosis, changelog, …). Both symptoms are off-style, and the first is off-record.

## Traced path

- `.agents/quantm/workflows/lean/code/steps/changelog.md:9` — the claim sentence names no record argument. Surface.
- `apps/loop/src/tools/docs/next.ts:115` — `allocate` takes `input.record === undefined` to mean home = the records root; the instruction can only mean this branch.
- `apps/loop/src/tools/docs/next.ts:95-128` — the record-less branch runs the `take` claim loop over the root and `mkdir`s `{date}-{nn}-{name}`: a new record folder, created as a side effect of a document claim.
- `.agents/quantm/workflows/lean/bugfix/steps/record.njk:3` — resolution leads with "`docs { search }` … A hit is that record".
- `apps/loop/src/tools/docs/search.ts:22-31` — `find` returns `ranker.rank(w.docs, query, limit)` ordered by score: ranked relevance, no identity guarantee; a wrong-subject record sharing terms can outrank the right one.
- `.agents/quantm/workflows/lean/bugfix/steps/record.njk:5` — the diagnosis claim passes name `diagnosis`; `next.ts:133-138` composes `{pad(n, doc)}-{input.name}` → `01-diagnosis.md`, confirmed on disk in `docs/20261216-02-loop-bin-shebang/`.
- Origin: `apps/loop/src/tools/docs/next.ts:12-24` — `NEXT_SCHEMA` already carries the optional `record` argument and a dash-admitting `name` slug (`SLUG = /^[a-z][a-z0-9-]*$/`), so both mechanics the general style needs exist in the tool. The gap is entirely in the prompt text: no step binds a document claim to its governing record, and no step composes `{name}` into the claim name.

## Root cause

The document-claim steps treat `docs { next }` as record-agnostic. The changelog step omits the governing record, and the tool's record-less branch — the only branch the instruction can mean — silently creates a new record home as a side effect of the claim (`next.ts:122-130`). Bugfix's resolution leads with ranked search, and ranked search returns relevance, never identity, so "a hit is that record" resolves the record by accident of vocabulary. Neither workflow composes the `{name}` component the general style requires; claim names carry only the bare kind (`diagnosis`) or a `{work}` placeholder never tied to the preceding document. `NEXT_SCHEMA` (`next.ts:12-24`) is the proof of the trap: its two-branch shape makes omitting `record` look like a valid claim.

## Fix direction

- `lean/code/steps/changelog.md` — declare the changelog always against a record: the one the work flew against, named by the commission or the preceding document. Claim in it: `docs { next }` with that record and the name `{name}-changelog`, `{name}` inherited verbatim from the preceding document's name. Lands `{nn}-{name}-changelog.md`, row in the record's index.
- `lean/bugfix/steps/record.njk` — order the resolution: the commission names a preceding document → its record, used verbatim, no search; otherwise a `docs { search }` hit is that record; otherwise `docs { next }` with the work's slug. Claim the diagnosis under `{name}-diagnosis` — `{name}` the preceding document's name when given, else the record's slug — landing `{nn}-{name}-diagnosis.md`.

Scale call: two step files, a few lines each; no engine change — `next.ts` already supports both mechanics. The fix is described, not applied.

## Outside-scope findings

- `.agents/quantm/workflows/lean/bugfix/steps/write.njk:1` — the format leap address `leap({ name: "bugfix", routine: "format" })` does not resolve (`not_found`: "bugfix" is not a workflow); `lean/bugfix/format.njk` sits at the routine root, where only charters and `steps/` pages have leap addresses, so the authored format is reachable only by file read, not through the tool.
