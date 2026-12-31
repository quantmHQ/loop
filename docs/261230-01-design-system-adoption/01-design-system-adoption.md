# Adopting the quantm.io design system: tokens, two primitives, the homepage

Date: 2026-12-30. Status: pitch.

Contract: [DESIGN.md](../../DESIGN.md) at the workspace root. On any conflict between this pitch and `DESIGN.md`, `DESIGN.md` wins.

## Problem

The homepage at `apps/www` runs on the tokens lifted from `quantm/web`: a dark-first Open Props scale, 5px radii, blue links, and a hand-drawn cyan. `libs/ui` ships no interactive component, so every button and input on the site is styled in place. The homepage has six button renderings across three files and two input renderings, each with its own padding, radius and font size.

The design system now exists. Nothing in the workspace reads it.

Facts about the current state, so nobody digs for them:

| Fact                                                                                                                                          | Where                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| The token sheet is one 781-line file. `apps/www` is its only consumer of custom properties                                                    | `libs/ui/src/lib/theme.css`                                                                            |
| The illustrations use no custom properties, only baked hex. They are unaffected by a token change                                             | `libs/ui/src/lib/illustrations/`                                                                       |
| The old sheet styles `h1`–`h6`, `p`, `button`, lists and inputs as elements. The blog article inherits its heading and prose defaults from it | `apps/www/src/routes/(public)/blog/[slug]/style.css`                                                   |
| The blog reads tokens that are defined nowhere: `--code-*` (ten names), `--size-content-4`. `landing.css` reads `--color-1`, also undefined   | `blog/[slug]/style.css`, `landing.css`                                                                 |
| The theme store writes `color-scheme` on `<html>`. SSR emits no attribute, so the served page is in the CSS default until hydration           | `apps/www/src/lib/stores/theme.svelte.ts`                                                              |
| `Hello` has no consumer                                                                                                                       | `libs/ui/src/lib/components/hello.svelte`                                                              |
| Two skill references describe the old tokens, the old five state names, and dark as the default                                               | `.agents/skills/website/references/styling.md`, `components.md`                                        |
| The waitlist form is inert by an earlier ruling; the HubSpot call and reCAPTCHA were not lifted                                               | `footer.svelte`, [ADR-261226-01](../261226-01-sveltekit-modern-tooling/01-sveltekit-modern-tooling.md) |
| The homepage copy is being rewritten separately                                                                                               | [ADR-261228-01](../261228-01-website-content-strategy/01-website-content-strategy.md)                  |

## Appetite

Two weeks.

The order is fixed by dependency: tokens, then primitives, then the homepage. The blog routes migrate in the same batch as the tokens, because deleting the old tokens breaks them. The skill references are corrected in the same batch, because they would teach the next agent the system this pitch removes.

If the batch runs long, the showcase route in `libs/ui` is the one thing that can drop.

## Solution

### The token sheet

`libs/ui/src/lib/theme.css` becomes the kit's sheet. The reference copy is [assets/colors-and-type.css](./assets/colors-and-type.css) in this record: the primitives, the nine ramps, the light and dark blocks, the type ladder, spacing, radius, motion, the base rules and the `.q-*` utilities. Its `@font-face` blocks load Lexend and Courier Prime from the Google Fonts CDN, so no font dependency enters. The old tokens leave with no aliases.

Theme follows `DESIGN.md`: light is the default, dark is `data-theme="dark"` on `<html>`, and the OS preference applies when the attribute is absent. The store writes that attribute, and a small inline script in `app.html` applies the stored choice before first paint. Visitors with no stored choice and no OS preference move from the dark canvas to the light one. That is the product-visible change in this pitch.

### Three primitives in `libs/ui`

| Primitive | What it is                                                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`  | one shape, `--q-r-md`; kinds `primary`, `secondary`, `ghost`; sizes `sm`, `md`, `lg`; `href` renders an anchor. Paint and physics per `DESIGN.md` |
| `Input`   | the text input on the shared control-height ladder; `invalid` renders the error border and `aria-invalid`. It validates nothing                   |
| `Field`   | label, control, helper or error in one stack. The form owns `aria-describedby`                                                                    |

The rexun `Button` and `FormField` at `/Users/ysf/Work/rexun/apps/website/src/lib/ui/` are the shape of the target: props-driven, `class` and rest forwarded, one-word prop names. This pitch builds only the slice the site consumes. `loading`, icons, signals, tonal kinds and `xs` wait for a consumer.

The scaffold demo route in `libs/ui` becomes a gallery of the three, and `Hello` goes.

### The homepage

`apps/www/src/routes/(public)/` adopts the primitives and the tokens. The hero's two CTAs, the footer submit and the consent banner's two buttons become `Button`. The footer's two inputs become `Field` with `Input`. The theme switch, the nav, the feature blocks and the footer take the `--q-*` aliases and the `.q-*` utilities, and their literal values go. Copy, `data.json`, the analytics calls and the logo path data are not part of this.

### The blog routes

The blog comes onto the same tokens. Because the new sheet carries no element rules, the article stylesheet states its own heading, prose and code rules. Code blocks take the terminal-panel ground from `DESIGN.md`. The prism syntax theme stays as it is.

### The website skill

The two references describe the `--q-*` tokens, the `[data-theme]` mechanism and the kinds each primitive has.

## Rabbit holes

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

- No alias from an old token name to a new one. A name that still resolves hides a migration that did not happen.
- No component classes in the token sheet. Component styles live in components.
- No second button shape.
- No copy, data, analytics or logo changes.
- Nothing outside `libs/ui`, `apps/www` and the website skill.
