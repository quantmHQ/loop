# Changelog — lean/code closes its flights again

## What changed

`lean/code` regained its closing arc. After `verify`, `worktree` re-enters or cuts a worktree off the current base and moves the session into it — every edit, command, and child runs there. After the test gate, `changelog` lands a record-home changelog and `commit` closes the work as one commit through `lean/commit`; `report` follows at order 11. The mission line states the arc: the smallest complete change that fully works — grounded before it is written, closed with its test and its record in one commit. The seed (`apps/loop/src/prompts/workflows/lean/code/charter.md`) carries the same body through loopback.

## What it cost

The product surface pays one body edit and its fold: flights now take on worktree re-entry and one-commit closure, so a flight's footprint moves off the base tree. The three step pages, `lean/commit`, and `cmds.toml` paid nothing — the worktree existence check had stayed solved in `steps/worktree.md` the whole time.

## Decisions

- Restoration over deletion: `24112a8` carried a commissioned port of smith's preparation and closing; `066f134` cut it unrecorded. The decision document (02) holds the grounds and rulings.
- The control-grammar conformance check was applied to the restored block directly; no grammar defect surfaced, so none was fixed.
- The reporter's ruling dropped the `seal` coinage from the charter, the record, and the commit message — the work is named by what it does.
- Not built here, noted once: the shipped-tree assertion (declared steps vs pages present) should extend to lean; `lean/commit`'s examples still quote the old commit message.
