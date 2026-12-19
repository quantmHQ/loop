# OpenCode Sync Target: Changelog

## Added

- Nx target `opencode` on `@quantm.io/loop`, with `cache: false` and `cwd: {workspaceRoot}`.
- `apps/loop/src/dx/opencode.ts`. It renders the repository templates and writes:
  - the skills to `.agents/skills`
  - the flywheel agent to `.opencode/agents/flywheel.md`

## Changed

- None. `apps/loop/tsconfig.app.json` is unchanged; `src/dx` builds into `dist` like the rest of `src`.

## Behaviour

- Run: `pnpm nx opencode @quantm.io/loop`.
- The script does not write `opencode.json` or `.agents/quantm/config.toml`.
- The script overwrites files and creates no `.bak` files.
- If a skill path is a symbolic link, the script removes the link before the write.

## Verification

- `pnpm nx typecheck @quantm.io/loop`: pass.
- `pnpm nx lint @quantm.io/loop`: pass.
- `tsc --noEmit` over `src/dx` and its dependencies: no errors.
- Run in a temporary directory: 6 files written, no unrendered `{% include %}`.
- Run in the repository: `git status --short opencode.json` shows no change.

## Notes

- The repository run replaced the `.agents/skills/qtm` symlink with rendered files. This is the intended behaviour of the target. The files were removed after the check, and the symlink was restored.
- The target writes into the repository. Use git to restore changed files.
