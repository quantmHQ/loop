# Discovery: rexun wired discipline across three surfaces

Roots as in `08-rexun-prompt-discipline-discovery.md`.

## Problem

When the engine owns no permissions, discipline has to live somewhere: the repo-level guide, the routing skill, or the workflow charters. Rexun divided the work three ways, and that division is the part the port needs to reproduce.

## Evidence

Three surfaces, each carrying different content:

| Surface                                              | Content                                                                            | Evidence                                                                                                                                                                                                                      |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repo guide (`R/AGENTS.md`, `R/CLAUDE.md`)            | Facts and standing rules: record folders, wiki pre-read, input immutability, YAGNI | "Never propose a plan or code change without first reading the relevant wiki pages" (`R/AGENTS.md:99`); "Raw ADR sources in `adrs/src/` are immutable — they are pipeline sources, never edited directly" (`R/AGENTS.md:100`) |
| Routing skill (`R/.agents/skills/workflow/SKILL.md`) | Transport only; zero domain rules                                                  | "Send the request to the `flywheel` agent exactly as written… Never look up what the workflow name means. Never check the task first. Never run any steps yourself" (`R/.agents/skills/workflow/SKILL.md:8-13`)               |
| Charters                                             | Role rules: forbidden lists, provisions, tripwires                                 | 38 `forbidden` occurrences in the templates tree; 102 lines containing `Never` across 20 charters                                                                                                                             |

Facts, not rules, sit at repo level in the sense that matters to the port: the charters cite the conventions without re-teaching them. bugfix's record step writes `adrs/src/<nnnnn>-<slug>/` blind because `R/CLAUDE.md:255` owns the folder convention. Routing happens before work and by domain — "Before producing any deliverable, agents must load the required skills based on the domain" (`R/AGENTS.md:13`).

A second population is bound by `CLAUDE.md`: agents not flying workflows. The phase rules apply to them — "Discovery … Reading or generating code is forbidden" / "Planning … Code generation is still forbidden" (`R/CLAUDE.md:259-263`). Repo-level rules police the agents around the loops; charter rules police the loops.

Structural placement of the forbidden blocks: a dedicated `<forbidden>` block between identity and `<workflow>` in the charter; bench judges extend a base via `{% block forbidden %}` (`bench/_base.njk:17`); exactly one step-level forbidden block exists in the origin (`adrs/indexer/steps/compose.njk:1-5`). Provisions lift a charter ban for one named step and restore it after: "The charter forbids reading code. This step grants a temporary provision over that ban… The provision ends when this step ends" (`recon/steps/enrich.njk:12`); "Only the `finalize` provision lifts this ban, and only for the `finalize` step" (`foreman/charter.njk:23`).

## Port map for the boundary pairs

| Boundary          | rexun (bound)                                                                              | quantm (unbound)                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Discovery         | "Never do discovery" (`smith/charter.njk:12-17`)                                           | "Read the docs and the code around the plan" (`lean/code/charter.md:39`)           |
| Input set         | "Treat the dump as final" (`smith/charter.njk:18`)                                         | Ground cycle re-runnable and self-amending (`lean/code/charter.md:38-39`)          |
| Drift             | "Never adapt silently" (`smith/charter.njk:53`)                                            | "change the plan here, not the code later" (`lean/code/charter.md:40`)             |
| Commands          | "Never run any command" (`smith/charter.njk:20-22`)                                        | "Verify it the way its user would — run it, read it" (`lean/code/charter.md:43`)   |
| Verification code | "belong to the bench" (`smith/charter.njk:24`)                                             | The coder loads its own test (`lean/code/charter.md:50-51`)                        |
| Landing           | foreman `finalize` provision (`foreman/charter.njk:98-101`)                                | Worktree and commit self-managed (`lean/code/charter.md:45,55`)                    |
| Rulings           | "Never defer a ruling" (`architect/charter.njk:13`)                                        | "settle it with the user, one question at a time" (`core/workflow/charter.njk:57`) |
| Charter scope     | "Never teach, narrate reasoning" (`R/apps/flywheel/skills/workflow-writer/SKILL.md:17-20`) | Engine curriculum embedded in the charter (`core/workflow/charter.njk:21-33`)      |
| Step loading      | "Load the instructions for the step only when you reach it" (`recon/charter.njk:11`)       | `kind: inline` — step bodies ride in the charter (`core/workflow/charter.njk:3`)   |

## Cost

Inside this repository the charters' citations still resolve — `docs next` allocates record folders, `path` resolves roots, `okf` indexes the store. The port carried no citation layer for any other repository: nothing at repo level tells an everyday agent to route work through qtm or to read records through the tools.

## Root cause

The port reproduced the charter surface and moved the facts into the product's tools, but did not name a surface for the rules half of rexun's repo guide.

## Direction

The facts half of the repo guide is now product-owned. The rules half — pre-read, routing, immutability backstop — has no equivalent surface outside this repository; where it lands for an installing repository is the question `10-setup-skill-continuation-discovery.md` carries.
