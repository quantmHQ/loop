# Phase .01 — token batch — raised

## Boundary

Phase 1 of 3 in the [adoption plan](./02-design-system-adoption-plan.md). The first slice of its two-week appetite, roughly half. This phase owns the sheet swap, the theme mechanism (plan, R2), and the mechanical swap of all ten consumer files (plan, R1). Phase 2 owns primitives, the gallery, and `Hello`'s removal; phase 3 owns homepage structure, `.q-*` adoption, and literal-value removal. Untouched by ruling: skill references (plan, R8), illustrations, z-index, prism colors. No copy, `data.json`, analytics, or logo change. No aliases, no component classes in the sheet, no new tokens (plan, R4); `toggle()` semantics are fixed (plan, R6). The file ceiling holds: `libs/ui/src/lib/theme.css`, `apps/www`, and the ten listed files. `DESIGN.md` at the workspace root wins every conflict. The archive claims no page here (plan, R7).

## Goal

Land every visitor in the right theme from the first painted frame, and hand phases 2 and 3 one sheet of names that provably covers every read the site makes.

## Success

- The sheet is the reference, with no alias and no component class.
- All ten files read new names per `DESIGN.md`; the only literals are the reads with no equivalent.
- The store writes `data-theme="dark"`; the comment names it; `toggle()` behaves as before.
- No old-name read and no undefined read remains anywhere in the tree.
- On the built output, all three visitor states resolve before hydration; the default canvas is light.
- The bench reports quality green, and one cold visit paints the right theme (Moves 5 and 6).

## Ladder

### Rung 1 — Swap clean

Hold the swap to the contract the plan already wrote: the sheet arrives as the reference, the ten files map by `DESIGN.md`, the theme path writes the attribute the contract names. The raw material is the reference stylesheet and `DESIGN.md`, fetched before the first edit, never reconstructed from memory. The load-bearing assumption, proved file by file: every old read has a nearest new equivalent or a safe literal. The new signal: the reads that became literals — the first record of where the sheet does not reach.

#### Swap follows the contract

The sheet, the ten files, and the mappings obey R1, R3, and R4 exactly.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

Read the edited files against the rules: the sheet's structure matches the reference one to one — primitives, nine ramps, light and dark blocks, type ladder, spacing, radius, motion, base rules, `.q-*` utilities, both `@font-face` blocks. No old name, alias, component class, or new token appears in the sheet. Every old read in the ten files maps to its nearest equivalent per `DESIGN.md`. The literals number exactly the reads with no equivalent, `--z-toast` among them. The `prismjs.css` reads match its pre-edit bytes.

##### Green

Every rule holds on the edited files. Baseline: the ten files read old names today.

##### Red

An alias that still resolves, an invented token, or a skipped mapping hides a migration that did not happen. The verdict is final: undo the invention and map again, or stop.

##### Judge

Design systems

#### Theme state contract

The store, its comment, and the pre-paint script write one mechanism: `data-theme="dark"`.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

Read the edited store, its comment, and `apps/www/src/app.html`: the store writes `data-theme="dark"` on `<html>`; the comment names that attribute as the sheet's key; the inline script applies the stored choice before first paint; `toggle()` keeps its collapse-to-explicit behavior (plan, R6).

##### Green

All four hold, and the `toggle()` source is unchanged. Baseline: the store writes `color-scheme` today, and SSR ships no attribute.

##### Red

A `toggle()` behavior change breaks the store's contract with its callers. The verdict is final: restore the semantics; only the written attribute and the pre-paint application change.

##### Judge

Rendering and hydration

### Rung 2 — Prove it right

Two proofs end the phase: the tree resolves, and the flash is gone. The raw material is the tree's own reads and the built output — not the brief's file table, not the source. The unreasonable targets, treated as reasonable: zero unresolved reads anywhere, zero wrong-theme frames ever. The assumption the material proves or breaks: the ten-file table lists every consumer, and script, store, and sheet resolve each visitor state the same way. The new signal: the coverage inventory — the sheet's de facto API surface, which phases 2 and 3 build on.

#### Whole-tree resolution

Every token read in the tree resolves to a name the sheet or the article stylesheet defines.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

Collect the set of names the tree reads and the set the sheet and article stylesheet define. The read set minus the defined set is empty, and no read uses the old vocabulary.

##### Green

The difference set is empty tree-wide. Baseline: the blog reads undefined names today, and `landing.css` reads `--color-1`, defined nowhere.

##### Red

Any unresolved read ships a style that silently falls back. The verdict is final: resolve it here, or stop for a boundary ruling when the read sits outside the ten files.

##### Judge

Front-end architecture

#### First-paint resolution

The built page resolves the right theme before any paint, for all three visitor states.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

On the built output: the no-preference state paints the light canvas; the OS-preference state resolves through the sheet's default blocks; the stored-dark state holds `data-theme="dark"` before first paint. Script, store, and sheet agree on all three.

##### Green

All three states resolve before hydration, and the no-preference canvas is light. Baseline: every page renders the CSS default until hydration today, and the no-preference canvas is dark.

##### Red

A state that resolves late or wrong ships the flash the Problem names. The verdict is final: fix the resolution order or stop; Move 6 confirms the seam live, once.

##### Judge

Rendering and hydration

## Order

### Move 1 — Contracts in hand

Fetch the reference stylesheet from the pitch's record and `DESIGN.md`. Stop: either is missing — the swap has no contract to hold.

### Move 2 — Read inventory

Scan the tree for token reads before any edit, and compare the hits with the brief's ten-file table. Stop: a read outside the ten files — file the boundary ruling before any edit.

### Move 3 — The mechanical swap

Replace `theme.css` with the reference, then re-point all ten files in one sweep: nearest equivalent per `DESIGN.md`, literal where none exists, `prismjs.css` verbatim. Stop: no equivalent and no safe literal for a read.

### Move 4 — The theme path

Write `data-theme="dark"` from the store, update the stale comment in the same edit, and add the pre-paint script to `app.html`. Stop: any `toggle()` semantic change.

### Move 5 — Proofs

Re-scan the tree: the difference set is empty. Build, then inspect the built output: all three visitor states resolve before hydration. Stop: any unresolved read, or any state that resolves late or wrong.

### Move 6 — Close

The bench runs quality on the build. Watch one cold visit paint the right theme, then report the literal list and the coverage inventory for phases 2 and 3. Stop: the live frame paints wrong.

## Crew

### Design systems

Answered: does the sheet stay the contract through the swap? Evidence: the plan's mapping rules (R4) and its reason for the no-alias rule — a name that still resolves hides a migration that did not happen. Owns Swap follows the contract. No conflict with the other fields.

### Front-end architecture

Answered: does every read resolve, and is the ten-file table the whole truth? Evidence: set algebra on the tree's reads against the defined names. The brief says "no old-name read remains anywhere" while its table names ten — the conflict stands: the scan runs tree-wide, and a hit outside the ten files stops for a ruling instead of widening the edit. Owns Whole-tree resolution. The build is not a criterion; the bench `quality` check owns it.

### Rendering and hydration

Answered: does the first painted frame match the visitor's state, before hydration? Evidence: the flash the Problem names, proved synthetically on the built output — the live run is one observation at close, not an instrument. Owns Theme state contract and First-paint resolution. No conflict: the rewritten attribute and the untouched `toggle()` semantics (R6) agree.
