---
title: Unified Prompts and OS Projection
description: Proposal to put all prompt templates in one prompts root and share one OS across flywheel, inline, and bootstrap
---

# Unified Prompts and OS Projection

## Summary

All prompt files move into one directory tree: `prompts/`. The tree has three surfaces (`workflows/`, `skills/`, `agents/`) and one fragment directory (`_os/`). The project home, the user home, and the framework home have the same shape. The system renders each surface at the point of use. The skill catalog uses the MCP skills extension's own registration path.

## Problem

### Three prompt directories

Prompt files are in three directories: `templates/`, `agents/defs/`, and `skills/`. Each directory has a separate build rule and a separate loader.

| Directory | Content | Render point |
| --- | --- | --- |
| `templates/` | Workflow charters and steps | Runtime, with nunjucks parameters |
| `agents/defs/` | Agent definitions | Install, one file for each harness |
| `skills/` | Skill entrypoints and references | No render. The system copies static text. |

The three directories do not have a common root. One directory cannot include a file from another directory. A text that two directories need must exist two times. Two copies can become different. A difference is a defect.

### Three consumers need one OS

The OS is the cockpit text and the leap discipline. At this time the OS is in the flywheel agent definition only. Three consumers need parts of it.

| Consumer | Where it runs | OS parts |
| --- | --- | --- |
| `flywheel` agent | Dedicated subagent | Identity, mission workflow, grammar, flight, tools, sub-agent handoff, comms |
| `inline` reference | Caller session | Grammar, flight, tools, comms. No identity. No handoff. |
| `bootstrap` reference | Authoring interview | Grammar and page shape. No runtime tool rules. |

A copy for each consumer causes the same defect as the three directories.

### The extension defines skill references, not a file-load instruction

The MCP skills extension defines references as part of the skill. A client resolves a relative reference against the skill root, as a filesystem path resolves. A server can also declare `directoryRead` to list a directory such as `references/`.

A standalone OS file outside the skill is different. The skill must tell the reader to load a path. That instruction can be skipped in a long prompt. The file is also outside the skill root, so a client has no rule for it.

### A build render step adds work

One alternative renders the agent and skill files in the build. This alternative adds a render target, a render script, and separate rules for source and output. It also adds cache rules and tests. The render produces five files.

## Proposal

### One prompt home

Proposed: All prompt trees move under `prompts/`. The framework build copies `prompts/` as one asset tree to `dist/prompts/`.

```text
prompts/
├── _os/            # Shared OS fragments. Not published.
├── agents/         # Harness-specific agent templates
├── skills/         # Skill entrypoints and references
└── workflows/      # Workflow charters and steps
    └── _partials/  # Shared workflow includes. Not published.
```

The tree sets one boundary for framework assets and user overrides. Root precedence uses one directory shape for the project, the user, and the framework.

### Home shape

A home is a directory that holds prompts. The three homes have the same shape.

```text
<home>/
├── workflows/
│   └── _partials/
├── skills/
├── agents/
└── _os/
```

| Home | Path | State at this time |
| --- | --- | --- |
| Project | `<root>/.agents/quantm/` | Has `workflows/` and `config.toml` |
| User | `~/.agents/quantm/` | Has `workflows/` |
| Framework | `<package>/prompts/` | New. Replaces four directories. |

The harness-native skill directories are different. OpenCode reads `.agents/skills`. Claude reads `.claude/skills`. This proposal keeps both.

Boundary: The system builds one rendered skill record. The MCP catalog serves the record. `--install` writes the same record to each harness that needs a filesystem copy. The bytes are identical on both paths.

### Surface resolution

A surface is one prompt category that the runtime looks up by name. The surfaces are `workflows`, `skills`, and `agents`.

```ts
type Surface = 'workflows' | 'skills' | 'agents';

/** Project, then user, then framework. The first home wins. */
export const homes = (o?: { cwd?: string; home?: string }): string[];

/** `<home>/<surface>`. A missing directory falls out of the list. */
export const roots = (surface: Surface, o?: { cwd?: string; home?: string }): string[];

export const FRAMEWORK = join(__dirname, '../../prompts');
```

Each surface has its own root. `loops` and `leap` resolve only against `roots('workflows')`. A skill, an agent, or a fragment is never an address.

### Workflow surface

`loops` lists the workflow surface, and nothing else. The walk starts at `<home>/workflows`. The existing `_` rule skips `_partials` at each depth.

This removes the `workflows` prefix from the address shape. `compose` returns `[name, ..., 'charter']`. `invert` drops its `root !== 'workflows'` branch. `leap({path})` addresses a page relative to the workflow surface.

A page under `skills/` or `agents/` is not reachable through `leap`. The boundary is the root, not a name check.

### Shadowing

`list()` gives an address to the first home that defines it. Skills and agents use the same rule by name. The first home that defines `skills/qtm` owns `skills/qtm`.

The system renders through one nunjucks environment. The environment has all homes as roots, in precedence order. An include therefore falls through to the framework home when the page came from the project home. This property makes an override useful. Without it, an override must copy each fragment.

### Render contract

The system renders at the point of use. One function serves all surfaces.

```ts
const env = renderer(homes());
export const render = (path: string): string => env.render(path);
```

| Surface | Call site | Output | Source path |
| --- | --- | --- | --- |
| Agents | `--install` | `flywheel.md` for each harness | `agents/flywheel/<harness>.njk` |
| Skills | Record build at startup and at install | An in-memory record of `.md` text | `skills/<name>/**` |
| Workflows | `leap` | A page with parameters | `workflows/**` |

Rule: `.md` is literal text. `.njk` is a template. One artifact has one extension. A folder that has both `inline.md` and `inline.njk` is an error. A spec checks the real tree.

nunjucks is necessary at runtime in all cases. `leap` needs parameters and `{% raw %}`. The skill record build also uses nunjucks. This proposal adds no build render step.

### Render sequence

`run.ts` must render all action texts before the first write.

At this time `skill(...)` runs before `plan(...)`. `flywheel(action.harness)` runs inside `apply(...)`. A template error in the agent can therefore stop the install after some writes. The fix: render the agent texts with the skill record, pass both through the plan, and start the writes after all renders succeed. A missing include then causes zero writes.

### Skill registration

The system does not implement any skill protocol method. It does not implement `skills/list`, `skills/get`, `resources/read`, digests, or directory listing. The MCP skills extension owns these.

The system supplies one rendered record and uses the registration path that the SDK already provides:

```ts
import { memorySkillFiles } from '@modelcontextprotocol/server/ext/skills';
import { SkillsExtension } from '@modelcontextprotocol/server/ext/skills';

const record = skillRecord('qtm', homes());     // { 'qtm/SKILL.md': text, 'qtm/references/inline.md': text, ... }
const skills = await SkillsExtension.load(memorySkillFiles(record));
skills.attach(server);
```

`memorySkillFiles` is the SDK's in-memory adapter. `SkillsExtension.load` builds the catalog, the entries, the digests, and the frontmatter checks. The catalog lists and serves only `.md` keys, so a `.njk` name cannot reach a client. The catalog also provides `directoryRead`, so a client can list `references/`.

Render determinism is a requirement. The digest covers the rendered bytes. A render that depends on time or the environment would change the digest between the build and the read. The framework templates use no such input.

### Harness capability

Skill delivery and tool access are separate.

| Harness | Reference resolution | Skill delivery |
| --- | --- | --- |
| Claude | Native support for the extension and relative references | The MCP catalog |
| OpenCode | No native support | `--install` writes the full record to `.agents/skills/qtm` |
| Cursor | No native support | `--install` writes the full record to `.agents/skills/qtm` |

Where the harness has native support, the catalog is sufficient. Where it does not, `--install` writes every file of the record, references included, so the harness loader can resolve them.

### OS projection

The OS is four fragments. A fragment is a file that the system includes and does not publish.

| File | Content | Invariant |
| --- | --- | --- |
| `_os/grammar.njk` | `step`, `condition`, `cycle`, and their attributes | Declarative. No `leap`. No `halt`. No pilot rule. |
| `_os/pilot.njk` | Flight, weapons, comms, glossary | No identity. No sub-agent handoff. Comms is the last section and stays plain. |
| `_os/flywheel.njk` | Identity, mission workflow, forbidden, sub-agents | Flywheel only. |
| `_os/pages.njk` | Charter and step shape, `description`, position of control vocabulary | Authoring only. |

| Consumer | Fragments |
| --- | --- |
| `agents/flywheel/{opencode,claude,cursor}.njk` | grammar, pilot, flywheel |
| `skills/qtm/references/inline.njk` | grammar, pilot |
| `skills/qtm/references/bootstrap.njk` | grammar, pages |

Choice: `grammar` has no runtime tool name. `bootstrap` needs the loop vocabulary. `bootstrap` must not receive runtime execution rules. The authoring interview and the runtime are different contexts.

Choice: `inline` does not receive identity or sub-agent handoff. `inline` runs in the caller session. Identity text competes with the host agent role. The `inline` file starts with two lines: the loop runs in this session, and the system does not launch `flywheel`.

### Workflow partials

`_partials/` is for workflows only. Include paths are relative to the workflow surface, for example `{% include '_partials/table.njk' %}`. A project partial replaces a framework partial with the same path. The directory can be absent until a workflow needs it.

The workflow renderer has the workflow surfaces as roots. A workflow cannot include `_os/`: the path is outside every root. This is the boundary rule, not a style rule.

### Skill routing

The skill classifies the request one time. The branch line names the reference with a relative path, so the host resolves it against the skill root.

- A request that names `bootstrap`, or asks for a new workflow, reads `references/bootstrap.md`.
- Any other request calls `loops` and uses the top match.
- No match: the skill reports that no loop matches and asks. It does not invent a loop.
- `kind: inline`: the skill reads `references/inline.md`, calls `leap`, and flies the loop in this session.
- `kind: agent`: the skill reads `references/agent.md` and sends the request and the loop name to `flywheel` without changes.

### Inline without leap

`inline` needs the `leap` tool in the current session. Some harnesses limit the MCP tools to the `flywheel` agent. The main session can read the skill but cannot call `leap`. The skill must state the result: where `leap` is unavailable, the skill sends the loop to `flywheel` and reports this action. Without this rule, `kind: inline` produces an agent that looks for a tool that it does not have.
