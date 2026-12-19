# OpenCode Sync Target: Implementation Plan

## Goal

Add an Nx target `opencode` to `@quantm.io/loop`. The target renders the bundled templates and writes the skills and the flywheel agent for OpenCode. It does not modify `opencode.json`.

## Files

| File                           | Change                                                         |
| ------------------------------ | -------------------------------------------------------------- |
| `apps/loop/src/dx/opencode.ts` | New script, about 45 lines.                                    |
| `apps/loop/project.json`       | Add the `opencode` target.                                     |
| `apps/loop/tsconfig.app.json`  | No change. `src/dx` builds into `dist` like the rest of `src`. |

No test file. The script composes modules that have tests: `record`, `agent`, `plan`, `write`. Verification is manual and described below.

## Step 1: The Script

`apps/loop/src/dx/opencode.ts`:

```ts
import { existsSync, lstatSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import { agent, env, record } from '../core/prompts.js';
import type { Harness } from '../install/args.js';
import { plan } from '../install/plan.js';
import { PROMPTS } from '../tools/loop/addresses.js';

const spot = () => ({ home: homedir(), cwd: process.cwd() });

const write = (path: string, text: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  console.log(`wrote ${path}`);
};

const free = (path: string): void => {
  if (existsSync(path) && lstatSync(path).isSymbolicLink()) unlinkSync(path);
};

const run = (): void => {
  const roots = [PROMPTS];
  const nunjucks = env(roots);
  const files = record(nunjucks, roots);
  const agents = { opencode: agent(nunjucks, 'opencode') } as Record<Harness, string>;

  for (const action of plan({ harnesses: ['opencode'], scope: 'project', agents }, spot(), files)) {
    if (action.kind === 'skill') {
      for (const [name, text] of Object.entries(files)) {
        free(join(action.path, name.split('/')[0] ?? ''));
        write(join(action.path, name), text);
      }
    } else if (action.kind === 'agent' && action.text !== undefined) {
      write(action.path, action.text);
    }
  }
};

run();
```

### Why Each Choice

Rendering root. The script uses `[PROMPTS]` and not `homes()`. `homes()` prefers a project `.agents/quantm` and then `~/.agents/quantm`. A global installation can contain old templates. The target must render the templates in this repository.

Path source. The script calls `plan()` with harness `opencode` and scope `project`. `plan()` returns `.agents/skills` for the skills and `.opencode/agents/flywheel.md` for the agent. The script follows any later path change.

Filtered actions. The script handles only the `skill` and `agent` kinds. It ignores `server` and `config`. Therefore it does not write `opencode.json` or `.agents/quantm/config.toml`.

All bundled skills. `record()` walks all of `prompts/skills`. The script writes `qtm` and `instruct`, the same set as the installer.

Overwrite. The script uses `writeFileSync` directly. It does not call `put` from `edit.ts`, so it creates no `.bak` files. It does not check for conflicts.

Symlink guard. If `.agents/skills/qtm` is a link to `dist`, a write through the link changes `dist`. `free()` removes the link before the write. It removes only links. Normal directories that contain other skills stay.

## Step 2: The Target

In `apps/loop/project.json`, add this target:

```json
"opencode": {
  "executor": "nx:run-commands",
  "cache": false,
  "options": {
    "command": "tsx apps/loop/src/dx/opencode.ts",
    "cwd": "{workspaceRoot}"
  }
}
```

`tsx` is already a root devDependency. The target needs no build step. `cache: false` prevents a cached replay of a command that writes to the repository.

Run:

```sh
pnpm nx opencode @quantm.io/loop
```

## Build Output

`src/dx` is inside `rootDir: src`. The build compiles it to `dist/dx/opencode.js`. This output ships with the package, by decision. Do not add it to `exclude`.

## Verification

1. Run the target: `pnpm nx opencode @quantm.io/loop`.
2. Check the output: `.agents/skills/qtm/SKILL.md`, `.agents/skills/qtm/references/*`, and `.opencode/agents/flywheel.md` exist.
3. Check rendering: `grep -r "{% include" .agents/skills .opencode/agents/flywheel.md` returns no match.
4. Check the server file: `git status --short opencode.json` returns no output.
5. Run again. The output is identical.
6. Run `pnpm nx test @quantm.io/loop` and `pnpm nx lint @quantm.io/loop`.

## Risks

- The target writes into the repository. A wrong `cwd` writes into another directory. The target sets `cwd` to `{workspaceRoot}`.
- The script overwrites local edits in `.agents/skills`. This is the purpose of the target, but it is not reversible without git.
- The agent path is `.opencode/agents/flywheel.md`. If OpenCode loads agent files from a different directory in a later version, the target must change with `plan()`.
