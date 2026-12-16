# Diagnosis: `npx -y @quantm.io/loop@latest --install` fails before node starts

## Symptom

```
/Users/ysf/.npm/_npx/61d3d42775cba1e3/node_modules/.bin/loop: line 1: use strict: command not found
/Users/ysf/.npm/_npx/61d3d42775cba1e3/node_modules/.bin/loop: line 2: syntax error near unexpected token `exports,'
/Users/ysf/.npm/_npx/61d3d42775cba1e3/node_modules/.bin/loop: line 2: `Object.defineProperty(exports, "__esModule", {'
```

zsh on macOS, exit 2. The shell is parsing the JavaScript as a shell script.

## Reproduction

Ran 2026-12-16, exact case:

```
zsh -fc '"/Users/ysf/.npm/_npx/61d3d42775cba1e3/node_modules/.bin/loop" --install'
```

Byte-identical stderr, exit 2. Reproduces.

Counterfactual — same file under node:

```
node "/Users/ysf/.npm/_npx/61d3d42775cba1e3/node_modules/@quantm.io/loop/dist/main.js" --install repro-probe
```

`unknown argument: repro-probe`, usage line, exit 1. The JS is valid; only direct shell exec fails.

## Root cause

The published bin has no shebang.

- `@quantm.io/loop@0.0.18` `package.json`: `"bin": { "loop": "./dist/main.js" }` (same in `apps/loop/package.json:22-24`).
- Published `dist/main.js` starts with `"use strict";` — no `#!/usr/bin/env node` at byte 0 (mode 755, UTF-8 text).
- Source `apps/loop/src/main.ts:1` begins with an import; the `@nx/js:swc` build (`apps/loop/project.json:8-17`) injects no shebang.

POSIX exec on a 755 text file without `#!` returns ENOEXEC; zsh falls back to reading it as a shell script: line 1 `"use strict";` → command `use strict` not found; line 2 → syntax error, exit 2. npm links `.bin/loop` but never rewrites bin contents — the shebang is the package's job. `npx` is only the trigger; any shell invocation of the bin hits the same defect.

## Fix direction

Add `#!/usr/bin/env node` as line 1 of `apps/loop/src/main.ts`. Rebuild (`pnpm nx build @quantm.io/loop`) and verify it survives swc: `head -1 apps/loop/dist/main.js`. Unverified: swc shebang preservation; if dropped, inject at build (post-build prepend step in `project.json`). Publish a patch release — npx caches are version-keyed, so installed 0.0.18 never self-heals.

User unblock without any fix:

```
node ~/.npm/_npx/61d3d42775cba1e3/node_modules/@quantm.io/loop/dist/main.js --install
```
