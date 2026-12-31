# worktree ready: `wt` prepares a worktree before a session moves into it

## What changed

A worktree of this repository is prepared before any session moves into it. `wt` runs `pnpm run worktree:ready` as its `pre-start` hook when it creates a worktree, and returns only once that command has passed.

| Where                                              | Content                                                                                                                                |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| [`.config/wt.toml`](../../.config/wt.toml), new    | `pre-start = "pnpm run worktree:ready"`                                                                                                |
| [`package.json`](../../package.json), `scripts`    | `worktree:ready`: `pnpm install --frozen-lockfile --prefer-offline && pnpm exec nx build loop && test -e .opencode/agents/flywheel.md` |
| [`AGENTS.md`](../../AGENTS.md), Working agreements | worktrees go through `wt`; a session moves only into a ready worktree, into the path `wt` printed                                      |

Ready means dependencies installed, `apps/loop/dist/` built, and `.opencode/agents/flywheel.md` resolving. The last command of `worktree:ready` is the gate: while the link still dangles, the hook fails and the switch aborts.

## What it cost

| Paid by                      | Cost                                                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| every new worktree           | about 7 s before `wt switch` returns, measured on one machine                                                                   |
| every non-interactive flight | `-y` on each `wt switch`; `wt` marks the project hook _requires approval_, and a declined prompt skips every hook and continues |
| the repository               | `wt` (worktrunk v0.85.1) is a requirement of every flight here; it is not a repository dependency                               |

A fresh checkout carries no `apps/loop/dist/` — zero tracked files — so the committed agent link dangles until the build lands. In the measured run install took 3.3 s with all 702 packages reused from the pnpm store, and the build 1.6 s; nx reported one of two tasks cached in a checkout with no `.nx/cache`, so the measured figure is not the worst case.

## Decisions

- The rule lives in `AGENTS.md`, not in the `worktree` step of `lean/code`. The owner ruled it during implementation; the step page is byte-identical to the base and `pnpm nx sync-status @quantm.io/loop` lists no `lean/code` drift. The record's Changes table names the step page; this supersedes that row.
- `-y --no-cd --format json` apply to re-entry as well as creation. A re-entered worktree needs the same non-interactive switches, and its path arrives in the JSON.
- `pnpm run worktree:ready` owns readiness for any worktree; `wt` invokes it at creation only. `pre-start` does not run on re-entry, and `wt` keeps a worktree whose prepare failed.
- The gate is `test -e`, not `-h` or `-L`. `-e` follows the link and fails while it dangles; `-h` would pass.
- No `worktree-path` template is set. `wt`'s default applies: beside the checkout, `<repo>.<name>`.
- No test. The change is a hook, a script and a rule in `AGENTS.md`; nothing in `apps/loop/src/` changes.

## The record's open items

| Item in the record                                | Answer                                                 | Evidence                                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| does the page pass `-y`                           | yes, on every `wt switch`                              | bypasses the approval prompt and persists nothing: `~/.config/worktrunk/approvals.toml` is byte-identical after a run |
| where do worktrees live                           | beside the checkout, by `wt`'s default template        | `wt step eval "{{ expected_worktree_path_of_branch('probe') }}"` → `/Users/ysf/Work/quantm/quantm.probe`              |
| not measured: a cold `nx build loop`              | about 7 s for the whole prepare, 1.6 s of it the build | What it cost                                                                                                          |
| not run: `wt switch` from a non-interactive shell | runs to exit 0 with no TTY and no prompt               | Verification, check 2                                                                                                 |

## Risks

- Not verified in one run: a fresh checkout that carries the committed `.config/wt.toml` and script, with `wt switch` reading the hook from disk. Proven piecewise — `wt hook pre-start --dry-run` prints the command from the file, `pnpm run worktree:ready` exits zero, and the same chain passed inline created two ready worktrees.
- A worktree whose prepare failed is re-entered without a hook. `pnpm run worktree:ready` run inside it is the recovery; not exercised.
- The cost is one machine, one run.

## Opportunities

- `lean/foreman` creates worktrees in its own `bootstrap` step and lands them in `finalize`. It does not pass through this hook and keeps the same race.
- `wt remove <name> -y` keeps a branch that is not merged into the default branch; `-D` deletes it. Branches left by flights need that flag.
- On a session move the harness withdrew the skills linked into `apps/loop/dist/` — `instruct`, `krisp`, `qtm`. This is the question the record lists as out of scope.

## Verification

The record's three checks, run on 2026-12-26 with wt v0.85.1, pnpm 12.29.0, node 24.16.0 and nx 24.1.1, off base `b87b5d2`:

| #   | Check                                                                                                                                                | Result                                                                                                                                                     |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `wt hook pre-start --dry-run`                                                                                                                        | `pre-start project hook would run: pnpm run worktree:ready`                                                                                                |
| 2   | `wt switch --create wt-probe --base @ -y --no-cd --format json`, the chain passed inline through `--config-set` because the base carries no hook yet | exit 0 in 7 s; `path` printed on stdout; `test -e <path>/.opencode/agents/flywheel.md` passed; probe removed, branch deleted, nothing left                 |
| 3   | a flight creating its worktree through `wt` and moving its session into it                                                                           | `agent.updated` fired for the worktree location at 2026-12-25T19:19:37Z; the `quantm` MCP server connected from it; no `AgentNotFoundError` after the move |
| —   | `pnpm exec nx test loop`                                                                                                                             | 20 suites, 201 tests, the existing suite                                                                                                                   |
| —   | `pnpm exec nx run-many -t build`                                                                                                                     | 2 tasks succeeded                                                                                                                                          |

The server log holds no `AgentNotFoundError` after the move; its two most recent such lines are the record's own incident, 10:59:19Z and 11:06:36Z on 2026-12-25.

## References

- [01-worktree-ready.md](01-worktree-ready.md)
- [`apps/loop/src/dx/sync.ts`](../../apps/loop/src/dx/sync.ts), `LINKS`: the four links the build makes resolve, one of which is the gate
- `wt hook --help`, `wt switch --help` — worktrunk v0.85.1
- `~/.local/share/opencode/log/opencode.log`
