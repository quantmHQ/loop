# Changelog: the published `loop` bin runs from the shell

## What changed

`@quantm.io/loop` ships an executable bin again. `dist/main.js` now starts with `#!/usr/bin/env node`, so shell exec — `npx -y @quantm.io/loop@latest --install`, global installs, any direct `.bin/loop` call — hands the file to node instead of the shell. Before this change zsh parsed the JavaScript as a shell script (`use strict: command not found`, exit 2); now the same invocation reaches the CLI and answers with its usage line.

## Cost

One comment line in `apps/loop/src/main.ts`. Module consumers pay nothing: node strips the hashbang when the same file loads as the package's `main` entry.

## Decisions

- The diagnosis flagged swc shebang preservation as unverified and planned a build-time injection fallback in `project.json`. Grounding settled it: a probe through the app's own `.swcrc` and the real build (`head -1 apps/loop/dist/main.js`) both keep the shebang at byte 0 — the fallback was dropped; the source line carries the whole fix.
- Node tolerance was probed before writing: the built file executes as a direct entry and loads as required CJS with the shebang present, so the `bin` and `main` roles coexist.
- Published 0.0.18 does not self-heal — npx caches are version-keyed — so the fix reaches users only with the next patch release.
