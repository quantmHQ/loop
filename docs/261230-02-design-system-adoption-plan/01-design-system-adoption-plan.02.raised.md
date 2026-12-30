# Phase .02 — kit batch — raised

## Boundary

This phase is P2 — kit batch, the second slice of the two-week appetite. It consumes what Phase .01 landed, and it hands Phase .03 a homepage that swaps by composition. `DESIGN.md` at the workspace root wins on any conflict.

- No `Badge`, `Switch`, `Terminal`, `Card`, or `Dialog` primitive.
- No second button shape.
- No `loading`, icons, signals, tonal kinds, or `xs`.
- No token-sheet changes — the sheet landed in Phase .01; this phase consumes it.
- No homepage adoption — Phase .03.
- No skill-reference edits — out of scope for this mission (plan, R8).
- No Storybook stories. Not installed.
- Nothing outside `libs/ui`.

The drop-lever cuts the gallery sub-scope only; the primitives never drop.

The worker fetches the material this document names but does not carry: the rexun `Button` and `FormField` sources at the path the brief gives, `DESIGN.md`, and the Phase .01 sheet.

## Goal

Turn the Phase .03 homepage adoption into a swap: compose the kit, invent nothing.

## Success

- The kit builds, and the full tree builds and passes.
- The gallery renders the three primitives in their kinds and sizes; `Hello` and its export are gone.
- The kit source holds no literal color, size, radius, or duration value.
- Button `sm`, `md`, `lg` and Input sit on shared control heights.
- The invalid input renders the error border and carries `aria-invalid`; each label associates with its control; the consuming form sets `aria-describedby`.
- Tab order reaches every control, each control operates, and focus stays visible.

## Ladder

### Rung 1 — Copy the reference slice

The primitives match the rexun reference on the slice the site consumes, and nothing else. The raw material is the rexun source read beside the new kit source, not from memory. The load-bearing assumption: the rexun shapes fit this repo's needs — the diff must show it, not assert it. The new signal is a surface diff that names every match and every divergence.

#### Rexun-shaped surface

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

The material is the rexun `Button` and `FormField` sources beside the new kit source. The signal is a prop, a name, a kind, a size, or a forwarding behavior present in one and absent from the other within the consumed slice.

##### Green

The surfaces match on the consumed slice. `class` and rest forward. Prop names are one word.

##### Red

A prop outside the brief's table appears, a table prop is missing, or a name carries two words. Stop: cut the surface back to the reference before any other move.

##### Judge

Design-systems engineering.

### Rung 2 — One ladder, one language

The kit paints only from the sheet. The controls share one height ladder and one focus treatment; no component re-makes a style decision. The raw material is the Phase .01 sheet and `DESIGN.md`'s paint rules. The load-bearing assumption: the sheet already carries every value the kit needs — the scan must prove it or surface the gap. The unreasonable target treated as reasonable: zero literals, not fewer. The new signal is a height readout that proves the shared ladder on a render.

#### Token-only paint

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

The material is the kit and gallery source. The signal is a color, size, radius, or duration expressed as a literal instead of a sheet name.

##### Green

Zero literals in the `libs/ui` source.

##### Red

One literal found. Stop: the kit is not the styling authority. The phase halts until every literal maps to a sheet name or the gap gets a ruling.

##### Judge

Design fidelity.

#### One control-height ladder

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

The material is the rendered primitives — the gallery route when it exists, otherwise a minimal render beside them. The signal is the height of each control at each size, read against the same rung of the ladder `DESIGN.md` defines.

##### Green

Button `sm`, `md`, `lg` and Input measure at shared heights.

##### Red

Two controls claim one rung and measure differently. Stop: re-derive from the sheet before any adoption.

##### Judge

Design fidelity.

### Rung 3 — The render proves the wiring

The primitives announce what they show, in the states the brief names. The raw material is the rendered gallery, not the source's intent. The load-bearing assumption: the brief's wiring claims — `aria-invalid`, `describedby` owned by the form — hold in a real render. The new signal is an association map read from the render.

#### Aria wiring

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

The material is the rendered gallery DOM. The signal is `aria-invalid` on the invalid input, the label–control association under each `Field`, and the description ids on the helper and error strings.

##### Green

Every association is present in the render.

##### Red

One association is missing. Stop: the primitive does not ship.

##### Judge

Accessibility engineering.

#### Keyboard pass

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

The material is the rendered gallery. The signal is a tab order that reaches every control, each control operating, and focus visible on each.

##### Green

Every control is reachable, operable, and visible on focus.

##### Red

A control is unreachable, inoperable, or invisible on focus. The gallery does not pass.

##### Judge

Accessibility engineering.

## Order

### Move 1 — Pull the material

Fetch the rexun `Button` and `FormField` sources, `DESIGN.md`, and the Phase .01 sheet before any code moves. Gate: the sheet is read-only; no token enters it. Stop: a conflict between the reference and the brief's table goes to `DESIGN.md`; if `DESIGN.md` does not settle it, stop for a ruling.

### Move 2 — Land the controls

Land `Button`, then `Input`, on the consumed slice only. Stop: a prop outside the brief's table trips the Rexun-shaped-surface Red and halts the move.

### Move 3 — Land `Field` and open the gallery

Land `Field`, swap the route to the gallery, and delete `Hello` and its export. Decision point: the batch runs long — apply the drop-lever and cut the gallery sub-scope; never cut a primitive. When the gallery is cut, the rung 3 material becomes a minimal render beside the primitives.

### Move 4 — Prove on the render

The proofs follow the changes they verify: the surface diff, the literal scan, the height readout, the association map, the keyboard pass. Stop: any Red halts the phase at its criterion.

### Move 5 — Green out

The bench runs the full tree. The phase lands when Success holds, with or without the gallery cut.

## Crew

### Design-systems engineering

Question answered: does the surface copy the reference without invention? Evidence contributed: the side-by-side diff naming matches and divergences against the rexun sources. Owns: Rexun-shaped surface.

### Design fidelity

Question answered: does the kit paint only from the sheet, on one ladder? Evidence contributed: the literal scan and the height readout. Conflict with accessibility engineering: fidelity wants the error border exactly as `DESIGN.md` paints it; accessibility wants the error carried by more than color. Ruling: the border carries the paint; the text and `aria-invalid` carry the meaning; both ship. Owns: Token-only paint; One control-height ladder.

### Accessibility engineering

Question answered: do the primitives announce what they show? Evidence contributed: the association map and the keyboard pass. Owns: Aria wiring; Keyboard pass.
