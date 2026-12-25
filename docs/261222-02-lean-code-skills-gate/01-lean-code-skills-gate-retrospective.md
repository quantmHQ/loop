# lean/code: the sanity gate cannot see the loaded skills

## Symptom

`apps/loop/src/tools/loop/leap.ts` was produced with the `typescript` and `standards` skills loaded, and violates both. The audit ledger, 278 lines in:

| Violation                                               | Evidence                                                                                                                                                                                                           |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Inline object type in a function signature              | [leap.ts:31](apps/loop/src/tools/loop/leap.ts#L31)                                                                                                                                                                 |
| Type casts where a guard would narrow                   | [leap.ts:61](apps/loop/src/tools/loop/leap.ts#L61), [leap.ts:71](apps/loop/src/tools/loop/leap.ts#L71)                                                                                                             |
| One function, seven responsibilities                    | [leap.ts:45](apps/loop/src/tools/loop/leap.ts#L45)                                                                                                                                                                 |
| Workflow-ref shape declared three times                 | [leap.ts:19](apps/loop/src/tools/loop/leap.ts#L19), [leap.ts:25](apps/loop/src/tools/loop/leap.ts#L25), [leap.ts:31](apps/loop/src/tools/loop/leap.ts#L31)                                                         |
| Record guard hand-rolled six times repo-wide            | [leap.ts:60](apps/loop/src/tools/loop/leap.ts#L60), [config.ts:50](apps/loop/src/config.ts#L50), [sources.ts:19](apps/loop/src/install/sources.ts#L19)                                                             |
| ~25 lines re-parsing input the server already validated | [leap.ts:203](apps/loop/src/tools/loop/leap.ts#L203)                                                                                                                                                               |
| Four invalid-data policies in one concept               | [leap.ts:81](apps/loop/src/tools/loop/leap.ts#L81), [leap.ts:92](apps/loop/src/tools/loop/leap.ts#L92), [leap.ts:110](apps/loop/src/tools/loop/leap.ts#L110), [leap.ts:135](apps/loop/src/tools/loop/leap.ts#L135) |

The corrective plan produced in the same session shipped a camelCase name (`isRecord`) — the failure class recurs at plan altitude, not only at write altitude.

## Trace

Surface to origin:

1. The artifact — every violation above is mechanical: greppable patterns, not judgment calls.
2. The write step — [write.md](.agents/quantm/workflows/lean/code/steps/write.md) governs minimality, callers, error handling, and comments; none of its twelve lines is the loaded contracts. "The smallest complete change" is measured by surface, so code that cannot change the outcome passes.
3. The sanity gate — [sanity.md](.agents/quantm/workflows/lean/code/steps/sanity.md) checks six axes: trust boundaries, error handling, security, accessibility, hardware calibration, user asks. The loaded skills are not among them. The trust-boundary item requires every input across a boundary to be checked, with no exemption for boundaries already owned upstream — the dead re-parse is that rule applied to a boundary the server owns ([main.ts:70](apps/loop/src/main.ts#L70) parses before the callback runs; [docs.ts:29](apps/loop/src/tools/docs/docs.ts#L29) shows the house pattern of consuming input directly).
4. The charter — the forbidden list covers speculation, boilerplate, and missing tests ([charter.md:11](.agents/quantm/workflows/lean/code/charter.md#L11)); contract fidelity is absent. The ground cycle grounds the plan against docs and code; nothing grounds the diff against the skills the flight loaded.
5. Origin — skills enter the flight as read-once context. The hold cycle ([charter.md:49](.agents/quantm/workflows/lean/code/charter.md#L49)) loops until sanity is green, and sanity cannot see this failure class, so the cycle closed green over violations.

## Root cause

ADR-261214-01 ruled the anti-pattern: implied contracts in the flow — the loop is strict where it was ruled and silent where it was not, and whatever the flow must decide, its pages must state, in a form a worker and a tool can both hold ([recipes](.okfs/domains/workflows/recipes.md)). lean/code's pages state five contracts — vague-request default, test gate, shortcut form, decline and offer, grounded exit — and none of them is the conventions contract.

The loaded skills are contracts the flow decides on every write, and no page states them. The gate the hold cycle loops on is blind to the class, so the failure ships green. ADR-261214-01 fixed the prior instance of this class by stating the missing contract in the pages; this recurrence takes the same fix one level up.

## Proposed change

Two lines in an existing checklist; no new step, cycle, or tooling.

- Proposed: add a sanity item — "the loaded skills: every rule they declare holds in the diff; a violation is a finding." The hold cycle enforces it: findings loop back to write until green.
- Proposed: amend the trust-boundary item — "a boundary already owned upstream (server parse, schema, type system) is named once and never re-checked."

The optional third change — a probe whose diff crosses the loaded skills — waits until the amended gate proves out on a real flight. Today's probes ([probes.yaml](.agents/quantm/workflows/lean/code/probes.yaml)) cover two branches and none exercises conventions.

Unchanged: the ground cycle, write.md's minimality rules, the forbidden list, and the eval loop. The failure is not in them.

## Also noticed

- The session's agreed refactor direction for leap.ts — unify invalid-data policy as warn-and-drop — contradicts the record: [ADR-261215-02](docs/261215-02-cmds-tools-dir/index.md) rules the cmds resolver never drops; it warns and returns the line with the miss visible, because the flight holds intent and signal together and judges. The current cmds code implements that ruling. Unification must move toward the record — probes adopts warn-and-keep, or the owner supersedes the ADR. Unsettled; the owner decides.
- [leap.spec.ts:41](apps/loop/src/tools/loop/leap.spec.ts#L41) calls `LEAP_SCHEMA.parse(input)` before invoking the tool, replicating the server's parse — the tool's dead re-parse is invisible to tests because the spec mirrors the defense instead of pinning the contract.
- The knowledge base states lean/code ships five probes, one per branch ([recipes](.okfs/domains/workflows/recipes.md)); both the seed ([probes.yaml](apps/loop/src/prompts/workflows/lean/code/probes.yaml)) and the live tree ([probes.yaml](.agents/quantm/workflows/lean/code/probes.yaml)) carry two. The record and the trees disagree.
- The record guard has no owner: six hand-rolled copies across three files, while [datafile.ts:12](apps/loop/src/core/datafile.ts#L12) exports the `Warn` type those same files re-invent locally.

## References

- [ADR-261214-01 — lean-code-shortcoming](docs/261214-01-lean-code-shortcoming/index.md)
- [ADR-261214-02 — loop-eval](docs/261214-02-loop-eval/index.md)
- [ADR-261215-02 — cmds-tools-dir](docs/261215-02-cmds-tools-dir/index.md)
- [OKF — domains/workflows/recipes](.okfs/domains/workflows/recipes.md)
