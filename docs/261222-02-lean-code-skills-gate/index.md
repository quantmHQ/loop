# ADR-261222-02: Lean Code Skills Gate

`leap.ts` shipped green over violations of the skills it flew with; this record holds the retrospective diagnosis of the gate's blind spot and the audit with the settled fix direction.
Stages: 01 Lean Code Skills Gate Retrospective · 02 Skills Audit · 03 Audit Fix Changelog

| Document                                                                               | Summary                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-lean-code-skills-gate-retrospective.md](01-lean-code-skills-gate-retrospective.md) | The sanity gate cannot see the loaded skills — the trace from the violations through the write step and gate to the charter, and the proposed two-line amendment.                                                               |
| [02-skills-audit.md](02-skills-audit.md)                                               | The ledger — skill, SRP, DRY, and KISS violations with line evidence and what holds, the root cause (defense where contracts already hold), and the settled fix direction.                                                      |
| [03-audit-fix-changelog.md](03-audit-fix-changelog.md)                                 | The fix landed under warn-and-keep (ADR-261215-02 stands, the audit's warn-and-drop ruling superseded): one record guard, direct dispatch, derived types, a shared root-walk, core at the base with both namespace cycles gone. |
