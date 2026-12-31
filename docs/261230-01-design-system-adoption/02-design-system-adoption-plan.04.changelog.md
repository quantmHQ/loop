# Phase .04 changelog — the audit landed, the fixes held, the kit gained the icon channel

Date: 2026-12-31. Status: changelog. Node: `04-audit` of the design-system adoption plan. Authority: the audit record (`04-audit.md`) and the round-4 bench verdict.

## What changed

### The record

- `04-audit.md` — new. The adopted system audited by Impeccable and Hallmark at 1440/390, light and dark; both reports verbatim; the record is the phase's proposal.
- `04-audit.dump.md` — new. Recon grounding: every finding pinned to file:line, the rexun icon implementation verbatim, the spec shapes verbatim.
- `03-scale-ruling.md` — new. The phase .01 size-vocabulary ruling, recorded as its own document.

### The kit

- `libs/ui/src/lib/icon/icon.svelte` — new. The kit Icon: `@iconify/svelte` wrapper, registry lookup, `SVGAttributes` passthrough, numeric `size` (default 24). Ships SSR; no browser gate.
- `libs/ui/src/lib/icon/icons.json` — new. Generated registry: eight aliases, one-line `{"icons":{…}}`, self-presenting bodies, stamped dimensions. Build output; gitignored.
- `libs/ui/tools/gen-icons.cjs` — new. The rexun-shape generator: `getIcons` extraction, set dimensions stamped per entry, warn-not-fail, one-line write.
- `libs/ui/project.json` — `gen-icons` target, cached, true declared output path; `serve` and `build` depend on it.
- `libs/ui/package.json` — `@iconify/svelte`, `@iconify/utils`, and the two collections in devDependencies. Rexun's placement: the owning package declares them.
- `libs/ui/.gitignore` — the generated registry ignored.
- `libs/ui/src/lib/components/button.svelte` — `icon` axis: an alias renders the kit glyph and squares the control; glyph at 16.
- `libs/ui/src/lib/components/index.ts` — `Icon` on the barrel.
- `button.yaml`, `field.yaml`, `input.yaml`, `_skips.yaml` — new. Component contracts on rexun's grammar; the icon skip carries the honesty citation.
- Root `package.json` — the collections left the root; `libs/ui` owns the icon surface.
- `apps/www/package.json` — `lucide-svelte` and `@icons-pack/svelte-simple-icons` removed. No third-party icon import remains in any source file.

### The site

- `header.svelte` — logo link named (`aria-label="quantm home"`); logo svg hidden; social anchors ride the kit Icon; header at 64px.
- `logo.svelte` — underscore fill on `var(--q-accent)`; svg `aria-hidden`.
- `switch.svelte` — kit Icon sun/moon at 18; the chrome stays route-local.
- `footer.svelte` — the waitlist form is the band: always-dark `--q-ink`, `--q-r-lg`, theme-pinned subtree; email validates on blur and clears on edit with the Field error contract; `© quantm` lowercase; the h4 lost its exclamation.
- `landing.css` — hero display tracking-tight; sections at 64px; feature icons off cyan onto `--q-text-muted`.
- `feature-list.svelte` — highlight H3s to `.q-heading` (20/24/600).
- `feature-list-icon.svelte` — decorative icons `aria-hidden`.
- `blog/+page.svelte` — shell on `.q-container`; the page title visible at `.q-title`; meta icons on the kit Icon.
- `blog/blog.css` — excerpt bounded at `var(--q-measure)`; the 40rem cap gone.
- `blog/[slug]/+page.svelte` — shell on `.q-container`; the dead `href="#"` expert CTA removed; scroll-to-top rebuilt on the kit Button (`icon="chevronup"`, lg, secondary); meta icons on the kit Icon.
- `blog/[slug]/style.css` — article measure `var(--q-measure)`; post H1 at 600 + `--q-tracking-tight`; `pre` on Courier Prime 15/24 tabular-nums through a higher-specificity article rule; `prismjs.css` byte-intact; the hand-styled CTA and scroll-to-top blocks removed.
- `content/golang-channels.md`, `content/golang-sync.md` — eight images: honest alts and `loading="lazy"`.

## Decisions

- The audit record is the proposal; its six recommended actions were the orders. Standing rulings governed: sticky nav, waitlist inertness, and copy ownership stayed ruled; the nav re-expression shipped as the 64px geometry subset only.
- The icon channel executes the pitch's own rexun pointer: rexun's generator shape, `@iconify/svelte` wrapper, registry-as-build-output, cached nx target with a true declared output path. The rexun output-path defect is not carried.
- No browser gate. The gate is rexun's app-side choice; the bench red (client-only chrome, JS-off invisibility) dropped it. Icons ship in server HTML; the hydration record holds.
- The consumer API is numeric `size` on one prop. The registry owns the icon vocabulary; Button's contract defers to it.
- The expert CTA took the remove branch of "make or remove": a dead `href="#"` competing with the waitlist primary.
- The band pins `data-theme="dark"` on the form — the consent banner's established always-dark mechanism — rather than new tokens or a new primitive.
- Fonts stay on the sheet's gstatic delivery. Self-hosting was halted by the command ban (no dependency install or binary vendoring from this seat).

## Out-of-set ledger

- Post images moved from markdown to HTML `img` to carry `loading="lazy"`; alt text is topic-grounded for lead illustrations and empty for output screenshots redundant behind their `Output:` labels.
- The two `40rem` rem reads died into `var(--q-measure)` under the scale ruling.
- The scroll-to-top hand-styled control became the icon Button variant's first consumer; its bespoke styles left with it.
- Cross-record formatting passes (`DESIGN.md`, `261222-02`, `261225-01`, `261228-01`) and the `261226-01` dump refresh rode the tree from docblock and foreman surfaces; no token or contract changed in them.
