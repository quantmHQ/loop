# OpenCode Sync Target

## Problem

The project skill `qtm` in `.agents/skills` points to the `dist` output. Some template files, for example `inline.njk`, contain Nunjucks syntax. A raw copy does not render this syntax. The agent receives unrendered templates.

`loop --install` writes the MCP server entry and the skill files. With `--force`, it also updates `opencode.json`. This project must not change `opencode.json`.

## Proposal

Add an Nx target named `opencode` to the `@quantm.io/loop` project. The target runs the new script `apps/loop/src/dx/opencode.ts`.

The script renders the templates and writes two artifacts:

- the skills, to `.agents/skills`
- the flywheel agent, to `.opencode/agents/flywheel.md`

Run it with `pnpm nx opencode @quantm.io/loop`.

## Path Selection

The script renders from `apps/loop/src/prompts` only. It does not call `homes()`.

`homes()` prefers `.agents/quantm` in the project, then `~/.agents/quantm`, then the bundled prompts. A global installation can supply old templates. The sync target must use the repository templates.

The script calls `plan()` with harness `opencode` and scope `project`. `plan()` returns the same paths as the installer. If the path logic changes, the script follows it.

## Behaviour

The script writes each skill file with `writeFileSync`. It creates the parent directories first.

The script ignores the `server` and `config` actions. As a result, it does not touch `opencode.json`.

The script always overwrites. It does not create `.bak` files. It does not check for conflicts.

If the skill path is a symbolic link, the script removes the link first. A write through a link changes `dist`. The script removes only links. It keeps normal directories that contain other skills. It keeps normal directories that contain other skills.

## Limits

The script is inside `src` and ships in `dist`. This is intended.

The target writes into the repository. Set `cache: false` to prevent a cached replay.

The script supports `opencode` only. To add `claude` or `cursor`, rename the file to `sync.ts` and read the harness from the arguments.

## Decision

Use a development target. Do not add a CLI framework. The shipped `--install` parser does not change.

The user-facing alternative is a `parts` filter in `args.ts` and `plan.ts`. It permits `--install --skill` and `--install --agent`. Do not build both options at the same time.
