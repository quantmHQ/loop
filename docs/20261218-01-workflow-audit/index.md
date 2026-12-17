# ADR-20261218-01: Workflow Audit — Control Grammar, DX, and Product Fit

An audit of all 16 workflows under `.agents/quantm/workflows/` against the control grammar, JIT-versus-inline ergonomics, and the product scope of `post.md`. Its Recommendations section drove the repair flight that applied it, scoped to the installed workflows — the src seed untouched.

Stages: audit — `01-workflow-audit.md`; changelog — `02-workflow-audit-changelog.md`; rulings — `03-workflow-audit-rulings.md`; rulings flight — `04-workflow-audit-rulings-changelog.md`.

| Document | Summary |
| --- | --- |
| [01-workflow-audit.md](01-workflow-audit.md) | Findings and recommendations: structural grammar defects, 45 non-self-closing step tags, nested control tags in step pages, low-gamification JIT candidates, retired references, and the open product decisions (`okf` surface overlap, `lab`'s disposition). |
| [02-workflow-audit-changelog.md](02-workflow-audit-changelog.md) | Applied: the four structural repairs, all 45 tags self-closing, six step pages stripped to prose, ten JIT steps sealed inline across `lean/code`/`okf/specs`/`okf/compiler`, retired references gone, `mechanical.py` on `.okfs`; `okf/lint` kept JIT on correction, and Rec 4's product decisions left to the human. |
| [03-workflow-audit-rulings.md](03-workflow-audit-rulings.md) | Ruled and closed: no consolidation — `okf/concepts` and `okf/domains` stay as the two distill ways and `okf/distill` retires from the installed surface; `lab` internal-only; `okf/lint` JIT by design. Seed still carries `okf/distill` until a fold. |
| [04-workflow-audit-rulings-changelog.md](04-workflow-audit-rulings-changelog.md) | Flight record: `okf/distill` retired from the installed surface (engine verified — not_found), rulings recorded, compiler untouched under ruling 1; seed fold deferred with its resurrection risk and roster staleness noted. |
