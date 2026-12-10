# @quantm.io/loop

An agentic workflow engine for long-running workflows. It serves MCP over stdio.

The engine ships a set of workflows as templates and two tools to navigate them: `loops` finds a workflow, `leap` returns one page of it. A third tool, `okfs`, reads and extends an OKF knowledge bundle and the ADR records behind it.

## Requirements

- Node.js 20 or later.

## Quick start

```sh
npx -y @quantm.io/loop
```

The process speaks MCP over stdio. It prints nothing useful on its own. Connect it to an MCP client.

## Connect

OpenCode (`opencode.json`):

```json
{
  "mcp": {
    "quantm": {
      "type": "local",
      "command": ["npx", "-y", "@quantm.io/loop"],
      "enabled": true
    }
  }
}
```

Any MCP client with stdio support:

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

The client starts the server in the project directory. Configuration and templates resolve from that working directory.

## Tools

| Tool    | Purpose                                                                          |
| ------- | -------------------------------------------------------------------------------- |
| `loops` | Find a workflow by name. Returns leap calls.                                     |
| `leap`  | Return one page of a workflow: a charter, a routine, a step, or content by path. |
| `okfs`  | Knowledge bundle modes: `search`, `show`, `log`, `next`.                         |

`okfs.next` allocates the next free name for a record or a document. It returns the finished name, for example `00003-auth-redesign`, `20261210-03-auth-redesign`, or `02-rollout-notes`. It never returns a number that the caller must pad.

## Workflows

| Workflow | Routines                                                                             |
| -------- | ------------------------------------------------------------------------------------ |
| `lab`    | one worker flow: steps `observe`, `transform`, `report`                              |
| `okf`    | `classify`, `compiler`, `concepts`, `distill`, `domains`, `indexer`, `lint`, `specs` |

Call a workflow with `leap({ name: "okf", routine: "classify" })`. Add `step` to read one step of it.

## Knowledge layout

The engine reads two trees. Both locations are configurable.

### OKF bundle

A directory of markdown files with YAML frontmatter. `type` is the only required field. `index.md` and `log.md` are reserved names at every level. A concept id is the file path within the bundle minus `.md`, for example `domains/auth`.

### ADR records

Claim-named folders and documents:

```
docs/
├── 20261210-01-control-grammer/
│   ├── 01-spec.md
│   └── 02-plan.md
└── 20261210-02-custom-config/
    └── 01-brief.md
```

The record name is `<date>-<sequence>-<slug>` under the calendar strategy, or `<sequence>-<slug>` under the serial strategy. A document inside a record is `<sequence>-<slug>`.

## Configuration

The engine reads `config.toml` from `.agents/quantm/` in the nearest project ancestor, then from `~/.agents/quantm/`. Project keys win over user keys. Relative paths resolve from the project root (the parent of `.agents`) or from `$HOME` for the user file.

```toml
[okf]
path = ".okfs"

[adrs]
path = "docs"

[adrs.claim]
source = "filesystem"

[adrs.claim.filesystem.padding]
strategy = "calendar"
record = 2
doc = 2
```

| Key                   | Default                                           | Meaning                                     |
| --------------------- | ------------------------------------------------- | ------------------------------------------- |
| `okf.path`            | nearest `adrs` bundle with a `wiki/`, else `adrs` | OKF bundle root                             |
| `adrs.path`           | `adrs/src`                                        | records root                                |
| `adrs.claim.source`   | `filesystem`                                      | claim store; only `filesystem` is supported |
| `...padding.strategy` | `serial`                                          | `serial` or `calendar`                      |
| `...padding.record`   | `5`                                               | sequence width for record names             |
| `...padding.doc`      | `2`                                               | sequence width for document names           |

A bad file never stops the server. Malformed TOML, an invalid value, or an unknown `source` or `strategy` writes a warning to stderr and falls back to the default. Unknown keys are ignored.

## Templates and skills

Template roots resolve in order:

1. `<project>/.agents/quantm`
2. `~/.agents/quantm`
3. the bundled templates in this package

The first root that lists an address owns it. Skills ship in `skills/` and are loaded at startup.

## License

MIT. See [LICENSE](./LICENSE).
