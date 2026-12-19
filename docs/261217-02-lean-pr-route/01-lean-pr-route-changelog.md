# Changelog: the `pr` route lands completed work as an open pull request

## What changed

`lean` flies a `pr` route. It reads where the work sits: on `main` unpushed it cuts the pr branch off the last pushed position of `main` and `main` falls back to it; in a worktree it cuts a fresh pr branch from the worktree's head; with neither it stops — nothing pushed. It pushes the branch, opens the pull request — title from the commit subject, body from the record's changelog, `Refs: ADR-…` footer — and stops at the open pr. Merging stays a separate word. The route reads its own state, so it flies the same whether `lean.code` just closed or a hand typed it.

## Cost

One charter page, no engine change — `lean` carries one more routine and nothing else moves.

## Decisions

- All steps inline, no JIT pages: the charter flies with no step page open; the writer's call was "don't need jit machinery".
- The worktree side assumes a fresh pr branch from the worktree's head, the worktree's own branch untouched — labeled assumed in the picture; a real flight confirms it.
- The seed fold was refused: the route is live-only in `.agents/quantm/workflows/` until the owner orders the fold — a seed copy written without one was removed.
