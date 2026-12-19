# ADR-261217-02: Lean pr route

`lean.pr` turns completed work into an open pull request — it reads where the work sits, cuts the pr branch, pushes it, opens the pr, and stops at the open pr.
Stages: changelog (executed 01)

| Document                                                       | Summary                                                                                                                                                                                                                      |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-lean-pr-route-changelog.md](01-lean-pr-route-changelog.md) | `lean.pr` reads its own state — main unpushed branches off the last pushed position, a worktree cuts fresh from its head — then pushes, opens the pr from the changelog, and stops at the open pr; no merge step.            |
