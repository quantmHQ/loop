---
title: Worked Example: okf/compiler in the .qtm format
description: The live okf/compiler workflow translated to the proposed .qtm source format, with the rendered prompts the engine would serve.
---

## What This Is

The live workflow at `.agents/quantm/workflows/okf/compiler/` translated into the `.qtm` format proposed in `../../03-prompt-engineering-token-economics.md`. The translation is workflow files only — no engine code, no scripts.

`compiler.qtm` is the source. In a migrated corpus it would live at `.agents/quantm/workflows/okf/compiler.qtm`, replacing the routine's charter, step files, and sidecars.

## File Map

| Today                                                    | In `compiler.qtm`                                            |
| -------------------------------------------------------- | ------------------------------------------------------------ |
| `charter.njk` frontmatter                                | frontmatter, unchanged shape                                 |
| `charter.njk` prose and markers                          | free prose, verbatim                                         |
| `charter.njk` "The work item is the record folder path." | the `<params>` declaration                                   |
| `charter.njk` `<workflow>` block                         | the `<workflow>` block, plus `about` attributes              |
| `steps/compile.njk`                                      | `<page name="compile">`                                      |
| `steps/reroute.njk`                                      | `<page name="reroute">`                                      |
| `steps/curator.njk`                                      | `<page name="curator">`                                      |
| `steps/index.njk`                                        | `<page name="index">`                                        |
| `steps/log.njk`                                          | `<page name="log">`                                          |
| `steps/report.njk`                                       | `<page name="report">`                                       |
| `cmds.toml` / `probes.yaml`                              | not present — this workflow declares neither, so none appear |

Seven files in two formats become one file. Bodies are carried verbatim.

## Deliberate Edits

Two edits were made in translation; everything else is verbatim.

| Edit              | Before                                                | After                                    | Reason                                                                                                  |
| ----------------- | ----------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Param declaration | prose line "The work item is the record folder path." | `<param name="folder" need="required">`  | the contract becomes structure: `leap` validates it, `loops` advertises it, the charter renders it once |
| Param slots       | `okf/distill on <folder> lens: domain` (5 sites)      | `okf/distill on {{folder}} lens: domain` | engine-known values substitute at render; agent-held state — `<page path>` — stays prose                |

`{{ okf }}` sites are unchanged: they were already valid slot syntax under the proposal.

## Render Inputs

The files under `rendered/` were produced with these inputs:

| Input          | Value used                       |
| -------------- | -------------------------------- |
| `okf` fact     | `.okfs`                          |
| `adrs` fact    | `docs`                           |
| `folder` param | `docs/261210-01-control-grammer` |

Without the `folder` param, `{{folder}}` renders as `[folder]` — a visible placeholder, not a silent empty string.

## The Rendered Artifacts

| File                             | Delivery                                                                                                                                           |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rendered/charter.md`            | the mission page `leap {name: "okf", routine: "compiler"}` returns: frontmatter and `about` stripped, inline bodies sealed, dynamic bodies omitted |
| `rendered/steps/compile.md`      | the step page the flyer loads on demand: one `<page>`, slots substituted                                                                           |
| `rendered/standalone-compile.md` | the single-step flight: the step frame plus the page, no charter                                                                                   |

The charter differs from today's rendered `charter.njk` by the `<params>` block and the param substitution. The step page differs from today's rendered `steps/compile.njk` by param substitution alone. The standalone flight has no counterpart in today's engine — it is the capability the format's structure enables.

## Reading the Source

- The typed element set: `workflow`, `step`, `cycle`, `condition`, `when`, `default`, `page`, `params`, `param`. Everything else — `forbidden`, `mission` — is opaque prose, rendered verbatim.
- `about` attributes are search metadata for the step index; the compiler strips them from every render.
- `inline="true"` steps keep short bodies in-flow; the compiler seals them into the charter page. Dynamic steps carry `<page>` sections; the compiler slices those into standalone pages.
- The settle cycle's `until`, `carry`, `resume`, `limit`, and `overflow` values are charter-language statements, carried verbatim — the engine never evaluates them.
