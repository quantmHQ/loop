# Phase 7: Runtime parity — the site shell, container, theme substrate, and component deltas reach 1:1 with the served reference

## What changed

- `apps/www/src/routes/(public)/+layout.svelte` — the page container (`.layout`: 1440px centered grid, `--size-8` inline inset, safe-area bottom padding) wraps all routes; a skip link targets `#main`; the theme store starts on mount.
- `apps/www/src/routes/(public)/header.svelte` — the site header: Logo, About/Contact/Blog navigation, the theme toggle, social icons with `social_click` events.
- `apps/www/src/routes/(public)/footer.svelte` — the site footer: intro copy, the waitlist form surface, the legal bar.
- `apps/www/src/routes/(public)/logo.svelte` — the Logo SVG (type paths plus the animated prompt rect).
- `apps/www/src/routes/(public)/switch.svelte` — the theme toggle button (Moon/Sun, aria-label "Toggle theme").
- `apps/www/src/lib/stores/theme.svelte.ts` — the theme store: reads JSON-encoded `qtm.theme` from localStorage, writes the `color-scheme` attribute on `<html>`, toggles light and dark.
- `apps/www/src/routes/(public)/hero.svelte` — the "Join the Waitlist!" teal CTA; both hero actions send `banner_click`.
- `apps/www/src/routes/(public)/landing.css` — the primary CTA style (`--quantm-green` on `--quantm-blue`).
- `apps/www/src/routes/(public)/blog/[slug]/+layout.svelte` — import order: `style.css` before `prismjs.css`; at equal specificity the later import wins, so classed code takes the prism colors.
- `apps/www/src/routes/(public)/blog/[slug]/style.css` — `pre code` takes `--code-text` and `--code-bg`; the "Talk to an Expert" action styles.
- `apps/www/src/routes/(public)/blog/[slug]/+page.svelte` — the "Talk to An Expert" action under the table of contents.
- `libs/ui/src/lib/theme.css` — the open-props scale vendored as declarations (~125 names: size steps, radii, shadows with color and strength, layers, font stacks); the live `--size-relative-4` consumer now resolves.
- `apps/www/package.json`, `pnpm-lock.yaml` — `@icons-pack/svelte-simple-icons` enters through pnpm.

## Decisions

- The operative reference pin is `b4f6c85`, the served checkout, not the plan's `1196ea5` grounding. The shell lifts follow `b4f6c85`; the analysis measured that pin.
- The waitlist form, the reCAPTCHA notice, and the legal links are rendered surfaces only. HubSpot, reCAPTCHA verification, and the legal pages stay on the plan's Not-lifted table. The legal links and the expert action point at inert `#` fragments: the prerenderer follows every anchor, and a dangling route aborts the build.
- The theme store follows the consent-store pattern; `svelte-persisted-store` does not enter. The store writes `color-scheme="system"` as an attribute value — the reference's measured mechanism — instead of removing the attribute; no attribute block matches it, and the media path governs.
- Dark shadow values did not change. The reference holds base alphas in `:root` and raised alphas only under `[color-scheme='dark']` — the structure the Phase 2 lift already carried. The store closes the shadow delta: forced dark selects the attribute block.
- The code font stays `monospace`; the reference hardcodes it in its prism stylesheet. `--font-mono` is declared for token coverage only.
- `&-` generation does not survive Svelte scoping in component style blocks. The compiler cannot resolve the ampersand-suffix form, flags the selector unused, and strips it from the served CSS. Flat class selectors are the correct form inside components; `&-` generation remains correct in plain CSS files, where postcss-nested runs.

## Out-of-set ledger

- No `shell.css` file. The website skill mandates component styles in scoped `<style lang="postcss">` blocks; the container sits in the layout's style block, the shell styles in their components.
- `--ease-1`, named in the analysis's missing-token list, is not declared: the reference serves no such token at either pin. Declaring it would add a token the reference does not define.
- The waitlist inputs carry `autocomplete` and `aria-describedby` hint wiring from `b4f6c85`'s default state; the error states and their machinery are not lifted.

## Verdict fix: the feature-card background

### What changed

- `libs/ui/src/lib/theme.css` — the vendored `--color-1` declaration is removed. Light `.feature` cards on the landing page no longer paint pink; the background resolves to transparent, the value the reference renders.

### Decisions

- `--color-1` stays undeclared, and `landing.css:97` keeps its reference to the name. The reference site does the same: `feature.svelte` uses `var(--color-1)` and no stylesheet in `quantm/web` defines it. The declaration is invalid at computed-value time, so the background computes to transparent. This is the 1:1 state.
- Do not declare the token again. The Open Props value `oklch(95% 0.06 var(--color-hue, 0))` needs a consumer to set `--color-hue`. No stylesheet in either repo sets it. The fallback hue 0 sits on the OKLCH pink axis; it painted the cards pink.
- This supersedes the R15 line that the token stylesheet declares `--color-1` (resolutions). For this name the reference resolves nothing. The declaration broke parity; the removal restores it.
