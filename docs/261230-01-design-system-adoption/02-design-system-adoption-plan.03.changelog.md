# Phase .03: the homepage composes the kit primitives; no in-place button or input styling remains

## What changed

- `hero.svelte` — the two CTAs are `Button`: secondary anchor with `target`/`rel`, primary anchor to `#join-waitlist`; the gtag handlers and copy are unchanged.
- `footer.svelte` — the two fields are `Field` with `Field.Input`; helper text moves into `Field`, and `aria-describedby` targets the helper ids Field derives from the labels. The submit is `Button`. The form stays inert.
- `consent-banner.svelte` — Accept and Decline are `Button` (primary/secondary, `sm`). The aside pins `data-theme="dark"` and reads the always-dark tokens.
- `switch.svelte` — radius, height, and durations read tokens (`--q-r-sm`, `--q-control-h-xs`, `--q-dur-fast`); the 40px width stays a commented local literal. The switch stays route-local.
- `landing.css` — the in-place hero anchor rules are gone; the literals `12px`, `1.52rem`, and `1rem` map to tokens or die under utilities.
- `feature-list.svelte` — `h2`/`h3`/`p` carry the `q-title`/`q-lead`/`q-body`/`q-muted` utilities.
- `button.svelte` — `Props` declares `target` and `rel`; the runtime forwarded them since Phase .02, the type did not.

## Decisions

- `Button.Props` carries `Pick<HTMLAnchorAttributes, 'target' | 'rel'>`. Phase .02's rest cast already forwarded anchor attributes to the rendered `<a>`; the first consumer with `target`/`rel` (hero's external CTA) hit TS2353. Foreman licensed this one typing fix as Phase .02 debt; no other kit surface changed.
- The consent banner pins `data-theme="dark"`. The banner is an always-dark surface, and the pin makes `Button` tokens resolve dark without a primitive change. Decline is `secondary`: the banner and the hero do not show two primary CTAs at once (guardrail 2).
- The theme switch keeps its in-place styles. The plan's rabbit-hole list rules out a `Switch` primitive, and the "no direct control styling" success line yields to that ruling for utility-scope controls (foreman ruling). Its radius maps to `--q-r-sm`: 12px on a 24px track was a pill, which guardrail 5 forbids.
- The footer submit keeps its layout margin as an inline style on `Button`. Primitives carry no margins; composition owns spacing. A scoped rule cannot reach the child component's element, and `:global` is banned by repo convention.
- Responsive type: the mobile `h2` override (`1.52rem`) died; `q-title` holds `--q-fs-6` at all widths. The feature-list info paragraph keeps its mobile downshift through a `--q-fs-3` override — the nearest ladder step to the removed `1rem` literal.

## Baseline defects observed (not introduced here)

- `landing.css` sets `flex-direction: column` on `.feature-content` and the two featurelist data blocks with no `display: flex` on the same selectors. Inert today; candidates for cleanup in a later node.
- `Button` with both `href` and `disabled` forwards `disabled` onto the rendered `<a>` — invalid HTML, no effect. Consumers must not pair them until the primitive guards the branch.
