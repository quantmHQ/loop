---
title: Unified Prompts and OS Projection
description: Proposal to put all prompt templates in one prompts root and share one OS across flywheel, inline, and bootstrap
---

# Unified Prompts and OS Projection

## Problems

### Scattered Template Trees

Prompt files currently live in three separate trees (`templates/`, `agents/defs/`, and `skills/`). Each tree has its own build rule and loader:

- Workflows live in `templates/` and render at runtime with `nunjucks` and parameters.
- Agent definitions live in `agents/defs/` and render per harness during `--install`.
- Skills and references live in `skills/` and copy as static files with no template includes.

Because these three trees do not share a root, one tree cannot include fragments from another.

### Three Consumers Need Different Parts of One OS

[01-brief.md](file:///Users/ysf/Work/quantm/quantm/docs/20261211-03-loop-writer/01-brief.md) identifies three consumers that need the operating system, which currently lives only inside the `flywheel` agent definition:

| Consumer | Where it runs | What it needs from the OS |
| :--- | :--- | :--- |
| `flywheel` agent | Dedicated subagent | Pilot identity, mission workflow, cockpit grammar and flight rules, tools, subagent handoff, comms |
| `inline` reference | Caller's main session | Cockpit grammar and flight rules, tools, comms, without pilot identity or subagent handoff |
| `bootstrap` reference | Authoring interview | Construct grammar (`step`, `condition`, `cycle`) and page shape, without runtime tool rules (`leap`, `halt`) |

Copying the OS text into three files causes drift when one copy changes.

### Runtime OS-Load Instructions Add Latency and Risk

One alternative is to keep the OS in one standalone file and tell `inline` and `bootstrap` to read it before they act. That avoids template rendering for skills, but pushes three costs onto the end user:

- Every `/qtm` run pays an extra file read turn before work starts.
- An instruction to read another file first can be skipped under a long prompt, which breaks the rule that a charter is never read without the OS.
- Not every harness gives the main session access to the MCP server (Claude Code scopes the MCP server to the `flywheel` agent), so OS loading cannot rely on an MCP tool call.

### Pre-Compile Build Pipelines Add Developer Overhead

Adding a separate pre-compile build step, a custom render script, and split source-vs-output rules to render five static files adds complexity to builds, cache rules, and tests.

## Proposed Solution

### One `prompts/` Root

Proposed: Put all prompt trees under one `prompts/` directory that matches the layout of `.agents/quantm/`:

```text
prompts/
├── _os/            # Shared OS fragments (not indexed as loops)
├── _partials/      # Shared workflow partials (not indexed as loops)
├── agents/         # Harness-specific agent templates
├── skills/         # Skill entrypoints and references
└── workflows/      # Dynamic workflow charters and steps
```

This sets one boundary for framework assets and user overrides:

- Root precedence (`project/.agents/quantm/`, `~/.agents/quantm/`, and framework `prompts/`) uses one directory shape.
- The build copies `prompts/` as one asset tree.
- Directories prefixed with `_` (`_os/`, `_partials/`) hold shared includes and stay out of loop discovery, while `agents/` and `skills/` are excluded from `loops` and `leap` indexing.

### Projected OS Fragments

Proposed: Split the OS into cohesive fragments under `_os/` by consumer need:

```mermaid
flowchart LR
    subgraph OS["_os/ (shared source)"]
        GR["grammar (construct rules)"]
        PL["pilot (flight, weapons, comms, glossary)"]
        FW["flywheel (identity, mission, sub-agents)"]
        PG["pages (charter and step shape)"]
    end

    GR --> AGENT["agents/flywheel/*.njk"]
    PL --> AGENT
    FW --> AGENT

    GR --> INLINE["skills/qtm/references/inline.njk"]
    PL --> INLINE

    GR --> BOOT["skills/qtm/references/bootstrap.njk"]
    PG --> BOOT
```

Choice: Keep `grammar` declarative with no runtime tool names (`leap`, `halt`). `bootstrap` gets the exact loop vocabulary without leaking runtime execution rules into the authoring interview.

Choice: Keep `flywheel` identity and subagent handoff out of `inline`. `inline` runs in the caller's main session and gets only the operational rules it needs to fly a loop locally.

### Boundary-Time Rendering

Proposed: Render each tree at the boundary that uses it, against the same `prompts/` root:

| Surface | When it renders | Output |
| :--- | :--- | :--- |
| `agents/` | `--install` | Rendered `.md` agent file per harness |
| `skills/` | `--install` (and skill loading) | Rendered `.md` skill files (`SKILL.md` and `references/*.md`) |
| `workflows/` | Runtime (`leap`) | Rendered pages with `{params}` and `{% raw %}` |

`nunjucks` is already a runtime dependency for `leap`. Using it at `--install` for `agents/` and `skills/` removes separate build-time render steps while still writing plain `.md` files to each harness.

Open check: `loadSkills` in the MCP server reads static skill files from disk, so skill loading must either render `.njk` references or confirm that installed `.md` files are the only skill surface clients read.
