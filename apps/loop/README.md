# @quantm.io/loop

An agentic workflow engine that runs toward a goal without babysitting.

Describe a job once. Quantm compiles it into a step-by-step loop. An agent executes one step at a time with scoped instructions and only the context required for that step. Because the agent cannot see upcoming steps, it optimizes for the current step's goal rather than gaming the next prompt.

Quantm also packages internal documentation into an [OKF](https://github.com/open-knowledge-format/open-knowledge-format) bundle backed by a BM25 style ranking, delivering bite-sized context on demand for knowledge-heavy steps.

One engine powers built-in workflows, custom workflows, and the workflow generator itself.

## Requirements

- Node.js 20 or later.

## Quick start

```sh
npx -y @quantm.io/loop@latest --install
```

Installs the MCP server, the `qtm` skill, and the `flywheel` agent for the agents it finds.

`--project` configures the current repository instead of your user directory. `--dry-run` prints the plan without writing. `--force` overwrites a conflicting file.

## Write your first workflow

The `qtm` skill ships with the install. Invoke it:

```text
/qtm bootstrap {what you want}
```

Quantm will help you write the proposal. It interviews you about the job, one question at a time, redraws the whole picture after every answer, and writes the loop only after you approve the picture.

## Take it for a spin

```text
/qtm {workflow appropriate text}
```

The skill finds the loop that fits, says what it does, and flies it: here in the session, or as its own helper when the loop asks for one.

## How it works

- The skill classifies the request once, before any search.
- A request to make, change, or continue a workflow goes to `bootstrap`: interview, picture, approve, then the writing loop writes the charter and one page per step, and lints the result.
- Anything else searches `loops` for a whole loop that fits.
- An inline loop runs in the current session. An agent loop launches `flywheel` with the loop name and the request unchanged.
- The runtime is just in time: the charter is read in full, and each step page only when its step begins. A step page can be as detailed as its work, because it never shares context with the steps around it.
- A workflow lives in `~/.agents/quantm/workflows/<slug>/`, or in `.agents/quantm/workflows/<slug>/` inside a project.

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

## Shipped Workflow

| Workflow    | Routines                                                                              |
| ----------- | ------------------------------------------------------------------------------------- |
| `lab`       | one worker flow: `observe`, `transform`, `report`                                     |
| `okf`       | `classify`, `compiler`, `concepts`, `distill`, `domains`, `indexer`, `lint`, `specs`  |
| `bootstrap` | the writing loop: `spec`, `charter`, `step`, `lint`                                   |
| `bugfix`    | one diagnosis flow: `record`, `trace`, `reproduce`, `diagnose`, `write`, and `format` |

Call a workflow with `leap({ name: "okf", routine: "classify" })`. Add `step` to read one step of it.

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
