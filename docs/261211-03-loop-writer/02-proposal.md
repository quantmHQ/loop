---
title: Unified Prompts and OS Projection
description: Proposal to put all prompt templates in one prompts root and share one OS across flywheel, inline, and bootstrap
---

# Unified Prompts and OS Projection

## Summary

All prompt files move into one directory root: `prompts/`. It holds three surfaces (`workflows/`, `skills/`, `agents/`) and one fragment directory, `_os/`. The framework home gains this root; the project and user homes keep `workflows/` only. One nunjucks environment, rooted at the homes, renders every surface at the point of use. The skill catalog is served through the MCP skills extension's registration path, with the existing `quantm` namespace and the existing `instruct` and `qtm` skills.

## Problem

### Three prompt directories

Prompt files are in three directories: `templates/`, `agents/defs/`, and `skills/`. Each has its own build rule and loader, and no shared prompt root, so one cannot include a file from another. A text that two of them need exists twice. Two copies can diverge, and a divergence is a defect.

### Three surfaces need one OS

The OS is the cockpit text and the leap discipline. Today it exists only inside the flywheel agent definition. Three consumers need parts of it.

| Consumer              | Where it runs       | OS parts                                                                     |
| --------------------- | ------------------- | ---------------------------------------------------------------------------- |
| `flywheel` agent      | Dedicated subagent  | Identity, mission workflow, grammar, flight, tools, sub-agent handoff, comms |
| `inline` reference    | Caller session      | Grammar, flight, tools, comms. No identity. No handoff.                      |
| `bootstrap` reference | Authoring interview | Grammar and page shape. No runtime rules                                     |

A copy per consumer reproduces the three-directory defect.

### The extension resolves references; it does not compose them

The MCP skills extension defines a skill as a folder, addressed by the URI of its `SKILL.md`. A client resolves a relative reference against the skill root. A server may declare `directoryRead` to list a directory such as `references/`.

So a reference must be a file inside the skill, and its bytes are served as they are stored. That is the constraint the design must satisfy: the composed OS text has to be inside the published reference before the client sees it. Pointing the reader at an external file is a load instruction the client has no rule to follow, and the reader can skip it.

### A build render step adds work

Rendering agents and skills during the build adds a target, a script, separate source and output rules, cache rules, and tests, to produce five files. `nx build` must already yield a complete `dist` in one target, because `preVersionCommand` runs it. The added step buys nothing over rendering at use.

## Proposal

### One prompt root

All prompt trees move under `src/prompts/`. The build copies them as one asset tree to `dist/prompts/`.

```text
prompts/
├── _os/         # Charter fragments. Included, never published.
├── agents/      # Harness-specific agent templates
├── skills/      # Skill entrypoints and references
└── workflows/   # Workflow charters and steps
```

`_os/` is the only new directory. It exists because three surfaces share charter fragments.

### Homes

A home is a directory the runtime searches. The list and its order do not change; `prompts/` joins it as the framework home.

| Home      | Path                     | Carries                                    |
| --------- | ------------------------ | ------------------------------------------ |
| Project   | `<root>/.agents/quantm/` | `workflows/`, `config.toml`                |
| User      | `~/.agents/quantm/`      | `workflows/`                               |
| Framework | `<package>/prompts/`     | `workflows/`, `skills/`, `agents/`, `_os/` |

Project and user homes carry workflows, because that is what a user authors. The skill and agent surfaces belong to the framework. The harness-native skill directories are separate and unchanged: OpenCode reads `.agents/skills`, Claude reads `.claude/skills`.

### Resolution stays as it is

`homes()` returns the home directories. Addresses keep the `workflows` prefix. `compose`, `invert`, `leap({ path })`, and the extension priority in `addresses.ts` are untouched. The move adds a directory to the search list; it does not change how a page is addressed, ranked, or rendered.

One rule is needed because `loops` walks the homes and would now see the other surfaces.

```ts
if (segments.length === 0 && (e.name === 'agents' || e.name === 'skills')) continue;
```

The walk already skips entries starting with `_`, at each depth, so `_os/` needs no rule.

### Rendering

One environment, rooted at the homes in precedence order.

```ts
const env = renderer(homes());
```

Bare includes resolve across roots, so a workflow in the project home can include a framework fragment, and a project workflow stays small. Includes are not a new feature and need no directory of their own; a workflow includes whatever nunjucks can resolve, exactly as today.

| Surface   | Call site                               | Source                          |
| --------- | --------------------------------------- | ------------------------------- |
| Agents    | `--install`                             | `agents/flywheel/<harness>.njk` |
| Skills    | Record build, at startup and at install | `skills/<name>/**`              |
| Workflows | `leap`                                  | `workflows/**`                  |

All three prompt extensions are nunjucks sources; `.qtm` is the native one and `.md` the familiar one. Their resolution order is the existing one and is out of scope here. Editing a home does not reach a harness copy until the next `--install`; the installed bytes and the served bytes are identical at install time.

### Skill record

The server does not implement `skills/list`, `skills/get`, `resources/read`, digests, or directory listing. The extension owns them.

The server builds one record and hands it to the SDK. The record is the skill folder with every file rendered through the environment, keyed as `qtm/SKILL.md`, `qtm/references/inline.md`, `instruct/SKILL.md`. Names and the `quantm` namespace are unchanged. `.md` is the name for a published reference; `_os` fragments are `.njk` and never enter the record.

```ts
const record = skillRecord(homes()); // render pass over skills/**
const skills = await SkillsExtension.load(memorySkillFiles(record), { prefix: 'quantm' });
```

`SkillsExtension.load` builds the catalog, entries, digests, and frontmatter checks. The catalog serves every file it is given, so the record is the filter: a fragment cannot reach a client because it is not a key. Render determinism matters because the digest covers the rendered bytes; the templates read no time and no environment.

### Install

`--install` writes the same record to the harness path, at the same names, so a harness without extension support resolves references from the filesystem exactly as a client resolves them from the catalog. One record, two delivery paths, identical bytes.

At present `plan()` renders the agent for the state check and `run.ts` renders it again to write. Both renders move before the first write, so a template error yields zero writes instead of a partial install.

### Harness capability

Skill delivery and tool access are separate.

| Harness  | Skill delivery                                                                          | Runtime tools in the main session |
| -------- | --------------------------------------------------------------------------------------- | --------------------------------- |
| Claude   | Installed copy at `.claude/skills/qtm`; the catalog exists where the server is attached | Neither `loops` nor `leap`        |
| OpenCode | `--install` writes the record to `.agents/skills/qtm`                                   | `loops` and `leap`                |
| Cursor   | `--install` writes the record to `.agents/skills/qtm`                                   | `loops` and `leap`                |

On Claude the server is scoped to the `flywheel` agent, so the main session can read the skill but cannot classify. Routing must state this: where `loops` is unavailable, the skill forwards the request to `flywheel` and reports that it did. Without that rule, `kind: inline` produces an agent looking for a tool it does not have.

### OS projection

Four fragments, each a unit one surface can take or leave.

| File               | Content                                                                         | Invariant                                            |
| ------------------ | ------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `_os/grammar.njk`  | `step`, `condition`, `cycle`, and the levers: `name`, `order`, `inline`, `halt` | Declarative. No tool names. No pilot rule            |
| `_os/pilot.njk`    | Flight, weapons, comms, glossary                                                | No identity. No sub-agent handoff. Comms last, plain |
| `_os/flywheel.njk` | Identity, mission workflow, forbidden, sub-agents                               | Flywheel only                                        |
| `_os/pages.njk`    | Charter and step shape, `description`, where control vocabulary sits            | Authoring only                                       |

| Consumer                                       | Fragments                |
| ---------------------------------------------- | ------------------------ |
| `agents/flywheel/{opencode,claude,cursor}.njk` | grammar, pilot, flywheel |
| `skills/qtm/references/inline.md`              | grammar, pilot           |
| `skills/qtm/references/bootstrap.md`           | grammar, pages           |

The grammar holds the full control vocabulary, `halt` included: a loop author must be able to end a loop early, and the control-grammar spec omits nothing. It holds no tool name, so bootstrap can teach the shape without teaching the runtime.

`inline` omits identity and handoff because it runs in the caller's session, where the host agent already has a role and no subagent will be launched. Its first two lines say so.

Flights, weapons, comms, and glossary stay one fragment. They are one voice: the pilot's. Splitting them creates a matrix nobody asked for.

### Skill routing

The skill classifies once.

- A request naming `bootstrap`, or asking for a new workflow, reads `references/bootstrap.md`.
- Otherwise it calls `loops` and takes the top match.
- No match: the skill says so and asks. It does not invent a loop.
- `kind: inline`: read `references/inline.md`, call `leap`, fly the loop here.
- `kind: agent`: read `references/agent.md`, send the request and loop name to `flywheel` unchanged.
