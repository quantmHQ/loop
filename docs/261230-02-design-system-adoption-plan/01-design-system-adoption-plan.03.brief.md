# Phase .03 — homepage

- Tier: code
- Domain: none — the knowledge archive is engine-scoped and claims no page here (governing plan, R7)
- Dependency: Phases .01, .02
- Governing plan: [01-design-system-adoption-plan.md](./01-design-system-adoption-plan.md)

Contract: [DESIGN.md](../../../DESIGN.md) at the workspace root. On any conflict, `DESIGN.md` wins.

## Problem

The homepage styles every control in place: six button renderings across three files and two input renderings, each with its own padding, radius, and font size. The consent banner renders two bare `<button>` elements. Literal values stand where tokens belong.

## Appetite

The third slice of the plan's two weeks.

## Solution

`apps/www/src/routes/(public)/` adopts the primitives from Phase .02:

- The hero's two CTAs, the footer submit, and the consent banner's two buttons become `Button`.
- The footer's two inputs become `Field` with `Input`.
- The theme switch, the nav, the feature blocks, and the footer take the `.q-*` utilities; their literal values go.

The `--q-*` alias swap already landed in Phase .01 (plan, R1); this phase does the structural adoption only. The waitlist form stays inert — ADR-261226-01 stands; it is restyled in place.

Done when: the homepage composes the primitives; no in-place button or input styling remains; the full tree builds and passes.

## No-gos

- No copy, `data.json`, analytics, or logo path changes — the copy belongs to ADR-261228-01.
- No sticky navigation.
- No `sveltekit-superforms` for a form that does not submit.
- No repair of the hydration-mismatch class recorded in the ADR-261226-01 analysis, unless the new markup introduces it.
- No token-sheet or kit changes — Phases .01 and .02 landed them.
- No skill-reference edits — out of scope for this mission (plan, R8).
- Nothing outside `apps/www`.
