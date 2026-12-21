# @quantm.io/loop

Quantm is an agentic workflow engine delivered as an MCP server. Agents drift in long sessions because instructions arrive all at once; Quantm hides future steps and feeds them one at a time.

Five failure modes it targets:

- **Cold starts.** Every new session rebuilds context from scratch.
- **Lossy compaction.** Compaction follows generic harness rules, not what the job needs, so load-bearing facts drop.
- **Context rot.** The longer a session runs, the more noise it holds; the agent drifts off task, then hallucinates.
- **Context gravity.** LLMs don't know when to stop. Output grows, and the growth feeds the rot downstream.
- **Prompt gaming.** Given a long step-by-step prompt, agents skip ahead, rush, and optimize for completing steps instead of solving the problem.

The engine works by leveraging LLMs' own shortcomings — i.e. "recency bias" — by providing "just in time" instructions. By making the context fly blind to the next instructions, and using just-in-time loading, we can reorient the session, filter, and reteach where necessary, in step. This is done via `charter` and `steps`.

Fly one loop and watch the checklist catch what your upfront prompt would have dropped.

## Shipped Workflows

Quantm ships preloaded with workflows:

- **Clean product memory.** Every step records only how the product changed, stripped of process machinery, into ADR records. Later steps query only what they need over a BM25-style index.
- **OKF compilation.** A separate compiler turns those records into an [Open Knowledge Format (OKF)](https://github.com/open-knowledge-format/open-knowledge-format) knowledge graph. Compilation needs a human: you sign off and classify, because the knowledge graph exists for you to better arrange.
- **OKF backed SDLC.** Every workflow grounds its changes in the product knowledge and the conventions your team already works with.
- **Write your own.** A workflow creator loop interviews you and writes new workflows end to end: the charter, one page per step, and a lint pass.

| Workflow | Routines                                                                                                                                             |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `adrs`   | `from-context` — summarize the context on a given lens                                                                                               |
| `core`   | `workflow` — the writing loop: `spec`, `charter`, `step`, `lint` — and `refine`                                                                      |
| `lean`   | `code` — code changes on minimal surface area — and `bugfix` — one diagnosis flow: `record`, `trace`, `reproduce`, `diagnose`, `write`, and `format` |
| `lab`    | one worker flow: `observe`, `transform`, `report`                                                                                                    |
| `okf`    | `classify`, `compiler`, `concepts`, `distill`, `domains`, `indexer`, `lint`, `specs`                                                                 |

Call a workflow with `leap({ name: "core", routine: "workflow", step: "lint" })`. Add `step` to read one step of it.

## Requirements

- Node.js 20.19 or later.

## Quick start

```sh
npx -y @quantm.io/loop@latest --install
```

The installer asks which agents to install for and whether it serves every project or only this one, then writes. Files you changed yourself are skipped and reported; `qtm setup` owns updates and conflict resolution. It needs a terminal — piped or containerized runs exit with a message instead of installing.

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

## Writing discipline

The writing loop interviews you, redraws the picture after every answer, and writes the pages only on approval. The pages it writes follow hard rules:

- A step takes one word. Internal work never earns a step; prose on the step page carries the explanation.
- Artifacts you supply are kept verbatim. Context wraps them; nothing replaces them.
- The charter carries `identity` (the hat), `forbidden` (the acts never taken), `mission` (the goal in your words), and the `<workflow>` block. Knowledge arrives at its step: the description never leaks the concerns of later steps.
- A lint pass checks shape, not just existence, and reruns on every refine.

The same rules ship as the `instruct` skill and apply to every loop the engine flies.

## Connect

Supported agents: OpenCode, Claude Code, Cursor.

The installer is interactive. These are the manual equivalents.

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
├── 261210-01-control-grammar/
│   ├── 01-spec.md
│   └── 02-plan.md
└── 261210-02-custom-config/
    └── 01-brief.md
```

The record name is `<date>-<sequence>-<slug>` under the calendar strategy, or `<sequence>-<slug>` under the serial strategy. A document inside a record is `<sequence>-<slug>`.

## Configuration

The engine reads `quantm.toml` from the project root — the nearest ancestor carrying `.agents/quantm/`, or the working directory when none exists — then `config.toml` from `~/.config/quantm/`. Project keys win over user keys. Relative paths resolve from the project root or from `$HOME` for the user file.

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
