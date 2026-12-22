# okf/compiler, translated to QTM

The worked example for `../02-language-design.md`. Source: `.agents/quantm/workflows/okf/compiler/`.

## Mapping

| Source              | Translation         | Delta                                                 |
| ------------------- | ------------------- | ----------------------------------------------------- |
| `charter.njk`       | `charter.qtm`       | none — the file contains no template syntax; a rename |
| `steps/compile.njk` | `steps/compile.qtm` | frontmatter `description` added                       |
| `steps/reroute.njk` | `steps/reroute.qtm` | frontmatter `description` added                       |
| `steps/index.njk`   | `steps/index.qtm`   | frontmatter `description` added                       |
| `steps/curator.njk` | `steps/curator.qtm` | frontmatter `description` added                       |
| `steps/log.njk`     | `steps/log.qtm`     | frontmatter `description` added                       |
| `steps/report.njk`  | `steps/report.qtm`  | frontmatter `description` added                       |

The workflow declares no params, so no `params:` lines and no `<variant>` or `<include>` appear. `{{ okf }}` interpolations stay — engine facts, resolved at render.

## What the deltas buy

The `description` line is the indexing contract: frontmatter marks loop material, so each step becomes searchable through `loops` and leapable on its own — `leap({ name: 'okf', routine: 'compiler', step: 'compile' })` with the step card grounding the page.

The commission backticks the charter and steps already carry — `okf/classify on <folder>`, `okf/distill on <folder> lens: domain`, `okf/lint on <page path>` — are now checkable: the language server resolves each target workflow and validates the param names against their declarations. Not one word of prose changed.

## Rendered step page

What the flying LLM receives on `leap({ name: 'okf', routine: 'compiler', step: 'compile' })`:

```markdown
<step-card workflow="okf/compiler" step="compile"/>

Project the classification, then spawn the specialists. A specialist sees only its slice — never the whole contract.
…
```

The card is the only rendered addition. Charter renders are unchanged from today: frontmatter stripped, prose and `<workflow>` block delivered as written.

## Static model

What the parser extracts from `charter.qtm`, without rendering:

- eleven steps — `classify`, `compile`, `reroute`, `route`, `check`, `recheck`, `aggregate`, `index`, `curator`, `log`, `report` — names unique, inline steps included
- `compile`, `reroute`, `index`, `curator`, `log`, `report` resolve to `steps/*.qtm`; the rest are inline
- the settle cycle: limit 3, guard-nested conditions only, no cycle nesting
- commission targets: `okf/classify`, `okf/distill`, `okf/specs`, `okf/lint` — each checkable against the corpus

Hover on `<step name="compile" order="2"/>` in the charter shows the rendered step page above. That is the whole point: the file is the prompt, and the machine finally knows it.
