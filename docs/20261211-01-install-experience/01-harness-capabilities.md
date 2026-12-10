---
title: Harness Capabilities
description: What OpenCode, Claude Code, and Cursor accept, and where they read it
---

# Harness Capabilities

The install experience has to place three artifacts: an MCP server entry, a skill for the caller, and an agent for the worker. Each harness accepts them in different files, with different schemas, and with different abilities to scope one to the other.

Paths under `~` are user scope; project scope mirrors them under the repository root.

## Capability Summary

| Capability                             | OpenCode         | Claude Code       | Cursor       |
| -------------------------------------- | ---------------- | ----------------- | ------------ |
| MCP servers                            | yes              | yes               | yes          |
| Skills on disk                         | yes              | yes               | yes          |
| Skills served over MCP                 | no               | yes (v2.1.331+)   | no           |
| Agents / subagents                     | yes              | yes               | yes          |
| Agent scopes MCP tools                 | yes, permissions | yes, `tools`      | no, inherits |
| Agent inlines MCP server               | no               | yes, `mcpServers` | no           |
| Server `instructions` reach the prompt | yes              | yes               | yes          |

## OpenCode

### Configuration

Global config: `~/.config/opencode/opencode.json(c)`.

Project config: `opencode.json(c)` or `.opencode/opencode.json(c)`.

Discovery walks from the filesystem root to the working directory. Direct `opencode.json(c)` files merge first, then `.opencode/opencode.json(c)`, so any `.opencode` config overrides any direct one, and both override global.

### MCP servers

Servers live under `mcp.servers`.

```jsonc
{
  "mcp": {
    "servers": {
      "quantm": {
        "type": "local",
        "command": ["npx", "-y", "@quantm.io/loop"],
      },
    },
  },
}
```

Local server fields: `command` (required), `cwd`, `environment`, `disabled`, `codemode`, `timeout`, `protocol`, `pool`.

CLI: `opencode mcp add <name> -- npx -y @quantm.io/loop`, with `--global` for user scope. `opencode mcp list` shows status.

Tool names are normalized to `<server>_<tool>`. Under Code Mode, the default, they are grouped as `tools.<server>.<tool>`.

Server instructions returned during initialization are appended to the system prompt.

### Agents

Locations: `~/.config/opencode/agents/<name>.md`, `.opencode/agents/<name>.md`, or the `agents` object in config.

Modes: `primary`, `subagent`, `all`.

Permissions are an ordered rule list where the last match wins:

```jsonc
{
  "permissions": [
    { "action": "quantm_*", "resource": "*", "effect": "allow" },
    { "action": "subagent", "resource": "quantm", "effect": "allow" },
  ],
}
```

The MCP documentation shows `context7_*` as the action pattern for a server's tools, so the server prefix is `<server>_`, single underscore. Wildcards are supported.

### Skills

Sources: `~/.config/opencode/skills`, `.opencode/skills`, and compatibility reads of `~/.claude/skills`, `~/.agents/skills`, `.claude/skills`, `.agents/skills`. A `skills` array in config adds more sources.

Skills that an MCP server advertises are not loaded. OpenCode reads skill files, config sources, and Console workspaces only.

## Claude Code

### MCP servers

CLI: `claude mcp add [--scope user|project|local] <name> -- npx -y @quantm.io/loop`.

Scopes: `local` (default, current project, private), `project` (`.mcp.json`, shared and committed), `user` (`~/.claude.json`, all projects).

JSON shape in `.mcp.json` or `~/.claude.json`:

```json
{
  "mcpServers": {
    "quantm": { "command": "npx", "args": ["-y", "@quantm.io/loop"] }
  }
}
```

An entry without `type` is read as stdio. Project-scope servers require workspace trust and approval before they connect.

Prefer the CLI over editing `~/.claude.json`, which Claude Code manages.

### Agents

Locations: `.claude/agents/`, `~/.claude/agents/`, managed settings, plugin `agents/`, and the `--agents` flag.

Frontmatter fields relevant here:

- `name`, `description` (required)
- `tools`: supports `mcp__quantm__*` for a whole server
- `mcpServers`: a list of server names or inline definitions using the `.mcp.json` schema
- `skills`: preloads skill content into the subagent

```markdown
---
name: quantm
description: Runs named quantm workflows.
tools: mcp__quantm__*
---

Fly the requested loop one leap at a time.
```

Inlining the server here keeps it out of the main conversation's tool list.

### Skills

Locations: `~/.claude/skills/<name>/SKILL.md`, `.claude/skills/`, plugins, and skills served by MCP servers.

## Cursor

### MCP servers

User config: `~/.cursor/mcp.json`. Project config: `.cursor/mcp.json`.

```json
{
  "mcpServers": {
    "quantm": { "type": "stdio", "command": "npx", "args": ["-y", "@quantm.io/loop"] }
  }
}
```

Stdio fields: `type`, `command`, `args`, `env`, `envFile`. Values support `${env:NAME}`, `${workspaceFolder}`, and `${userHome}` interpolation.

The Terminal UI reads `[mcp_servers]` from its `config.toml` and also reads `.cursor/mcp.json` for compatibility. Cloud Agents use the servers configured in the web app, not local files.

### Agents

Locations: `.cursor/agents/` (project) and `~/.cursor/agents/` (user). Compatibility reads `.claude/agents/`, `.grok/agents/`, `~/.claude/agents/`, `~/.grok/agents/`.

Frontmatter: `name`, `description`, `model`, `readonly`, `is_background`. There is no tool list and no server definition. Subagents inherit the parent's tools, MCP included.

### Skills

Locations: `.agents/skills/`, `.cursor/skills/`, `~/.agents/skills/`, `~/.cursor/skills/`. Compatibility reads `.claude/skills/`, `.codex/skills/`, `~/.claude/skills/`, `~/.codex/skills/`.

Frontmatter includes `name`, `description`, and optional `paths` globs.

## Shared Ground

`~/.agents/skills` is read by both OpenCode and Cursor, so one user-scope skill write covers both. Claude Code reads `~/.claude/skills` instead, and can also receive the skill from the MCP server itself.

The MCP server entry has no shared format. Each harness gets its own shape, and both OpenCode and Claude Code ship a CLI that can write it.

## Install Implications

- OpenCode: write the MCP entry to `opencode.json`, the skill to `~/.agents/skills/quantm`, and the agent to `~/.config/opencode/agents/quantm.md` with `quantm_*` permissions.
- Claude Code: prefer `claude mcp add`, write the skill to `~/.claude/skills/quantm`, and the agent to `~/.claude/agents/quantm.md`. The agent may inline the server and scope it with `mcp__quantm__*`.
- Cursor: merge the MCP entry into `~/.cursor/mcp.json`, write the skill to `~/.agents/skills/quantm` (shared with OpenCode), and the agent to `~/.cursor/agents/quantm.md`. The agent inherits tools and cannot scope them.
