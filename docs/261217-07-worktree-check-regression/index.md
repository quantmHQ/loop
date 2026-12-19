# ADR-261217-07: Worktree check regression

The lean/code worktree check was orphaned — `066f134` deleted the three `<step>` entries while folding their pages into the seed, so flights stopped entering a worktree and stopped closing as one commit, with no error anywhere. The decision restores the closing steps as written in `24112a8`; the pages themselves never regressed.
Stages: diagnosis → decision (executed 02) → changelog (executed 03)

| Document                                                                               | Summary                                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-worktree-check-regression-diagnosis.md](01-worktree-check-regression-diagnosis.md) | The worktree step survives in both trees with its re-enter/create check intact but no charter names it — `066f134` cut the step entries unrecorded, and an orphaned step page is a silent state.            |
| [02-lean-code-closing-decision.md](02-lean-code-closing-decision.md)                   | Restore `worktree` (order 6), `changelog` (9), and `commit` (10), renumber to eleven orders, conform the block to the control grammar, and name the work plainly — no `seal` coinage.                       |
| [03-worktree-check-regression-changelog.md](03-worktree-check-regression-changelog.md) | lean/code closes its flights again — worktree after verify, changelog and commit at the tail, seed folded by loopback; the cost is one body edit, pages and `lean/commit` untouched.                        |
