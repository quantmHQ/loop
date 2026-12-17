# Decision — restore the closing steps in lean/code

## Decision

`lean/code` closes its flights again: `worktree` runs after `verify` (order 6), `changelog` and `commit` at the tail (orders 9–10), `report` last (order 11). The body edit restores the three entries as written in `24112a8`; the seed carries them through loopback. The worktree, changelog, and commit pages were never touched — the existence check (`re-enter, never recreate`) was already solved and stayed solved while nothing named it.

## Grounds

- `24112a8` (Dec 16, 14:35 +0500) added the three entries and pages as a port of smith's preparation and closing — commissioned work, not scaffolding.
- `066f134` (Dec 16, 19:57 +0500) deleted the three `<step>` entries and folded the pages into the seed in the same commit. No ADR row, changelog, or commit body records the intent — the removal is unrecorded either way, so the record cannot rule it deliberate.
- An orphaned step page is a silent state: nothing asserts that every page beside a charter is named by that charter's workflow. Between a recorded restoration and an unrecorded removal, restoration is the grounded default.

## Rulings

- The workflow block conforms to the control grammar: selecting condition at order 3, guarding conditions at 5 and 8, no cycle inside a cycle, dynamic steps self-closing, top-level orders strictly increasing 1–11.
- The charter names its work plainly. The `sealed`-style coinage from `24112a8`'s commit message does not enter the charter, the record, or the commit message: nothing is sealed; the flow closes with its test and its record in one commit.
- The shipped-tree assertion (declared steps vs pages present, recorded for bugfix in ADR-20261212-03) should extend to lean — noted here as the one-line follow-up, not built in this change.
- `lean/commit`'s examples still quote the `24112a8` commit message verbatim; correcting that wording belongs to whoever next touches that charter.

## Cost

One body edit in `.agents/quantm/workflows/lean/code/charter.md` (three entries, renumber, mission line) and the loopback fold into `apps/loop/src/prompts/workflows/lean/code/charter.md`. Flights now take on worktree re-entry and one-commit closure; the uncommitted frontmatter edit (`kind: inline` stripped) rides along in both trees, owned by its own work line.
