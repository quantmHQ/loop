# ADR-20261217-07: Worktree check regression

The lean/code worktree check was orphaned — `066f134` deleted the three `<step>` entries while folding their pages into the seed, so flights stopped entering a worktree and stopped closing as one commit, with no error anywhere. The decision restores the closing steps as written in `24112a8`; the pages themselves never regressed.
Stages: diagnosis → decision (executed 02) → changelog (executed 03)

| Document                                            | Summary                                                                                                                                                                        |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [01-worktree-check-regression-diagnosis.md](01-worktree-check-regression-diagnosis.md) | Diagnosis: the worktree step exists in both trees with its re-enter/create check intact, but no charter names it; `24112a8` added the entries, `066f134` cut them unrecorded; an orphaned step page is a silent state. |
| [02-lean-code-closing-decision.md](02-lean-code-closing-decision.md) | Decision: restore `worktree` (order 6), `changelog` (9), `commit` (10), renumber to eleven orders, conform the block to the control grammar, name the work plainly — no `seal` coinage; shipped-tree assertion extension to lean noted as a one-line follow-up. |
| [03-worktree-check-regression-changelog.md](03-worktree-check-regression-changelog.md) | Changelog: lean/code closes its flights again — worktree after verify, changelog and commit at the tail, seed folded by loopback; cost is one body edit, pages and `lean/commit` untouched. |
