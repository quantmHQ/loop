---
title: Claude Server Registration
description: Plan to register the quantm MCP server with Claude at user or project scope so the main session can call loops and leap
---

# Claude Server Registration

## Goal

`--install claude` registers quantm at user scope; `--install claude --project` registers it at project scope. The main session gains `loops` and `leap`. The `flywheel` agent keeps its `mcpServers` clause.

## Behavior

| Command                      | Writes                                                                | Result                           |
| ---------------------------- | --------------------------------------------------------------------- | -------------------------------- |
| `--install claude`           | `~/.claude.json` → `mcpServers.quantm`                                | Server for every Claude session  |
| `--install claude --project` | `<root>/.mcp.json` → `mcpServers.quantm`                              | Server for this project          |
| either                       | `~/.claude/agents/flywheel.md` or `<root>/.claude/agents/flywheel.md` | Agent unchanged, clause retained |

Value, identical to Cursor's:

```json
{ "type": "stdio", "command": "npx", "args": ["-y", "@quantm.io/loop"] }
```

## Changes by file

`apps/loop/src/install/plan.ts`

- Add `export const CLAUDE = { type: 'stdio', command: 'npx', args: ['-y', '@quantm.io/loop'] }` beside `OPENCODE` and `CURSOR`.
- `KEYS` becomes a map by harness: `claude: ['mcpServers', 'quantm']`.
- Claude branch of `paths()` returns `server`: `join(root, '.mcp.json')` when `intent.scope === 'project'`, `join(root, '.claude.json')` when global. `root` is already `spot.home` or `spot.cwd`, so no new base logic.
- The `plan()` server block stops branching on `opencode` versus everything else. It selects the keys and value by harness through the maps, so Claude enters the same `server()` state machine.

`apps/loop/src/install/plan.spec.ts`

- Project Claude run produces a `server` action at `.mcp.json` with state `new`.
- Global Claude run produces one at `.claude.json`.
- Existing key with equal value is `same`; with different args is `conflict`; with invalid JSON is `unreadable`.
- The three-harness run lists one server action for OpenCode, one for Cursor, one for Claude.

`apps/loop/src/prompts/skills/qtm/SKILL.md`

- The "where `loops` is unavailable" line stops describing Claude and becomes a guard for a partial or manual install.

`apps/loop/src/prompts/skills/qtm/references/inline.md`

- Same correction if it repeats the limitation. `inline` requires `leap`; the requirement stays, the attribution to Claude goes.

## Invariants

- No uninstall path exists and none is added.
- The agent template is not edited. `mcpServers` stays, so a copied agent file still carries its own server.
- `--dry-run` lists the new action through the existing preview.
- `--force` remains the only way past a `conflict`.
- Nothing outside the three install files and the two skill texts changes.

## Verification

- `pnpm exec oxfmt apps/loop/src`
- `pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1`
- Scratch `--install claude --project` in a temp dir: `.mcp.json` exists, parses, holds `mcpServers.quantm`; the skill and agent land at `.claude/skills/qtm` and `.claude/agents/flywheel.md`.
- Scratch `--install claude` with `HOME` pointed at a temp dir: `~/.claude.json` created or patched, value intact, unrelated keys preserved.
- Rerun both: state reports `already installed`, no rewrite.
- `--dry-run` prints the server line for Claude and nothing is written.
- No e2e tests. Unit specs only.

## Out of scope

Removing the agent clause, an uninstall command, and any change to OpenCode or Cursor targets.
