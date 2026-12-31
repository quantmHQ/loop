# worktree ready: a session moves only into a built worktree

## Symptom

On 2026-12-25 a `lean / code` flight created a worktree, moved its session into it, and died: `Session.AgentNotFoundError: Agent not found: "flywheel"`. The build landed five seconds later. Resuming the same session failed again seven minutes later, with the link already resolving on disk. Only after the agent and skill links were recreated did the location reload its agents, and the resumed flight finished with its plan intact.

Times are PKT, from file mtimes and `~/.local/share/opencode/log/opencode.log`:

| Time     | Event                                                                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 15:59:11 | Worktree created. `.opencode/agents/flywheel.md` is a symlink with no target, because a fresh checkout has no `apps/loop/dist/`.                 |
| 15:59:19 | Session moves. The server boots the location and looks up `flywheel`; not found.                                                                 |
| 15:59:21 | `node_modules` installed.                                                                                                                        |
| 15:59:24 | `apps/loop/dist/` built; the link resolves on disk.                                                                                              |
| 15:59:25 | The location's `quantm` MCP server connects.                                                                                                     |
| 16:06:36 | Resume of the same session fails identically; the location's agents were never reloaded.                                                         |
| 16:11:35 | After the four agent and skill links are recreated with identical targets, `agent.updated` fires for the location. The resumed flight completes. |

The last 20 matches in the log show the same error for `flywheel` on five days between 2026-12-17 and 2026-12-25, across six sessions. One session was resumed five times over three hours and failed each time.

## Cause

Three facts combine, and each holds on its own:

- The agent and three skills are committed symlinks into build output. `.opencode/agents/flywheel.md` points at `apps/loop/dist/agents/flywheel.md`; `.agents/skills/qtm`, `instruct` and `krisp` point under `apps/loop/dist/skills/`.
- A fresh worktree has no `apps/loop/dist/`. The seed is the single truth and derived content is never committed, so only a build makes the links resolve.
- The server loads a location's agents when a session first lands there, and reloads them on a change under `.opencode/`. A build that lands later changes nothing under `.opencode/`, so it is not picked up. This is observed behavior, not read from the server's source.

The flow then supplies the race. The `worktree` step reads: "None exists: create one off the current base. Then move the session into the worktree." It names no install, no build and no gate, so the flight did exactly that. This is the implied-contract class [ADR-261214-01](../261214-01-lean-code-shortcoming/index.md) ruled against. A page can state the order; it cannot hold it.

## Ruling

The owner ruled the direction: worktrees go through `wt` (worktrunk, v0.85.1), and its switch hooks do the preparing.

- Boundary: a session moves into a worktree only after `wt switch` exits zero.
- Boundary: one command owns "ready". Ready means dependencies installed, `apps/loop/dist/` built, and `.opencode/agents/flywheel.md` resolving.
- Choice: the prepare runs as `wt`'s `pre-start` hook. It runs inside the new worktree and blocks the switch until it returns.
- Choice: no `pre-switch` or `post-*` hook. A `wt`-created worktree was built at creation, so re-entering it needs no second prepare.

## Changes

| Change              | Where                                    | Content                                                                                                              |
| ------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Project hook        | `.config/wt.toml`, new                   | `pre-start = "pnpm run worktree:ready"`                                                                              |
| The ready command   | `package.json`, `scripts`                | `pnpm install --frozen-lockfile --prefer-offline && pnpm exec nx build loop && test -e .opencode/agents/flywheel.md` |
| The `worktree` step | `lean/code/steps/worktree.md`, live tree | Create and re-enter through `wt`; its exit is the gate; then move                                                    |

The script's last check is the gate: when the link still dangles, the hook fails and the switch aborts. `post-start` was rejected for the reason the race exists. It runs in the background, so the move would overtake it.

The step's last paragraph, proposed:

> A worktree for this work already exists: re-enter it, never recreate. None exists: create one off the current base. Both go through `wt`: `wt switch <name>`, adding `--create --base @ -y --no-cd --format json` to create. `wt` returns only when the worktree is ready, dependencies in, dist built, the agent link resolving; a nonzero exit stops here. Then move the session into the path `wt` printed. Every edit, command, and child after this runs there.

## What changes for a flight

|                           | Today                                            | With `wt`                                                        |
| ------------------------- | ------------------------------------------------ | ---------------------------------------------------------------- |
| Creation                  | OpenCode's `worktree_create` tool                | `wt switch --create <name>`                                      |
| Location                  | `~/.local/share/opencode/worktree/<hash>/<name>` | Beside the checkout, `<repo>.<name>`, by `wt`'s default template |
| Branch                    | Detached HEAD                                    | A branch named `<name>`                                          |
| Before the switch returns | Nothing                                          | Install, build, link check                                       |

The detached HEAD is why the commits behind PR #31 and PR #32 each needed a branch created by hand before they could be opened. The branch removes that step.

## Open

- [TK: does the page pass `-y`?] `-y` skips the one-time approval for project hooks. Without it, a declined prompt skips every hook for that operation and continues, which brings the race back. Proposed: pass it, since the hooks are the repository's own.
- [TK: where do worktrees live?] `wt`'s default puts them beside the checkout. A `worktree-path` template in `.config/wt.toml` can move them.
- Not measured: a cold `nx build loop` in a fresh worktree. The observed build was fast enough to land five seconds after the move, and its output carried older file mtimes.
- Not run: `wt switch` from a non-interactive shell. `--no-cd` and `--format json` are read from its help.

## Out of scope

A rebuild under a live session re-renders the skills and the harness withdraws them mid-session; one flight reloaded `krisp` from the `quantm` MCP server instead. That is the question of linking skills and agents into build output at all, and this record does not answer it.

## Verification

Proposed, in order:

1. `wt hook pre-start --dry-run` prints the command.
2. `wt switch --create wt-probe -y --no-cd --format json`, then `test -e <path>/.opencode/agents/flywheel.md`, then `wt remove wt-probe`.
3. One `lean / code` flight, with no `AgentNotFoundError` in the server log after its move.

## References

- [ADR-261214-01, lean-code-shortcoming](../261214-01-lean-code-shortcoming/index.md): implied contracts in a flow.
- `wt hook --help` and `wt switch --help`, worktrunk v0.85.1.
- Server log lines 193690 to 193864, 2026-12-25.
