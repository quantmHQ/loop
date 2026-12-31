# Phase .03 — homepage — raised

## Boundary

Tier: code. The phase covers the homepage in `apps/www` and nothing else. The knowledge archive claims no page here (governing plan, R7).

Dependency: Phase .01 landed the token sheet and the alias swap; Phase .02 landed `Button`, `Input`, and `Field` in `libs/ui`. This phase is structural adoption only and changes no kit.

Contract: [DESIGN.md](../../DESIGN.md) at the workspace root wins on any conflict. Governing plan: [02-design-system-adoption-plan.md](./02-design-system-adoption-plan.md).

Appetite: the third slice of the plan's two weeks; the raised checks fit inside it.

Other authorities fix the rest: copy, `data.json`, analytics, and logo paths belong to ADR-261228-01 and do not move. The waitlist form stays inert (ADR-261226-01). No sticky navigation. No `sveltekit-superforms`. No skill-reference edits (plan, R8). The mismatch class ADR-261226-01 records stays unrepaired unless this phase's markup adds an instance.

Material to fetch before work starts: the Phase .02 primitive definitions, the `DESIGN.md` vocabulary, and the ADR-261226-01 mismatch record.

## Goal

Prove the design system alone expresses a full page, so every page after this one composes the kit instead of restyling controls.

## Success

- Every button and input rendering in the inventory maps to one primitive configuration, and none stays unmapped. (Criterion: Rendering-to-primitive mapping)
- The homepage source sets no padding, radius, or font size on any button or input directly. (Criterion: No direct control styling)
- The before-and-after comparison shows only differences the `DESIGN.md` vocabulary explains. (Criterion: Only intended differences)
- The homepage boots with no mismatch instance beyond the recorded class. (Criterion: No new mismatch instance)
- The bench stays green — format, lint, typecheck, build — in and out. (Plan gate: green in, green out)

## Ladder

### Rung 1 — Swap every control onto the primitives

The standard: all six button renderings and both input renderings compose `Button` or `Field` with `Input`, and no control keeps styling the page sets directly. The raw material is the homepage source and the landed primitive definitions. The load-bearing assumption — one primitive set expresses all eight renderings — proves or breaks itself before any swap starts, so the phase never hits a mid-swap dead end.

#### Rendering-to-primitive mapping

Every button and input rendering carries a primitive configuration before any swap starts.

##### Owner

`agent`.

##### Lifetime

`ephemeral`.

##### Check

The signal is a complete map: every rendering in the source inventory names the `Button` kind and size, or the `Field` with `Input` configuration, that replaces it. The material is the homepage source and the fetched primitive definitions.

##### Green

The map covers every rendering in the inventory with exactly one configuration each.

##### Red

A rendering matches no primitive configuration. Circuit breaker: record the gap as a kit finding, route it to the governing plan, and drop that control from this phase. The page never styles the control in place, and this verdict is never argued down.

##### Judge

Design-system steward. Reads the inventory, the map, and the primitive definitions at the Move 1 gate.

#### No direct control styling

After the swap, no button or input receives styling the page sets directly.

##### Owner

`agent`.

##### Lifetime

`ephemeral`.

##### Check

The signal is absence in the homepage source: no declaration sets padding, radius, or font size on a button or an input outside primitive composition. The material is the after-state source, against the baseline that carried its own values on all eight renderings.

##### Green

Zero direct control declarations remain on the homepage.

##### Red

A direct control declaration survives. That control never moved, and the phase stays open until it is gone.

##### Judge

Process engineer. Reads the after-state source at the Move 3 gate, and judges the absence from source, never from sight.

### Rung 2 — Prove the swap changes only what the system intends

The standard: the phase moves no pixel and no boot behavior beyond the differences the design system intends. The raw material is a local before-and-after comparison and one boot observation; no live deployment learns more than this page shows locally. The unreasonable target — zero unexplained differences — treats itself as reasonable because the alias swap already landed and the structural swap should stay visually conservative.

#### Only intended differences

Every difference between the before and after homepage traces to the design system's vocabulary.

##### Owner

`agent`.

##### Lifetime

`ephemeral`.

##### Check

The signal is a comparison of the Move 1 before capture against the after state: every observed difference names the primitive or utility behavior that explains it. The material is the two local renders.

##### Green

No difference stays unexplained.

##### Red

An unexplained difference is a regression the swap introduced. The phase stays open until the change maps to intent or reverts.

##### Judge

Regression analyst. Reads the before capture, the after state, and the comparison at the Move 3 gate.

#### No new mismatch instance

The new markup adds nothing to the recorded mismatch class.

##### Owner

`agent`.

##### Lifetime

`ephemeral`.

##### Check

The signal is one boot observation of the after-state homepage, read against the fetched mismatch record. The material is the local boot and the mismatch record.

##### Green

The boot shows no mismatch instance beyond the recorded class.

##### Red

The new markup introduces an instance. Circuit breaker: withdraw the markup that caused it, and return that control to the Move 1 mapping decision. Never argue the instance down.

##### Judge

Regression analyst. Reads the boot observation and the mismatch record at the Move 3 gate.

## Order

### Move 1 — Capture the baseline and pass the mapping gate

Capture the homepage's before state. Inventory every button and input rendering in its source. Map each rendering to one primitive configuration against the fetched primitive definitions. The mapping criterion judges at this gate; an unmapped rendering fires its Red — record the kit finding, route it to the governing plan, and drop that control from this phase.

### Move 2 — Swap the controls and adopt the utilities

Move the hero's two CTAs, the footer submit, and the consent banner's two buttons onto `Button`, per the Move 1 map. Move the footer's two inputs onto `Field` with `Input`. Take the theme switch, the nav, the feature blocks, and the footer onto the `.q-*` utilities; their literal values go. Nothing the Boundary fixes moves.

### Move 3 — Verify and land

Run the three after-checks: the source-absence scan, the before-and-after comparison, and the boot observation. An unexplained difference or a new mismatch instance returns the offending change to the Move 1 mapping decision; a surviving direct declaration keeps the phase open. The bench's green closes the phase.

## Crew

### Design-system steward

Asked whether the landed primitives express every homepage control without exception. The evidence is the brief's own problem — six button renderings with distinct padding, radius, and font sizes — so the mapping checks that belief on the page's raw material before any swap. Conflict: none; an exception routes to the governing plan, never into the page. Owns: Rendering-to-primitive mapping.

### Process engineer

Asked when done becomes decidable without a judgment call. The evidence is the gate order: the baseline precedes the swap, the absence reads from source and never from sight, and every stop rule cites the criterion whose Red carries it. Owns: No direct control styling.

### Regression analyst

Asked what proves the swap changes only what the system intends. The evidence is one local comparison and one local boot — the operator discipline keeps every instrument synthetic. Conflict: none; the comparison bounds itself to the design system's vocabulary, so intended primitive behavior never reads as regression. Owns: Only intended differences; No new mismatch instance.
