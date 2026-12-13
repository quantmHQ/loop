# @quantm.io/loop

Quantm, an agentic workflow engine, is designed to address the following failure modes:

- New sessions require context gathering.
- Compaction doesn't always filter the load bearing facts, because compaction depends on harness instructions — not what the job requires.
- The longer the session, the more noise it holds.
- A long prompt with step-by-step instructions — agents gamify them: they skip, they rush, they optimize for the next steps instead of the problem.

The engine works by leveraging LLMs' own shortcomings — i.e. "recency bias" — by providing "just in time" instructions. By making the context fly blind to the next instructions, and using just-in-time loading, we can reorient the session, filter, and reteach where necessary, in step. This is done via `charter` and `steps`.

The engine ships as an MCP server and comes preloaded with battle-hardened workflows that cover the SDLC end to end. Every step produces documentation with no process machinery in it — only how the product changed — written to an [OKF](https://github.com/open-knowledge-format/open-knowledge-format) bundle — open knowledge format — served over a BM25-style index, and the steps that need it read from there. The engine also ships compilation workflows that turn ADR records into an OKF 0.2-compliant knowledge graph.

## Requirements

- Node.js 20 or later.

## Quick start

```sh
npx -y @quantm.io/loop@latest --install
```

Installs the MCP server, the `qtm` skill, and the `flywheel` agent for the agents it finds.

`--project` configures the current repository instead of your user directory. `--dry-run` prints the plan without writing. `--force` overwrites a conflicting file.

## Create a workflow

The `qtm` skill ships with the install. Invoke it:

```text
/qtm core workflow {what you want}
```

Quantm interviews you about the job, one question at a time, redraws the whole picture after every answer, and writes the loop only after you approve the picture: the charter, one page per step, and a lint pass.

## Refine a workflow

Corrections to an authored loop land the same way:

```text
/qtm core refine workflow {the corrections}
```

Each correction is an add, a remove, or a refine. Untouched pages stay byte-identical, and the lint runs again on the changed surfaces.

## Run a loop

```text
/qtm {request}
```

The skill meets the request where it is: judgment maps the words to a loop, a routine, a step, or the writer. `bootstrap` and `refine` are legacy names; judgment absorbs them.

- A step request: the loop's charter loads first, then the step page. One step runs, and the skill stops. A step never loads alone.
- A whole loop: the loop's charter declares `kind`. `inline` flies here in the session; `agent` — absent `kind` is `agent` — dispatches to flywheel with the loop name and the request unchanged.

## Shipped loops

| Workflow | Routines                                                                                              |
| -------- | ----------------------------------------------------------------------------------------------------- |
| `core`   | `workflow` — the writing loop: `spec`, `charter`, `step`, `lint` — and `refine`                        |
| `lean`   | `code` — code changes on minimal surface area                                                          |
| `bugfix` | one diagnosis flow: `record`, `trace`, `reproduce`, `diagnose`, `write`, and `format`                  |
| `lab`    | one worker flow: `observe`, `transform`, `report`                                                      |
| `okf`    | `classify`, `compiler`, `concepts`, `distill`, `domains`, `indexer`, `lint`, `specs`                   |

Call a workflow with `leap({ name: "core", routine: "workflow", step: "lint" })`. Add `step` to read one step of it.

## Connect

Supported agents: OpenCode, Claude Code, Cursor.

`--install` writes the right file for each. These are the manual equivalents.

### OpenCode

`opencode.json`:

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

### Claude Code

`.mcp.json` in the project, or `~/.claude.json` for the user:

```json
{
  "mcpServers": {
    "quantm": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@quantm.io/loop"]
    }
  }
}
```

### Cursor

`.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "quantm": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@quantm.io/loop"]
    }
  }
}
```

## Knowledge layout

The engine reads two trees. Both locations are configurable.

### OKF bundle

A directory of markdown files with YAML frontmatter. `type` is the only required field. `index.md` and `log.md` are reserved names at every level. A concept id is the file path within the bundle minus `.md`, for example `domains/auth`.

### ADR records

Claim-named folders and documents:

```text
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

| Key                   | Default      | Meaning                                     |
| --------------------- | ------------ | ------------------------------------------- |
| `okf.path`            | `.okfs`      | OKF bundle root                             |
| `adrs.path`           | `docs`       | records root                                |
| `adrs.claim.source`   | `filesystem` | claim store; only `filesystem` is supported |
| `...padding.strategy` | `calendar`   | `serial` or `calendar`                      |
| `...padding.record`   | `2`          | sequence width for record names             |
| `...padding.doc`      | `2`          | sequence width for document names           |

A bad file never stops the server. Malformed TOML, an invalid value, or an unknown `source` or `strategy` writes a warning to stderr and falls back to the default. Unknown keys are ignored.

## Templates and skills

Template roots resolve in order:

1. `<project>/.agents/quantm`
2. `~/.agents/quantm`
3. the bundled templates in this package

The first root that lists a template entry owns it. Skills ship in `skills/` and load at startup.

## License

MIT. See [LICENSE](./LICENSE).
