# Worked Example — okf/compiler in the qtm Format

This folder holds one live workflow rewritten in the proposed format, plus every prompt it renders to. It is designed for reading, not execution: the sources and the renders sit side by side so the compiled output can be reasoned about as delivered text.

Source: `.agents/quantm/workflows/okf/compiler/` (charter.njk + 6 step pages, 9296 bytes total). The rewrite is semantic, not byte-faithful — every behavioral instruction is carried; the wrappers change.

## Sample bindings

The renders use these bindings:

| Binding  | Value                           | Kind                 |
| -------- | ------------------------------- | -------------------- |
| `okf`    | `.okfs`                         | engine fact (sample) |
| `adrs`   | `docs`                          | engine fact (sample) |
| `folder` | `docs/261212-05-reusable-slugs` | free param (sample)  |

## File map

| Path                                       | Role                                                                         |
| ------------------------------------------ | ---------------------------------------------------------------------------- |
| `workflows/okf/compiler/charter.qtm`       | source charter — mission, forbidden, params, workflow skeleton               |
| `workflows/okf/compiler/steps/compile.qtm` | source step page (commissions declared)                                      |
| `workflows/okf/compiler/steps/reroute.qtm` | source step page (commissions declared)                                      |
| `workflows/okf/compiler/steps/index.qtm`   | source step page (fact substitution)                                         |
| `workflows/okf/compiler/steps/curator.qtm` | source step page                                                             |
| `workflows/okf/compiler/steps/log.qtm`     | source step page                                                             |
| `workflows/okf/compiler/steps/report.qtm`  | source step page                                                             |
| `rendered/charter.md`                      | the prompt delivered at leap 1 (`leap name: okf/compiler, params: {folder}`) |
| `rendered/step-*.md`                       | the prompt delivered at each step leap                                       |

Reading order: `workflows/okf/compiler/charter.qtm` → `rendered/charter.md` → `workflows/okf/compiler/steps/compile.qtm` → `rendered/step-compile.md`. The pattern then repeats; index is the second instructive page (facts substituted, envelope without params).

## What changes, and why

| Change             | njk corpus                                                    | qtm format                                  | Why                                                                     |
| ------------------ | ------------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------- |
| Param declared     | prose ("The work item is the record folder path")             | `<params>` block in the charter             | engine enumerates and validates; ask-list renders at leap 1             |
| Param substitution | `<folder>` prose slot, agent-time                             | `{{ folder }}` engine-time                  | the value the model reads is bound, not tracked                         |
| Envelope           | none — bare body                                              | `<step workflow name n params/>` first line | position survives compaction                                            |
| Step description   | none in charter; open the file                                | frontmatter, shown as the plan's one-liner  | sense-making without file-opening; same line feeds search and hover     |
| Condition forms    | `<condition guard=…>` vs `<condition>` + `<when>`/`<default>` | `<if>` vs `<choose>`                        | lexical split; the form is visible, checkable, one delivered shape      |
| Commissions        | prose naming other workflows                                  | prose wrapped in `<commission name=…>`      | declarative edges: validated targets, designer graph; tag compiles away |
| Skeleton delivery  | author's XML ships as-written                                 | compiler-emitted numbered `<plan>`          | one delivered shape; marker and attribute noise compile away            |
| Cycle delivery     | `<cycle …>` element with attributes                           | `settle — cycle, limit 3` + labeled lines   | same semantics, one normalized shape                                    |
| Step search        | steps invisible to `loops` (no frontmatter)                   | frontmatter passes the index gate           | "find the step that does X" works                                       |

Runtime-discovered values stay prose slots on purpose — `<page path>`, `<root-slug>`, `<concept-slug>` are learned mid-run and cannot be bound at leap time. The border is the rule: kickoff values are params, discovered values are slots.

## Measured comparison

| Page    | njk delivered (bytes) | qtm rendered (bytes) | Delta                                                                     |
| ------- | --------------------- | -------------------- | ------------------------------------------------------------------------- |
| charter | 2957                  | 2994                 | +37 (envelope + bound folder + six descriptions, offsetting plan savings) |
| compile | 1942                  | 2094                 | +152 (envelope + bound values replacing 8-char slots)                     |
| reroute | 1101                  | 1240                 | +139                                                                      |
| index   | 1572                  | 1613                 | +41                                                                       |
| curator | 648                   | 758                  | +110                                                                      |
| log     | 490                   | 541                  | +51                                                                       |
| report  | 586                   | 644                  | +58                                                                       |

The format is byte-neutral on the map and +5–8% on pages, buying position anchors, bound values, and step descriptions. The report's claim is failure economics, not byte savings.

## Not demonstrated here

- Enum params with loud failures: okf/distill's `lens: domain | concept` and `mode: fix` are the corpus cases; compiler has only the free param.
- cmds colocation and `_cmds/` scripts: okf/lint is the corpus case; compiler has no cmds.
- Includes and param-keyed includes: lean/handoff's loader/presets pair and `core/workflow`'s `_os/interpreter` include are the corpus cases.
- Probes: lean/code carries the one probes yaml; compiler has none.

Each is specified in the report; the compiler workflow does not exercise them, so the example stays faithful to it.
