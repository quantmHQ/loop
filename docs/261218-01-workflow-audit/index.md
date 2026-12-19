# ADR-261218-01: Workflow Audit — Control Grammar, DX, and Product Fit

An audit of all 16 workflows under `.agents/quantm/workflows/` against the control grammar, JIT-versus-inline ergonomics, and the product scope of `post.md`. Its Recommendations section drove the repair flight that applied it, scoped to the installed workflows — the src seed untouched.

Stages: audit — `01-workflow-audit.md`; changelog — `02-workflow-audit-changelog.md`; rulings — `03-workflow-audit-rulings.md`; rulings flight — `04-workflow-audit-rulings-changelog.md`.

| Document                                                                         | Summary                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-workflow-audit.md](01-workflow-audit.md)                                     | Findings across the 16 installed workflows — structural grammar defects, 45 non-self-closing step tags, nested control tags, JIT candidates, retired references, and the open product decisions.                       |
| [02-workflow-audit-changelog.md](02-workflow-audit-changelog.md)                 | The audit applied — four structural repairs, all 45 tags self-closing, six step pages stripped to prose, ten JIT steps sealed inline, retired references gone, and the product decisions left to the human.            |
| [03-workflow-audit-rulings.md](03-workflow-audit-rulings.md)                     | Concepts and domains stay as the wiki's two page kinds, `okf/distill` is the one distill way, `lab` stays internal-only, `okf/lint` stays JIT by design, and the seed fold rests with the product owner.               |
| [04-workflow-audit-rulings-changelog.md](04-workflow-audit-rulings-changelog.md) | The rulings applied — the `okf` roster drops to six workflows, the compiler spawns the lens form, and the decisions on lint, lab, repo-local changes, and the seed are closed.                                         |
