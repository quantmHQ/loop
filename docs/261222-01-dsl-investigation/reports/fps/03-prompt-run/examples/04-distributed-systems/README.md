# okf/compiler — the .qtm translation

The okf/compiler routine as it exists today: `charter.njk` plus six step pages (`compile`, `reroute`, `index`, `curator`, `log`, `report`) — seven files, two extensions. The same routine as one `.qtm` document: `charter.qtm` below.

## Files

| File                       | What it is                                                                                                                                                                                    |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `charter.qtm`              | The source document: declared `folder` param, charter prose and markers, the nine-step `<workflow>` block, and the six step definitions. What the workflow writer edits; what the LSP parses. |
| `rendered/charter.md`      | The charter view: what `leap { name: 'okf', routine: 'compiler', params: { folder: 'docs/records/00042-rate-limits' } }` returns. Frontmatter and step definitions are compiled away.         |
| `rendered/step-compile.md` | The step view: what `leap { name: 'okf', routine: 'compiler', step: 'compile', params: { folder: ... } }` returns. The envelope frame plus one resolved step definition.                      |

## Translation fidelity

Instruction text is carried verbatim from the corpus, with three deltas the source language makes:

- `{{ okf }}` Nunjucks references become `{okf}` param references — the same register the engine already interpolates in command arguments, now uniform for facts and params.
- The `folder` param, today an unrendered convention ("the work item is the record folder path"), is declared in frontmatter and referenced as `{folder}`; the engine validates it before rendering.
- Static commissions are declared: `okf/classify` (folder), the settle cycle's `okf/distill` fix commission (mode), and the `compile` fan-out (lens values, folder). Runtime values — leaf paths, routed documents, flags — stay prose, per the rule: static values declared, runtime values prose. `reroute` keeps pure prose commissions to show both forms are legal.

## What to verify against the corpus

- `rendered/charter.md` differs from today's delivered charter only by the `<needs>` block and the resolved commission signature lines; the `<workflow>` block is byte-equivalent in grammar and register.
- `rendered/step-compile.md` carries its own frame, so the step.md discipline (leap the charter first for grounding) is optional for a standalone flight, not load-bearing.
- No step body appears in the charter view; no workflow block appears in the step view. Just-in-time delivery is a property of the two views, not of the file layout.
