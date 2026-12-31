# Phase .01 — token batch

- Tier: code
- Domain: none — the knowledge archive is engine-scoped and claims no page here (governing plan, R7)
- Dependency: none
- Governing plan: [02-design-system-adoption-plan.md](./02-design-system-adoption-plan.md)

Contract: [DESIGN.md](../../DESIGN.md) at the workspace root. On any conflict, `DESIGN.md` wins.

## Problem

`libs/ui/src/lib/theme.css` is one 781-line sheet of old token names. `apps/www` is its only consumer, across ten files. The blog article inherits its heading and prose defaults from the sheet's element rules and reads names the sheet does not define. The theme store writes `color-scheme` on `<html>`; SSR ships no attribute; every served page renders the CSS default until hydration.

## Appetite

The first slice of the plan's two weeks — roughly half.

## Solution

Replace the sheet with the reference stylesheet [assets/colors-and-type.css](./assets/colors-and-type.css) from this record, keeping its structure: the primitives, the nine ramps, the light and dark blocks, the type ladder, spacing, radius, motion, the base rules, the `.q-*` utilities, and the two `@font-face` blocks from the Google Fonts CDN. Old tokens leave with no aliases.

Theme follows `DESIGN.md`: light is the default; dark is `data-theme="dark"` on `<html>`; the OS preference applies when the attribute is absent. The store writes that attribute, and a small inline script in `apps/www/src/app.html` applies the stored choice before first paint. The store comment naming `color-scheme` as the sheet's key is updated in the same edit (plan, R6).

Re-point all ten consumer files (plan, R1):

| File                                                   | Notes                                                        |
| ------------------------------------------------------ | ------------------------------------------------------------ |
| `apps/www/src/app.css`                                 | one read: `--font-sans`                                      |
| `apps/www/src/routes/(public)/+layout.svelte`          | toast styles; `--z-toast` becomes a local literal (plan, R4) |
| `apps/www/src/routes/(public)/landing.css`             | reads undefined `--color-1` today                            |
| `apps/www/src/routes/(public)/footer.svelte`           | brand accents map via `DESIGN.md`                            |
| `apps/www/src/routes/(public)/header.svelte`           | nav spacing and ink                                          |
| `apps/www/src/routes/(public)/switch.svelte`           | two reads                                                    |
| `apps/www/src/routes/(public)/blog/blog.css`           | list styles                                                  |
| `apps/www/src/routes/(public)/blog/pill.svelte`        | reads `--focus`                                              |
| `apps/www/src/routes/(public)/blog/[slug]/style.css`   | reads `--code-*`, `--highlight`, `--brand`, `--surface-1`    |
| `apps/www/src/routes/(public)/blog/[slug]/prismjs.css` | reads only; keep the reads verbatim (plan, R3)               |

Map each old read to its nearest new equivalent per `DESIGN.md`. Where the new sheet has no equivalent, a local literal replaces the read; no new token enters the sheet (plan, R4).

The blog states its own rules: heading, prose, and code rules in the article stylesheet; the stylesheet defines every name it reads beyond the shared sheet — the ten `--code-*` names, `--highlight`, `--brand`, `--focus`, `--surface-1` (plan, R3). Code blocks take the terminal-panel ground from `DESIGN.md`. The prism syntax theme stays as it is.

Done when: the full tree builds and passes; no old-name read remains anywhere; the one product-visible change — a visitor with no stored choice and no OS preference moves from the dark canvas to the light one — is shipped.

## No-gos

- No alias from an old token name to a new one.
- No component classes in the token sheet.
- No primitives work — that is Phase .02.
- No homepage structural adoption — primitives, `.q-*` utilities, and literal-value removal are Phase .03.
- No skill-reference edits — out of scope for this mission (plan, R8).
- No recoloring the illustrations; no z-index scale; no prism theme colors against the ramps.
- No copy, `data.json`, analytics, or logo changes.
- No change to the store's `toggle()` semantics — only the written attribute and the pre-paint application change.
- Nothing outside `libs/ui` (theme.css), `apps/www`, and this phase's list of files.
