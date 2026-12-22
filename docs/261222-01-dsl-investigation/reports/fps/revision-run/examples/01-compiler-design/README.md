# Worked example: okf/compiler in the proposed format

The `okf/compiler` workflow as it lives today (`.agents/quantm/workflows/okf/compiler/`: `charter.njk` + six files under `steps/`) lifted to one `.qtm` document, plus the pages it renders to. The delivery shape is unchanged from today — only the authoring shape moves.

## Files

| File                       | What it is                                                                               |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| `okf/compiler.qtm`         | the whole workflow: frontmatter, charter sections, flow fence, six colocated step bodies |
| `rendered/charter.md`      | what `leap({ name: 'okf', routine: 'compiler' })` returns                                |
| `rendered/step-compile.md` | what `leap({ …, step: 'compile', params: { folder: … } })` returns — fact-heavy          |
| `rendered/step-report.md`  | what `leap({ …, step: 'report', params: { folder: … } })` returns — fact-free            |

## Source mapping

| Today                                                           | In the `.qtm`                                                |
| --------------------------------------------------------------- | ------------------------------------------------------------ |
| `charter.njk` frontmatter `description`                         | frontmatter `description`                                    |
| charter opening prose                                           | `## charter` section                                         |
| `<forbidden>` block                                             | `## forbidden` section                                       |
| `<mission>` block                                               | `## mission` section                                         |
| `<workflow>` XML, `order` attributes                            | `## flow` fence; order is document position, stamped at emit |
| inline step bodies (classify, route, check, recheck, aggregate) | indented prose under the flow entry                          |
| `steps/compile.njk` … `steps/report.njk`                        | `## step <name>` sections, bound by name                     |
| `{{ okf }}` substitutions                                       | `{okf}` tokens                                               |

Nothing in this workflow uses cmds, probes, variants, or fragments — the main document covers those against their live users (`okf/lint/cmds.toml`, `okf/distill`'s lens variants, `lean/handoff`'s presets).

## Render bindings

Facts bind per connection; this render uses the repository defaults:

| Binding        | Value                           |
| -------------- | ------------------------------- |
| `okf`          | `.okfs`                         |
| `adrs`         | `docs`                          |
| `folder` param | `docs/261218-01-workflow-audit` |

`<folder>` in prose stays literal — agent-filled slots are never machine-substituted; `{okf}` is.

## What the compiled pages prove

- The charter page is today's charter body plus one `<params>` block — the engine's blindness to params ends on page one, and the rendered flow is the same XML the cockpit grammar already teaches.
- A step page carries a `<context>` header — position, neighbors, params — so one leap is enough to reason about the step; the charter is one more leap when the full mission is needed. That is the standalone-step-run fix.
- Hovering `step compile` in the flow shows `rendered/step-compile.md` byte for byte: render is substitution plus variant selection, nothing executes.
- A leap missing `folder` would answer `missing_params: folder (required) — the record folder path to compile` instead of rendering a page the agent cannot ground — distill's hand-rolled "requires a lens" template branch becomes a standard engine answer.
