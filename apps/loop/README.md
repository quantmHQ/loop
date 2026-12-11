# @quantm.io/loop

An agentic workflow engine for long-running workflows.

## Quick start

```sh
npx -y @quantm.io/loop@latest --install
```

Installs the MCP server, the `quantm` skill, and the `quantm` agent.

Add `--dry-run` to see the plan without writing. Add `--project` to configure the current repository instead of your user directory.

## Supported agents

- OpenCode
- Claude Code
- Cursor

## Capabilities

- Runs the developer workflows shipped with the package, one step at a time.
- Grounds each step in your OKF knowledge bundle and your ADR records.
- Reserves record and document names without collisions.
- Extends with your own workflows, templates, and skills.
