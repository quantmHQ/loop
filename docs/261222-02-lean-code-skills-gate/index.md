# ADR-261222-02: Lean Code Skills Gate

`leap.ts` shipped green over violations of the skills it flew with; this record holds the retrospective diagnosis of the gate's blind spot, the audits with their settled fix direction, and the fixes that landed.
Stages: 01 Lean Code Skills Gate Retrospective · 02 Skills Audit · 03 Audit Fix Changelog · 04 Opportunities Changelog · 05 Package Audit

| Document                                                                               | Summary                                                                                                                                                              |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-lean-code-skills-gate-retrospective.md](01-lean-code-skills-gate-retrospective.md) | Why the sanity gate passes skill violations: it cannot see the loaded skills. The proposed two-line amendment to lean/code's sanity step and charter.                 |
| [02-skills-audit.md](02-skills-audit.md)                                               | The line-by-line violation ledger for `leap.ts` and the rulings it produced: warn-and-keep, one `record` guard, no defense where a contract already holds.           |
| [03-audit-fix-changelog.md](03-audit-fix-changelog.md)                                 | The `leap.ts` fix as landed: core at the base of the layering, direct dispatch, derived ref types. One wire answer changed.                                         |
| [04-opportunities-changelog.md](04-opportunities-changelog.md)                         | The rulings that bind every module — one namespace, one-word names, the docs/okf boundary — plus the opportunities still open.                                      |
| [05-package-audit.md](05-package-audit.md)                                             | Skill violations and duplicates outside `leap.ts` and core, by file and line, and the three undecided points that gate their fixes: comments, namespace scope, okf refresh. |
