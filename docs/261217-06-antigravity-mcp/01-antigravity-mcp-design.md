# Design: Antigravity MCP Integration

## Decisions

- Register `quantm` as a stdio server under `mcpServers.quantm` in `~/.gemini/config/mcp_config.json`.
- Omit the `type` field from the Antigravity server entry; Antigravity's `mcp_config.json` stdio schema uses `command` and `args` only.
- Project-scoped skills already resolve through `.agents/skills/`, which Antigravity discovers automatically from workspace roots.
- Choice: global `~/.gemini/config/mcp_config.json` over a project-only config. Antigravity does not load standalone project `mcp_config.json` files outside of plugins.
- Proposed: add `'antigravity'` to `Harness` in `apps/loop/src/install/` so `npx @quantm.io/loop --install antigravity` writes the MCP entry and skills automatically.

## Server configurations

### Published package

```json
{
  "mcpServers": {
    "quantm": {
      "command": "npx",
      "args": ["-y", "@quantm.io/loop"]
    }
  }
}
```

### Local repository build

Use absolute paths in `~/.gemini/config/mcp_config.json` so the server builds and starts regardless of launch directory.

```json
{
  "mcpServers": {
    "quantm": {
      "command": "sh",
      "args": [
        "-c",
        "pnpm --dir /Users/ysf/Work/quantm/quantm nx build @quantm.io/loop 1>&2 && exec node /Users/ysf/Work/quantm/quantm/apps/loop/dist/main.js"
      ]
    }
  }
}
```

## Change surface

| Site                                        | Change                                                                                                                                                                                                                                                        |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `~/.gemini/config/mcp_config.json`          | Add `mcpServers.quantm` entry (manual setup or written by installer).                                                                                                                                                                                         |
| `apps/loop/src/install/args.ts:1,19,21`     | Add `'antigravity'` to `Harness`, `HARNESS`, and `USAGE`.                                                                                                                                                                                                     |
| `apps/loop/src/install/detect.ts:17-27`     | Detect `agy` binary on `PATH` or `~/.gemini/config` directory.                                                                                                                                                                                                |
| `apps/loop/src/install/plan.ts:41-47,67-92` | Add `ANTIGRAVITY` value (`{ command: 'npx', args: ['-y', '@quantm.io/loop'] }`), `KEYS` (`['mcpServers', 'quantm']`), and `paths()` branch targeting `~/.gemini/config/mcp_config.json` and `.agents/skills` (project) or `~/.gemini/config/skills` (global). |

## Hypotheses and trade-offs

- Assumption: Antigravity spawns global stdio MCP servers with the active workspace root as `cwd`, allowing `roots()` and `loadConfig()` in `apps/loop/src/main.ts` to find `.agents/quantm/workflows`, `docs/`, and `.okfs/`. Unvalidated until tested in an active Antigravity session.
- Gap: `qtm` `agent` mode (`references/agent.md`) launches a `flywheel` agent, which has no pre-registered subagent file convention in Antigravity (`define_subagent` / `invoke_subagent` are runtime-only). `inline` loops work directly once `loops` and `leap` are available; `agent` loops require an Antigravity subagent adapter or plugin packaging.
- Alternative: package `mcp_config.json` and skills inside `~/.gemini/config/plugins/quantm/` if the `quantm` MCP server should be toggleable per workspace rather than always active globally.

## References

- `apps/loop/src/main.ts` — stdio MCP server entrypoint (`serveStdio`) exposing `leap`, `loops`, `docs`, and `okfs`.
- `apps/loop/src/install/args.ts`, `detect.ts`, `plan.ts` — current harness installer (`opencode`, `claude`, `cursor`).
- `opencode.json:8-12` — existing local dev build command for `quantm`.
- `.agents/skills/qtm/SKILL.md:6` — `loops` and `leap` MCP tool requirement.
