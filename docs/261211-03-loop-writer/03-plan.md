---
title: Loop Writer Implementation Plan
description: Ordered plan to unify every prompt under one runtime-rendered root, split the OS into shared fragments, and deliver one skill record to both the catalog and --install
---

# Loop Writer Implementation Plan

## End state

`apps/loop/src/prompts/` is the only prompt source. It carries `workflows/`, `skills/`, `agents/`, and `_os/`. `apps/loop/project.json` copies it to `dist/prompts/` as one asset entry, so `nx build` remains the only dist producer and `preVersionCommand` needs no companion step.

One module, `apps/loop/src/core/prompts.ts`, owns the nunjucks environment and the rendered skill record. `main.ts` builds the record at startup and serves it through `memorySkillFiles`; `install/run.ts` builds the same record and the agent texts before `plan()` computes any action, then writes those exact bytes. All prompt rendering is runtime-edge rendering; the build copies files verbatim.

`roots()` still returns the project, user, and framework homes in that order, with the framework home now `dist/prompts` (`src/prompts` under `@swc/jest`). Addresses keep the `workflows` prefix, extension priority stays `.qtm`, `.md`, `.njk`, and `compose`/`invert` are unchanged. The address walk skips top-level `agents` and `skills` in addition to every `_`-prefixed entry.

## 1. Move the prompt tree and split the OS

### File moves

Move files without changing their contents except where listed below.

| From                                              | To                                                   | Change                                                                                                  |
| ------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `apps/loop/src/templates/workflows/**`            | `apps/loop/src/prompts/workflows/**`                 | Preserve every relative path (`lab/`, `okf/classify/`, `okf/compiler/`, and the rest).                  |
| `apps/loop/src/skills/**`                         | `apps/loop/src/prompts/skills/**`                    | Preserve `qtm/SKILL.md`, `qtm/references/agent.md`, `qtm/references/bootstrap.md`, `instruct/SKILL.md`. |
| `apps/loop/src/agents/defs/flywheel/opencode.njk` | `apps/loop/src/prompts/agents/flywheel/opencode.njk` | Replace `{% include 'body.njk' %}` with the three fragment includes below.                              |
| `apps/loop/src/agents/defs/flywheel/claude.njk`   | `apps/loop/src/prompts/agents/flywheel/claude.njk`   | Same include replacement; keep frontmatter byte-for-byte.                                               |
| `apps/loop/src/agents/defs/flywheel/cursor.njk`   | `apps/loop/src/prompts/agents/flywheel/cursor.njk`   | Same include replacement; keep frontmatter byte-for-byte.                                               |
| `apps/loop/src/agents/defs/flywheel/body.njk`     | deleted after the split                              | Its content lives only in `_os/` fragments.                                                             |

### `_os` fragments

Create these four files under `apps/loop/src/prompts/_os/`. They are include-only: `.njk`, never published, never addressed.

| Fragment           | Takes this section of the old `body.njk`                                                                          | Content                                                                                                                                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `_os/flywheel.njk` | Identity (lines 1–2), `<forbidden>` (11–17), `<mission>` including `<workflow>` (19–49), `<sub-agents>` (105–114) | Identity, forbidden block, mission workflow, sub-agent handoff. No grammar, no weapons.                                                                                                                                                            |
| `_os/grammar.njk`  | `<cockpit>` (51–72)                                                                                               | `step`, `condition`, `cycle`, and the levers `name`, `order`, `inline`, `halt`. Declarative. The `<steps>` bullet currently names `leap`; rewrite it to name the act, because the fragment is shared with `bootstrap`, which has no runtime tools. |
| `_os/pilot.njk`    | Flight discipline (lines 4–9), `<weapons>` (74–103), `<note>` glossary (116–121), `<comms>` (123–126)             | Flight, weapons, glossary, then comms last. No identity, no sub-agent handoff.                                                                                                                                                                     |
| `_os/pages.njk`    | No `body.njk` section                                                                                             | New authoring text: charter and step page shape, `description` on every page, where the grammar's control vocabulary belongs. No runtime tool names.                                                                                               |

`_os/flywheel.njk` is a single unit even though it combines identity, mission, and handoff: all three are flywheel-only. `_os/pilot.njk` stays one voice, so flight, weapons, glossary, and comms are not split further. `_os/pages.njk` is new; it takes nothing from `body.njk` because the old body never carried authoring guidance.

The include order moves two blocks relative to `body.njk`: sub-agent handoff now precedes the cockpit, and flight discipline now follows it. The split cannot preserve the old interleaving, because `inline` must not receive handoff and `flywheel` must not receive flight. Order inside a fragment is unchanged.

Each harness template ends with this include order, using bare names resolved from the home roots:

```njk
{% include '_os/flywheel.njk' %}
{% include '_os/grammar.njk' %}
{% include '_os/pilot.njk' %}
```

### Skill reference updates

| File                                                       | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/loop/src/prompts/skills/qtm/references/inline.md`    | New. First two lines state it runs in the caller's session and has no identity or handoff. Then include `_os/grammar.njk`, include `_os/pilot.njk`, and instruct: call `leap` for the named loop, then fly the steps in this session.                                                                                                                                                                                                                                                            |
| `apps/loop/src/prompts/skills/qtm/references/bootstrap.md` | Keep the Understand, Interview, Draw, and Write sections. Remove the `kind: inline` authoring instruction: kind is routing state, not a page-shape rule. Append `{% include '_os/grammar.njk' %}` and `{% include '_os/pages.njk' %}`. Teach no runtime tool.                                                                                                                                                                                                                                    |
| `apps/loop/src/prompts/skills/qtm/references/agent.md`     | Keep the verbatim-forwarding rules. No OS fragments: the flywheel agent already renders them.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `apps/loop/src/prompts/skills/qtm/SKILL.md`                | Classify once. A request naming `bootstrap` or asking for a new workflow reads `references/bootstrap.md`. Otherwise call `loops`, take the top match, and branch on `kind`: `inline` reads `references/inline.md` then leaps and flies here; `agent` reads `references/agent.md` and sends the request and loop name to `flywheel` unchanged. No match: say so and ask. Add the capability rule: where `loops` is unavailable in the main session, forward to `flywheel` and report that it did. |
| `apps/loop/src/prompts/skills/instruct/SKILL.md`           | Move unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

`inline.md` and `bootstrap.md` publish as `.md`. `_os/*.njk` fragments are never keys in the record.

The repository's `.agents/skills/qtm` symlink points at `apps/loop/src/skills/qtm` and breaks on the move. Repoint it to `apps/loop/src/prompts/skills/qtm`.

## 2. Repoint constants and call sites

| File                                         | Change                                                                                                                                                                                                                                                                                                       |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/loop/project.json`                     | Replace the three asset entries (`templates`, `agents`, `skills`) with one: `{ "input": "apps/loop/src/prompts", "output": "prompts", "glob": "**/*" }`. No other build target or post-build step.                                                                                                           |
| `apps/loop/src/tools/loop/addresses.ts`      | Rename `TEMPLATES` to `PROMPTS` and point it at `join(__dirname, '../../prompts')`. Use `PROMPTS` as the third root. Add `export const homes = roots;` immediately after `roots`; `roots` keeps its current signature, order, and directory check.                                                           |
| `apps/loop/src/main.ts`                      | Remove the `@modelcontextprotocol/server/ext/skills/node` import and `join` usage for skills. Import `memorySkillFiles`, `SkillsExtension` from `@modelcontextprotocol/server/ext/skills`; use `homes()`, `env(roots)`, and `record(nunjucks, roots)` from `src/core/prompts.ts`.                            |
| `apps/loop/src/agents/flywheel.ts`           | Delete; agent rendering moves into `src/core/prompts.ts`.                                                                                                                                                                                                                                                    |
| `apps/loop/src/install/skills.ts`            | Delete; the record moves into `src/core/prompts.ts`.                                                                                                                                                                                                                                                         |
| `apps/loop/src/install/run.ts`               | Remove the `flywheel` and `skill` imports. Use `homes`, `env`, `record`, and `agent` from `src/core/prompts.ts`. Render the record and all three agent texts before `plan()`.                                                                                                                                |
| `apps/loop/src/install/plan.ts`              | Remove the `flywheel` import. Change `Paths.skill` to the harness skills root (`<root>/.agents/skills` or `<root>/.claude/skills`, no trailing `qtm`). Extend `Intent` with `agents: Record<Harness, string>` and `Action` with `text?: string`. `plan` reads the pre-rendered agent text; it never renders. |
| `apps/loop/src/install/args.ts`              | Export `HARNESS` so `run.ts` can render the three agent templates without restating the list.                                                                                                                                                                                                                |
| `apps/loop/src/tools/loop/addresses.spec.ts` | Import and use `PROMPTS` in place of `TEMPLATES`; expected roots become `[local, global, PROMPTS]`.                                                                                                                                                                                                          |
| `apps/loop/src/tools/loop/leap.spec.ts`      | Import and use `PROMPTS`.                                                                                                                                                                                                                                                                                    |
| `apps/loop/src/tools/loop/loops.spec.ts`     | Import and use `PROMPTS`.                                                                                                                                                                                                                                                                                    |

`roots()`/`homes()` continue to return only home directories. They do not return surface directories such as `prompts/skills`.

## 3. Add `src/core/prompts.ts`

Create `apps/loop/src/core/prompts.ts`. It imports `renderer` from `./renderer.js`, `homes` from `../tools/loop/addresses.js`, and `type { Harness }` from `../install/args.js` (type-only, so no runtime cycle).

Exports:

```ts
export const env = (roots: string[] = homes()): Environment;

export const record = (env: Environment, roots: string[] = homes()): Record<string, string>;

export const agent = (env: Environment, harness: Harness): string;
```

Names are intentional and follow the workspace rules: one-word lowercase exports, one-word parameters, `UPPER_SNAKE_CASE` for `PROMPTS` and `HARNESS`, and `PascalCase` only for types.

`env` returns `renderer(roots)`; no filters, no `noCache` change, no extra globals.

`record` walks `<root>/skills/**` for each root in order. For every regular file, it renders `skills/<relative-path>` through `env` and stores the result under `<skill>/<relative-path>`, with POSIX separators: `qtm/SKILL.md`, `qtm/references/inline.md`, `instruct/SKILL.md`. It skips a key already contributed by an earlier root, so root precedence matches address resolution. It does not walk `agents/`, `_os/`, or `workflows/`; therefore no fragment and no agent template can become a record key. The walk uses `readdirSync(..., { recursive: true, withFileTypes: true })` and ignores non-files.

`agent` returns `env.render(\`agents/flywheel/${harness}.njk\`)`. The template name is rooted at the homes; includes resolve from the same roots.

The module renders only. It reads no clock, environment variable, or network, so repeated calls produce identical bytes and the catalog digest is stable.

## 4. Wire the render pass

### Startup

In `apps/loop/src/main.ts`:

```ts
const roots = homes();
const nunjucks = env(roots);
const files = record(nunjucks, roots);
const skills = await SkillsExtension.load(memorySkillFiles(files), { prefix: 'quantm' });
```

`files` replaces the filesystem `skills/` load. `SkillsExtension.load` builds the catalog from exactly these keys; `attach(server)` is unchanged. `leap` receives `nunjucks` and the same roots.

### Install

In `apps/loop/src/install/run.ts`, after the harness and scope selection and before `plan()`:

```ts
const roots = homes();
const nunjucks = env(roots);
const files = record(nunjucks, roots);
const agents = {
  opencode: agent(nunjucks, 'opencode'),
  claude: agent(nunjucks, 'claude'),
  cursor: agent(nunjucks, 'cursor'),
};
const intent: Intent = { harnesses: list, scope, sources, agents };
const actions = plan(intent, spot, files);
```

A template error in the record or any agent render throws before the first `put`, so the install writes nothing. `plan()` receives text, not renderers.

In `apps/loop/src/install/plan.ts`:

- `paths()` points `skill` at `<root>/.agents/skills` for OpenCode and Cursor, and `<root>/.claude/skills` for Claude.
- For an agent action, `plan` passes `intent.agents[harness]` into the action's `text` and uses that text for `check()`.
- For a skill action, `folder()` checks `join(directory, name)` for every record key. Because the key starts with `qtm/` or `instruct/`, the installed layout is `<harness-skills>/qtm/...` and `<harness-skills>/instruct/...`, identical to the catalog paths.

In `run.ts`, `apply()` writes `action.text` for agent actions and writes `ctx.skill` entries under `action.path` for skill actions. `--install` and the catalog therefore consume the same record and emit the same bytes.

## 5. Exclude the non-workflow surfaces from the walk

In `apps/loop/src/tools/loop/addresses.ts`, inside `walk`, after the `_` check and before the directory branch:

```ts
if (segments.length === 0 && (e.name === 'agents' || e.name === 'skills')) continue;
```

The guard is top-level only and applies per root, so project and user homes that lack those directories are unaffected. `_os/` needs no new rule because the existing `startsWith('_')` check already skips it at every depth. `list` therefore yields the same workflow and content addresses as before the move.

## 6. Specs

| File                                         | Case                                                                                                                                                                                                                    |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/loop/src/core/prompts.spec.ts` (new)   | `env` renders a workflow from one root that includes a fragment from another root.                                                                                                                                      |
|                                              | `record` keys every file under `skills/**` as `<skill>/<relpath>` and renders nunjucks in each.                                                                                                                         |
|                                              | `record` gives the first root's key precedence over a later root's duplicate.                                                                                                                                           |
|                                              | `record` omits `agents/`, `_os/`, and `workflows/`; no key starts with `_`.                                                                                                                                             |
|                                              | `record` on the real prompt tree contains `qtm/SKILL.md`, `qtm/references/agent.md`, `qtm/references/bootstrap.md`, `qtm/references/inline.md`, and `instruct/SKILL.md`.                                                |
|                                              | `agent` for OpenCode contains `mode: subagent` and `action: quantm_*`; for Claude contains `tools: mcp__quantm__*` and `command: npx`; for Cursor contains `name: flywheel` and neither `mcpServers` nor `permissions`. |
|                                              | `agent` output contains the shared `_os` text (`<cockpit>`, `<weapons>`, `<comms>`) and ends with the comms section.                                                                                                    |
|                                              | `inline.md` starts with the caller-session statement and contains no `<sub-agents>` block.                                                                                                                              |
|                                              | `bootstrap.md` contains no runtime tool names (`loops`, `leap`, `okfs`, `docs` as code spans) and no `kind:` authoring instruction.                                                                                     |
| `apps/loop/src/install/plan.spec.ts`         | Add an `agents` fixture (`opencode`, `claude`, `cursor`) to every `plan` call.                                                                                                                                          |
|                                              | Agent actions carry the supplied text and use it for the state check; `plan` succeeds without the prompt tree present, proving it does not render.                                                                      |
|                                              | Skill actions target `<home>/.agents/skills` or `<home>/.claude/skills`; the `qtm/` prefix stays in the record keys, not in the action path.                                                                            |
| `apps/loop/src/tools/loop/addresses.spec.ts` | Update references to `PROMPTS`.                                                                                                                                                                                         |
|                                              | `list([PROMPTS])` contains no address whose first segment is `agents` or `skills`.                                                                                                                                      |
|                                              | Existing scaffolding case still proves `_os/` is skipped.                                                                                                                                                               |
| `apps/loop/src/tools/loop/leap.spec.ts`      | Update the root import to `PROMPTS`; rendering and not-found cases stay unchanged.                                                                                                                                      |
| `apps/loop/src/tools/loop/loops.spec.ts`     | Update the root import to `PROMPTS`; add a case that a search over `PROMPTS` returns no agent or skill page.                                                                                                            |
| `apps/loop/src/install/skills.spec.ts`       | Delete; its case is replaced by the `record` cases above.                                                                                                                                                               |
| `apps/loop/src/agents/flywheel.spec.ts`      | Delete; its harness cases move into `src/core/prompts.spec.ts` under `agent`.                                                                                                                                           |

No e2e tests are added. The existing stdio smoke path continues to exercise `main.ts`; no new harness is introduced.

## 7. Verification

Run, in order:

```sh
pnpm exec oxfmt apps/loop/src
pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1
```

A passing run means:

- `oxfmt` exits 0 with no remaining formatting changes under `apps/loop/src`.
- The `run-many` invocation reports success for all four targets on `@quantm.io/loop`, with no cache replay.
- `apps/loop/dist/prompts/` contains `workflows/`, `skills/`, `agents/flywheel/`, and `_os/`, copied from `src/prompts`.
- `apps/loop/dist/` has no top-level `templates/`, `skills/`, or `agents/` directory produced by an old asset entry.
- Every unit spec passes, including the new `core/prompts` and updated address/plan cases; no e2e spec exists.
- `apps/loop/dist/main.js` starts the stdio server and attaches a skill catalog whose entries are `qtm` and `instruct`.
