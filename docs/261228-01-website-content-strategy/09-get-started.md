# Get started

Install Quantm, wire your repo, and fly your first workflow in under two minutes.

Works with OpenCode, Claude Code, and Cursor.

## Install

```sh
npx -y @quantm.io/loop@latest --install
```

The interactive installer asks which agent harness you use and whether to install for this project or globally across your machine. It installs the MCP server entry, the `qtm` skill, the agent template, and the shipped workflows.

Once installed, run setup inside your agent to wire your repository guide (`AGENTS.md` or `CLAUDE.md`):

```text
/qtm setup
```

`/qtm setup` also handles future workflow updates without overwriting files you edited yourself.

## Launch a workflow

Invoke `/qtm` with what you want done — in plain English or by workflow name:

```text
/qtm {request}
```

Examples:

- `/qtm fix the failing date parser` — matches the right workflow and runs it.
- `/qtm lean code add a rate limit check` — targets a specific workflow and routine.
- `/qtm lean code sanity` — runs a single step (loads the charter and that step, then stops).

Workflows run either inline (inside your current conversation) or as a dedicated agent (dispatched to `flywheel` so it runs cleanly on its own).

## Create a new workflow

Turn any repeatable job into a step-gated workflow — no code or config syntax required:

```text
/qtm workflow {describe the job}
```

How it works:

1. Walk through one real run: Quantm asks about the last time you did the job, one question at a time, in your own words.
2. Watch the picture update: after every answer, it redraws the whole workflow as a flowchart showing steps, branches, repeats, and stops.
3. Approve, then write: nothing is written until you say yes. Once approved, it confirms where the workflow lives (project or global), whether it runs inline or as an agent, and writes the charter, one file per step, and runs a lint pass.

## Refine an existing workflow

Change a workflow as your process evolves:

```text
/qtm refine {workflow} {what to change}
```

Quantm loads the existing workflow, shows its current diagram, and walks through every addition, removal, or adjustment one question at a time. Once you approve the updated diagram, only the changed pages are rewritten — untouched steps stay byte-identical — and lint reruns on what changed.

## Learn workflows from your sessions

Already repeating the same prompts across conversations? Let Quantm mine your sessions for you:

```text
/qtm learn
```

How it works:

1. Find repeats: reads your sessions and surfaces the jobs you keep doing over and over.
2. Pick what to keep: names each repeat in your words and lets you pick all, some, or none.
3. Interview and write, one at a time: walks through each pick with the same diagram-and-approval interview as `/qtm workflow`, writing one workflow before moving to the next.

## Manual MCP configuration

Prefer to wire the MCP server yourself? Add this to your harness config.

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

### Claude Code and Cursor

`.mcp.json`, `~/.claude.json`, or `.cursor/mcp.json`:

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

## References

- `.agents/skills/qtm/references/setup.md` — repository guide wiring and workflow updates
- `.agents/skills/qtm/references/workflow.md` — workflow interview and authoring flow
- `.agents/skills/qtm/references/refine.md` — workflow refinement flow
- `.agents/skills/qtm/references/learn.md` — session-mining flow
- `apps/loop/README.md` — manual MCP configuration snippets
