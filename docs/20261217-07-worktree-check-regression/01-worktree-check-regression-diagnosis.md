---
description: The lean/code worktree check is orphaned — the charter stopped naming its step in commit 066f134, Dec 16 19:57 +0500.
---

# Diagnosis — the worktree check in lean/code

## Symptom

The reporter remembers creating a worktree when starting work, and remembers a check for the worktree. Both are absent from current `lean/code` flights: a flight runs `verify → hold → test gate → report` and never leaps into a worktree step.

## Traced path

- The worktree behavior the reporter remembers is the `worktree` step of `lean/code`: `.agents/quantm/workflows/lean/code/steps/worktree.md`. Lines 11–17 carry the check — a worktree for this work already exists: "find it, re-enter it. Never recreate" (line 13); otherwise "create one off the current base" (line 16). Line 19 moves the session into it. The page still exists, in the live tree (`.agents/quantm/workflows/`) and in the seed (`apps/loop/src/prompts/workflows/`).
- The engine schedules steps only from the charter's `<workflow>` block; a page not named there is never loaded. `.agents/quantm/workflows/lean/code/charter.md` names twelve steps — `scope, ladder, stop-skip, plan, enrich, reach, verify, write, sanity, classify, one-test, report` — and no `worktree`, `changelog`, or `commit`. The three pages sit in the same folder with no consumer.
- The seal arrived in `24112a8` — Wed Dec 16 2026, 14:35:41 +0500, "feat(workflows): seal lean code with worktree, record, and commit [#20261214-01]", `Refs: ADR-20261214-01`. Its charter diff adds `<step name="worktree" order="6"/>` after `verify`, `changelog` at order 9, `commit` at order 10, `report` moved to 11, and creates the three step pages plus the `lean/commit` routine.
- The seal left in `066f134` — Wed Dec 16 2026, 19:57:42 +0500, "feat: commit workflow". Its live charter diff deletes `<step name="worktree" order="6"/>`, `<step name="changelog" order="9"/>`, `<step name="commit" order="10"/>`, renumbers back to eight orders, and replaces the sealed mission line with a shorter one. The same commit copies the three step pages and the `lean/commit` charter up into the seed — the pages traveled, the body did not. The seed body never carried the seal steps at any commit.
- The check therefore survived the removal: it lives at `steps/worktree.md:11-17` and is reached by nothing.
- Provenance, per the reporter's correction: `lean/code` was built as an improved version of `smith`, the predecessor implementation workflow at `/Users/ysf/Work/aide/repo/apps/flywheel/src/templates/workflows/smith/` — the worktree preparation and the closing were to be taken from that; the inner workings (ladder, pairing, correspondence) are this repo's own. The smith tree corroborates the port: `steps/bootstrap.njk` is the preparation — resolve the base, `wt switch --create --base <base>`, on respawn "`wt list` finds it. `wt switch <branch>` re-enters it. Never recreate", `session_move` so the session and every child live inside the worktree — and the closure sequence at the charter's tail (`sanity → docs → changelog → finalize`) ends in `steps/finalize.njk`: compose from the changelog, one commit per node, seal. `lean/code`'s sealed charter (`24112a8`) mirrors this: `worktree` re-enter/create/move after the body, `changelog` then `commit` at the tail.

Reproduction, run on this machine: enumerated the served charter's steps with `grep -o '<step name="[^"]*"' .agents/quantm/workflows/lean/code/charter.md` — twelve names, none of them `worktree`; scanned both trees for references to the three orphaned steps — the only hit is the `lean/commit` charter's own internal commit step (`.agents/quantm/workflows/lean/commit/charter.md:128`). No behavioral flight was flown; the served surface lacks the step, which is the failing case.

## Root cause

The trigger is `066f134` (Dec 16 2026, 19:57:42 +0500). The property that made it fatal: an orphaned step page is a silent state. Nothing asserts that every page beside a charter is named by that charter's workflow — the shipped-tree assertion recorded in ADR-20261212-03 covered the bugfix workflow only — so deleting three `<step>` entries while keeping their pages changes flight behavior without an error anywhere. The commit that removed the entries simultaneously folded the pages into the seed, so both trees now agree on an unsealed body while carrying dead pages, and the `lean/commit` charter's own examples (`.agents/quantm/workflows/lean/commit/charter.md:58-63, 92-94`) still narrate the seal — "Code changes now land in their own worktree, write a record-home changelog, and close as exactly one commit through lean/commit" — contradicting the charter that no longer calls it.

Whether the body edit was deliberate is not determinable from the record: no ADR row, changelog, or commit body documents the seal's removal (the Evolution table in the workflows domain skips the seal entirely). What the provenance settles: the seal was not an ad-hoc addition but a designed port of smith's preparation and closing, so `066f134` cut a carried-over feature, not leftover scaffolding. What the code rules out: a mechanical stale-seed overwrite. The dev sync (`apps/loop/src/dx/opencode.ts`) writes only skills and agents; the only seed→live workflows path is `workflowsCopy` (`apps/loop/src/install/plan.ts:178-192`), which would have restored the seed's old long mission line — but the short mission line that landed in both trees existed in neither tree before `066f134`. The body was authored in that commit; its intent is unrecorded.

## Fix direction

The provenance makes restoration the grounded default: the seal is a port of smith's preparation and closing that the reporter commissioned, so retirement would drop a deliberately carried feature, not clean up scaffolding. Restore the three entries in `.agents/quantm/workflows/lean/code/charter.md` as written in `24112a8` (`<step name="worktree" order="6"/>` after `verify`; `changelog` and `commit` at the tail; renumber), then loopback so the seed body carries them too. If the owner instead rules the seal retired, delete `steps/worktree.md`, `steps/changelog.md`, `steps/commit.md` from both trees and correct the `lean/commit` examples that narrate it — that path is the decision, not the default. Either way, record the decision as an ADR so the seal finally has a row. Scale call: a three-line body edit or a three-file deletion, plus one record — an hour, not a project. Extending the shipped-tree assertion (declared steps vs pages present) to lean is worth one line in that same record, not a second investigation.

## Outside-scope findings

- The worktree seal never received an ADR row or Evolution entry, even though `24112a8` cites ADR-20261214-01 — the archive's timeline has a hole exactly where the reporter's memory points.
- `066f134` also rewrote `AGENTS.md` wholesale (Nx template → Quantm document); the new "Development workflows" section describes `lean` without the seal, so the repo's own guide now matches the regressed state.
- The pr route (ADR-20261217-02) treats "work sits on main" as a normal state ("main unpushed cuts from the last pushed position"), which the unsealed `lean/code` makes the default — the two design layers have not been reconciled with the seal question.
- Uncommitted working-tree edits strip `kind: inline` from both `lean/code` charters (frontmatter only; unrelated to this regression).
