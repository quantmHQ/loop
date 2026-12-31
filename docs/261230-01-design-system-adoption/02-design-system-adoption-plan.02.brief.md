# Phase .02 — kit batch

- Tier: code
- Domain: none — the knowledge archive is engine-scoped and claims no page here (governing plan, R7)
- Dependency: Phase .01
- Governing plan: [02-design-system-adoption-plan.md](./02-design-system-adoption-plan.md)

Contract: [DESIGN.md](../../DESIGN.md) at the workspace root. On any conflict, `DESIGN.md` wins.

## Problem

`libs/ui` ships no interactive component. The demo route `libs/ui/src/routes/+page.svelte` is scaffold. `libs/ui/src/lib/components/hello.svelte` has no consumer.

## Appetite

The second slice of the plan's two weeks.

## Solution

Three primitives land in `libs/ui`, shaped after the rexun `Button` and `FormField` at `/Users/ysf/Work/rexun/apps/website/src/lib/ui/`: props-driven, `class` and rest forwarded, one-word prop names. Paint and physics per `DESIGN.md`.

| Primitive | Shape                                                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `Button`  | one shape, `--q-r-md`; kinds `primary`, `secondary`, `ghost`; sizes `sm`, `md`, `lg`; `href` renders an anchor                       |
| `Input`   | the text input on the shared control-height ladder; `invalid` renders the error border and sets `aria-invalid`; it validates nothing |
| `Field`   | label, control, helper or error in one stack; the form owns `aria-describedby`                                                       |

This builds only the slice the site consumes. `loading`, icons, signals, tonal kinds, and `xs` wait for a consumer.

The demo route becomes a gallery of the three. `Hello` and its export in `libs/ui/src/lib/components/index.ts` go.

Done when: the kit builds; the gallery renders the three primitives in their kinds and sizes; the full tree builds and passes.

Drop-lever, per the pitch: if the batch runs long, the gallery sub-scope drops. The primitives never drop.

## No-gos

- No `Badge`, `Switch`, `Terminal`, `Card`, or `Dialog` primitive.
- No second button shape.
- No `loading`, icons, signals, tonal kinds, or `xs`.
- No token-sheet changes — the sheet landed in Phase .01; this phase consumes it.
- No homepage adoption — Phase .03.
- No skill-reference edits — out of scope for this mission (plan, R8).
- No Storybook stories. Not installed.
- Nothing outside `libs/ui`.
