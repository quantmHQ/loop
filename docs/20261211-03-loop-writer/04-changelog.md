---
title: Loop Writer Changelog
description: One prompt root, one runtime renderer, and an inline path for the qtm skill
---

# Changelog: Loop Writer

## Summary

Every prompt surface now lives under `apps/loop/src/prompts/`: `workflows/`, `skills/`, `agents/`, and the new shared fragment directory `_os/`. The build copies that tree verbatim to `dist/prompts/`; nothing renders at build time.

One module, `src/core/prompts.ts`, owns the nunjucks environment, the rendered skill record, and the agent text. The server builds the record at startup and serves it through `memorySkillFiles`; `--install` builds the same record and the three agent texts before `plan()`, then writes those exact bytes. The `qtm` skill classifies once and now has an `inline` branch that loads the shared OS and flies the loop in the caller's session.

## Interface

| Surface   | Source                 | Rendered at             | Delivered by                       |
| --------- | ---------------------- | ----------------------- | ---------------------------------- |
| Workflows | `prompts/workflows/**` | `leap`                  | Bundled `prompts/` home            |
| Skills    | `prompts/skills/**`    | Startup and `--install` | `skills/list` and the harness copy |
| Agents    | `prompts/agents/**`    | `--install`             | `flywheel.md` per harness          |
| Fragments | `prompts/_os/**`       | Whenever included       | Never published                    |

`homes()` and `roots()` still return the project, user, and framework homes in that order. The framework home is now `dist/prompts`, or `src/prompts` under `@swc/jest`. Addresses keep the `workflows` prefix, and extension priority stays `.qtm`, `.md`, `.njk`. `compose`, `invert`, and the `leap({ path })` form are unchanged.

The address walk skips top-level `agents` and `skills` in every root, plus every `_`-prefixed entry at any depth. `list` therefore yields the same workflow and content addresses as before the move.

## Skill routing

`qtm` classifies the request once.

| Request                                       | Action                                                                                    |
| --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Names `bootstrap`, or asks for a new workflow | Read `references/bootstrap.md`.                                                           |
| Anything else                                 | Call `loops`, take the top match, and branch on `kind`.                                   |
| `kind: inline`                                | Read `references/inline.md`, call `leap`, and fly the steps in this session.              |
| `kind: agent`                                 | Read `references/agent.md` and forward the request and loop name to `flywheel` unchanged. |
| No match                                      | Say so and ask. Never invent a loop.                                                      |

Where `loops` is unavailable in the main session, the skill forwards the request to `flywheel` and reports that it did.

## OS fragments

| Fragment           | Content                                                                      | Consumers                |
| ------------------ | ---------------------------------------------------------------------------- | ------------------------ |
| `_os/flywheel.njk` | Identity, forbidden block, mission workflow, sub-agent handoff               | `flywheel` agent         |
| `_os/grammar.njk`  | `step`, `condition`, `cycle`, and the `name`/`order`/`inline`/`halt` levers  | Agent, inline, bootstrap |
| `_os/pilot.njk`    | Flight discipline, weapons, glossary, comms last                             | Agent, inline            |
| `_os/pages.njk`    | Charter and step page shape, `description`, where control vocabulary belongs | Bootstrap                |

`grammar` and `pages` name no runtime tool, so the authoring interview teaches shape without teaching the runtime. Each harness agent ends with the same order: `flywheel`, `grammar`, `pilot`.

`references/inline.md` opens with the caller-session statement, includes `grammar` and `pilot`, then instructs the session to call `leap` and fly the steps. `references/bootstrap.md` keeps Understand, Interview, Draw, and Write, drops the `kind: inline` authoring instruction, and includes `grammar` and `pages`. `references/agent.md` stays a forwarding rule with no OS fragments.

## Skill record

`record` walks `<root>/skills/**` in home order. Every regular file is rendered as `skills/<relative-path>` and keyed as `<skill>/<relative-path>` with POSIX separators:

```text
qtm/SKILL.md
qtm/references/agent.md
qtm/references/bootstrap.md
qtm/references/inline.md
instruct/SKILL.md
```

A key contributed by an earlier root wins, matching address precedence. The walk never enters `agents/`, `_os/`, or `workflows/`, so no fragment or agent template can become a record key. The record reads no clock, environment variable, or network, so repeated renders produce identical bytes.

At startup the record is handed to `memorySkillFiles` and `SkillsExtension.load`, with the existing `quantm` prefix and `attach(server)` unchanged. During `--install`, a skill action targets `<root>/.agents/skills` or `<root>/.claude/skills`; the `qtm/` and `instruct/` prefixes stay in the record keys, producing the same layout as the catalog.

## Install render pass

`--install` renders the record and all three agent templates after harness and scope selection, before `plan()` computes any action. `Intent` carries `agents: Record<Harness, string>` and `Action` carries `text`. `plan` compares the supplied text and never renders; `apply` writes `action.text`. A template error in the record or any agent render throws before the first `put`, so a failed render writes nothing.

## File moves

| From                                | To                                        |
| ----------------------------------- | ----------------------------------------- |
| `src/templates/workflows/**`        | `src/prompts/workflows/**`                |
| `src/skills/**`                     | `src/prompts/skills/**`                   |
| `src/agents/defs/flywheel/*.njk`    | `src/prompts/agents/flywheel/*.njk`       |
| `src/agents/defs/flywheel/body.njk` | Deleted; split into `_os/` fragments      |
| `src/agents/flywheel.ts`            | Deleted; moved into `src/core/prompts.ts` |
| `src/install/skills.ts`             | Deleted; moved into `src/core/prompts.ts` |

`project.json` replaces the three asset entries with one: `apps/loop/src/prompts` → `prompts`, glob `**/*`. `.agents/skills/qtm` now points at `apps/loop/src/prompts/skills/qtm`.

## Decisions

- One prompt root and one nunjucks environment rooted at the homes. Bare includes cross roots, so a project workflow can include a framework fragment.
- Render at use, not at build. `nx build` stays the only dist producer, and `preVersionCommand` needs no companion step.
- Keep `qtm` and `instruct` as the only catalog entries. The record is the filter: `.md` files publish, `_os/*.njk` fragments never do.
- Keep one voice for flight, weapons, glossary, and comms. Splitting them creates a matrix no consumer needs.
- Name `kind` in the router, not the writer. The authoring reference teaches page shape and shape vocabulary only.
- Deliver one record through two paths, catalog and install, so served bytes and installed bytes are identical.

## Verification

`pnpm nx format:write --all` and `pnpm nx run-many -t lint` pass workspace-wide.

```sh
pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1
```

All four targets pass. The test run is 16 suites and 106 tests, including the new `core/prompts` cases and the updated address, plan, leap, and loops cases. No e2e spec exists.

`apps/loop/dist/prompts/` contains `workflows/`, `skills/`, `agents/flywheel/`, and `_os/`, copied from `src/prompts`. `apps/loop/dist/` has no top-level `templates/`, `skills/`, or `agents/` directory.

A stdio smoke handshake against `dist/main.js` starts the server, lists the four tools, and serves exactly two skills:

```json
{ "tools": ["leap", "loops", "okfs", "docs"], "skills": ["instruct", "qtm"] }
```
