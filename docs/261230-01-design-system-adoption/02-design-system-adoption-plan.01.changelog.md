# Phase 01: the site runs on the quantm vocabulary

## What changed

- `libs/ui/src/lib/theme.css` — replaced with the record's reference stylesheet; carries the sanctioned numeric scale `--q-size-1…12` + `--q-size-content-2/3` (raw values); `--q-space-*` presets define from the scale (`sm`/`4xl` keep canonical raw values — no scale step exists); old tokens leave with no aliases.
- `apps/www/src/lib/stores/theme.svelte.ts` — `reflect()` writes `data-theme` on `<html>`: explicit modes pin the attribute, `system` removes it; header comment names the sheet's key (R6); `toggle()` byte-identical.
- `apps/www/src/app.html` — inline pre-paint script applies the stored `qtm.theme` choice before first paint; the served page never renders unthemed.
- `apps/www/src/app.css` — `--font-sans` → `--q-font-sans`; carries the old sheet's `body { min-height: 100vh }`.
- `apps/www/src/routes/(public)/+layout.svelte` — grid and skip-link on the new vocabulary; `--z-toast` → literal `500`.
- `apps/www/src/routes/(public)/landing.css` — hero/features re-pointed; undefined `--color-1` → `--q-surface`; hero `h1` gains a paired line-height (the new body line-height is px-locked).
- `apps/www/src/routes/(public)/footer.svelte` — re-pointed; submit button carries the old sheet's button geometry (padding, radius, weight, cursor, hover); `--size-content-4` reads resolved (max → `--q-measure`, min removed).
- `apps/www/src/routes/(public)/header.svelte` — spacing re-pointed; carries the old list reset on `ul.navigation`.
- `apps/www/src/routes/(public)/switch.svelte` — two ink reads re-pointed; `cursor: pointer` restored.
- `apps/www/src/routes/(public)/blog/blog.css` — list styles re-pointed; type reads on the ladder.
- `apps/www/src/routes/(public)/blog/pill.svelte` — re-pointed; `--focus` → `--q-focus`; chip surfaces on the sunken/surface/raised axis.
- `apps/www/src/routes/(public)/blog/[slug]/style.css` — states the blog's own heading, prose, and code rules (R3); defines `--code-*` ×12 on the terminal-panel ground plus `--brand`/`--highlight`/`--surface-1`; carries the old list reset and `img` max-width.
- `apps/www/src/routes/(public)/blog/[slug]/prismjs.css` — definitions moved out; `--code-*` reads byte-verbatim; layout read → `--q-size-8`.
- `libs/ui/package.json` — `@fontsource/lexend` dropped; Lexend self-hosts via the sheet's Google Fonts `@font-face` blocks.

## Decisions

- Scale vocabulary: `docs/261230-01-design-system-adoption/03-scale-ruling.md` supersedes the raised no-new-token line — the numeric scale ships as `--q-size-*`, every site read renamed `--size-{n}` → `--q-size-{n}` 1:1, `--q-space-*` presets standardize against the scale. Presets with no scale step (`sm` 0.75rem, `4xl` 6rem) keep raw values; never define scale from names.
- Undefined reads: `--color-1` → `--q-surface` (feature tile fills the card role per DESIGN.md). Footer `--size-content-4` never computed (defined nowhere); `max-inline-size` → `--q-measure`, the dead `min-inline-size` declaration removed — both preserve rendering.
- Blog code ground: `--code-bg` → `var(--q-ground)` (DESIGN.md terminal panel); syntax palette literals unchanged; prism reads resolve through the R3 shim in the article stylesheet.
- Radii: `--radius-2` (5px) → `--q-r-sm` (6px) on inputs/chips/images; 8px panel radii → `--q-r-md` (10px). DESIGN.md owns the shape table; the ±1–2px drift is contract-true.

## Out-of-set ledger

- `libs/ui/package.json` + `pnpm-lock.yaml` sit outside the phase's file ceiling; the drop closed an orphan the sheet swap created (the grounding recorded the dependency's fate as unstated). Sanctioned at closure.
- `libs/ui/src/lib/components/hello.svelte` untouched; its six old-name reads dangle until phase 2 deletes the file.
- Element-rule drift ships knowingly: consent banner renders UA-default controls, hero `h1` margin falls to the UA default, footer inputs have no placeholder styling — deferred to phase 3's structural adoption per the scale ruling.
