# Adopting the quantm.io design system: implementation plan

Date: 2026-12-30. Status: plan.

Source pitch: [01-design-system-adoption.md](./01-design-system-adoption.md). Contract: [DESIGN.md](../../DESIGN.md) at the workspace root. On any conflict, `DESIGN.md` wins.

## Problem

The homepage styles every button and input in place: six button renderings across three files, two input renderings. `libs/ui` ships no interactive component. The token sheet is one 781-line file with old names; the blog inherits element rules from it and reads tokens the sheet does not define. The theme store writes `color-scheme` on `<html>`, SSR ships no attribute, and every page renders the CSS default until hydration. `Hello` has no consumer. Two skill references teach the old tokens, the old five state names, and dark as the default.

Demand lines, each mapped:

| Demand                                             | Phase                                                    |
| -------------------------------------------------- | -------------------------------------------------------- |
| No interactive primitives in the kit               | Phase 2                                                  |
| Old token sheet; old names across ten files        | Phase 1                                                  |
| Theme flips at hydration; served page unthemed     | Phase 1                                                  |
| Blog inherits element rules; reads undefined names | Phase 1                                                  |
| Homepage styled in place                           | Phase 3                                                  |
| `Hello` unconsumed; scaffold demo route            | Phase 2                                                  |
| Skill references teach the removed system          | Unmet by ruling: prompts/skills are out of scope         |
| Illustrations on baked hex                         | Unmet by ruling: rabbit hole, separate decision          |
| Homepage copy                                      | Unmet by ruling: owned by ADR-261228-01                  |
| Waitlist form inert                                | Unmet by ruling: ADR-261226-01 stands; restyled in place |

## Appetite

Two weeks, per the pitch. The order is fixed by dependency: tokens, then primitives, then the homepage. Drop-lever: the showcase gallery route in `libs/ui` is the one part that can drop.

## Rulings

Rulings settle what the pitch left open. Verified against the tree on 2026-12-30.

### R1: The vocabulary swap rides with the sheet

The no-alias no-go means every old-name read breaks when the sheet lands. Ten files consume old names — wider than the pitch's facts table implies:

`app.css`, `(public)/+layout.svelte`, `(public)/landing.css`, `(public)/footer.svelte`, `(public)/header.svelte`, `(public)/switch.svelte`, `(public)/blog/blog.css`, `(public)/blog/pill.svelte`, `(public)/blog/[slug]/style.css`, `(public)/blog/[slug]/prismjs.css`.

Phase 1 carries the full mechanical swap of all ten files. Phase 3 keeps the pitch's structural scope: primitives, `.q-*` utilities, literal-value removal.

### R2: The theme mechanism rides with the sheet

The light-first sheet without the `data-theme` writer strands stored dark choices. Sheet, store change, and pre-paint script land in one phase — Phase 1.

### R3: The blog states its own rules

The new sheet carries no element rules. The article stylesheet states its own heading, prose, and code rules, and defines every name it reads beyond the shared sheet: the ten `--code-*` names, `--highlight`, `--brand`, `--focus`, `--surface-1`. `prismjs.css` keeps its reads verbatim — the pitch rules the prism theme stays as it is.

### R4: No invented tokens during the swap

The swap maps each old read to its nearest new equivalent per `DESIGN.md`. Where the new sheet has no equivalent — `--z-toast`, the status sets — a local literal replaces the read. No new token enters the sheet.

### R5: The gallery folds into the primitives phase

The gallery has no gate of its own, shares the kit's files and skill, and is too small for its own phase. The pitch's drop-lever stays attached to that sub-scope.

### R6: Store semantics are untouched

`toggle()` keeps its collapse-to-explicit behavior. Only the written attribute and the pre-paint application change. The store comment that names `color-scheme` as the sheet's key goes stale and is updated in Phase 1.

### R7: The phases are un-domained

The knowledge archive covers the quantm engine only. No page claims the design system, the site, the kit, or the skill references; every engine page disowns them by scope. No phase cites a wiki page, and this plan prescribes no wiki updates.

### R8: Prompts and skills are out of scope

The pitch's website-skill section is unmet by ruling: prompts and skills are out of scope for this mission. The two references stay stale until a sanctioned prompt-side mission takes them. No phase plans them.

## Solution

The kit becomes the single styling authority. One sheet, built from the record's reference stylesheet [assets/colors-and-type.css](./assets/colors-and-type.css): primitives, nine ramps, light and dark blocks, type ladder, spacing, radius, motion, base rules, `.q-*` utilities, and the two Google Fonts `@font-face` blocks. Light is the default; dark is `data-theme="dark"` on `<html>`; the OS preference applies when the attribute is absent; a pre-paint script applies the stored choice. Old names leave with no aliases.

Three primitives carry all interactive styling. `Button` — one shape, `--q-r-md`, kinds `primary`/`secondary`/`ghost`, sizes `sm`/`md`/`lg`, `href` renders an anchor. `Input` — the shared control-height ladder, `invalid` renders the error border and `aria-invalid`, validates nothing. `Field` — label, control, helper or error in one stack; the form owns `aria-describedby`. Shaped after the rexun `Button` and `FormField`; only the slice the site consumes. Routes compose them; no in-place button or input styling remains on the homepage. The blog styles its own prose on the same tokens.

### Phases

| Phase            | Candidates                                  | Tier | Domain                  | Goal                                                                                                                              |
| ---------------- | ------------------------------------------- | ---- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| P1 — token batch | token-sheet, theme-mechanism, blog-adoption | code | none — un-domained (R7) | The site runs on the new vocabulary: sheet replaced, theme mechanism live, all ten files re-pointed, blog styled by its own rules |
| P2 — kit batch   | ui-primitives, kit-gallery                  | code | none — un-domained (R7) | `Button`, `Input`, `Field` land in the kit; the demo route galleries them; `Hello` goes                                           |
| P3 — homepage    | homepage-adoption                           | code | none — un-domained (R7) | Homepage controls are primitives; `.q-*` utilities in place; literal values gone                                                  |

Dependency DAG:

```text
P1 ──▶ P2 ──▶ P3
 │          ▲
 │          │
 └──────────┘   (P3 depends on P1 and P2)
```

Every phase lands green in and green out: it starts on the tree its predecessors landed, and its done-when includes the full tree building and passing.

#### Phase 1 — token batch (code)

- Replace `libs/ui/src/lib/theme.css` with the reference stylesheet, verbatim in structure: old tokens leave with no aliases.
- Store writes `data-theme="dark"` on `<html>`; the inline script in `apps/www/src/app.html` applies the stored choice before first paint.
- Re-point all ten consumer files (R1); map by `DESIGN.md`; local literals where no equivalent exists (R4).
- Blog: own heading, prose, and code rules; defines the names it reads (R3); code blocks take the terminal-panel ground.
- Done when: the tree builds and passes; no old-name read remains anywhere; the one product-visible change — no stored choice and no OS preference moves from the dark canvas to the light one — is shipped.

#### Phase 2 — kit batch (code)

- `Button`, `Input`, `Field` in `libs/ui`, shaped per the pitch: props-driven, `class` and rest forwarded, one-word prop names. No `loading`, icons, signals, tonal kinds, or `xs` — they wait for a consumer.
- The demo route `libs/ui/src/routes/+page.svelte` becomes a gallery of the three. `libs/ui/src/lib/components/hello.svelte` and its export go.
- Done when: the kit builds; the gallery renders the three primitives; the tree is green.
- Drop-lever: the gallery sub-scope drops if the batch runs long (pitch verbatim); the primitives never drop.

#### Phase 3 — homepage (code)

- Hero's two CTAs, footer submit, consent banner's two buttons become `Button`. Footer's two inputs become `Field` with `Input`.
- Theme switch, nav, feature blocks, footer take the `.q-*` utilities; their literal values go. The alias swap already landed in Phase 1 (R1).
- Copy, `data.json`, analytics calls, and logo path data are not part of this.
- Done when: the homepage composes the primitives; no in-place button or input styling remains; the tree is green.

## Stale

The knowledge archive makes no claims about the design-system area — absence, not staleness; nothing to correct there. The stale guidance lives in the theme store's comment naming `color-scheme` as the sheet's key (Phase 1 fixes it) and in the two skill references — out of scope by ruling (R8); they stay stale.

## Rabbit holes

Carried verbatim from the pitch. None of this is planned:

- A `Badge`, `Switch`, `Terminal`, `Card` or `Dialog` primitive. The switch and the blog pill are restyled in place.
- Sticky navigation. `DESIGN.md` specifies it; the header sits inside the layout's inline padding, so it is a layout change.
- The `data-leading` dials, the `--q-status-*` set and `q-badge--*` on the site. The site shows no release status.
- Recoloring the illustrations to the registered ramps. Separate decision.
- A z-index scale. Two overlays exist on the site.
- Prism theme colors against the ramps.
- `sveltekit-superforms` for a form that does not submit.
- The homepage copy, which belongs to ADR-261228-01.
- The hydration-mismatch class recorded in the ADR-261226-01 analysis, unless the new markup introduces it.
- Storybook stories. Not installed.

## No-gos

Carried verbatim from the pitch:

- No alias from an old token name to a new one. A name that still resolves hides a migration that did not happen.
- No component classes in the token sheet. Component styles live in components.
- No second button shape.
- No copy, data, analytics or logo changes.
- Nothing outside `libs/ui`, `apps/www` and the website skill.
