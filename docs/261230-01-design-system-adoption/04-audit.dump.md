# Grounding: audit-adopted-system

Brief: [04-audit.md](./04-audit.md) — the audit record; its two reports (Impeccable, Hallmark) are the authority, reproduced verbatim within it. Governing plan: [02-design-system-adoption-plan.md](./02-design-system-adoption-plan.md). Sibling ruling: [03-scale-ruling.md](./03-scale-ruling.md). Contract: [DESIGN.md](../../../DESIGN.md) at the workspace root; it stayed the conflict winner through both audits. Dump compiled 2026-12-31 against the tree at `quantm.plan-04-audit` (HEAD `325cf42`, the plan 03 landing; the tree carries this node's uncommitted diff — Button `icon` prop, rebuilt scroll-to-top, the footer form dark pin, `.post` on `.q-container`, the withdrawn expert CTA). Amended 2026-12-31: the rexun icon-order ground and the red-verdict hunt; the node's diff surfaces, the proposal ground, the rexun re-derivation from `libs/design` code, the spec shapes verbatim, and the icon implementation verbatim.

## Documentation & Directives

### Compile scope

- The wiki knows nothing about this mandate. Searches for audit, design review, accessibility, rendering gates, quality return only engine-domain pages (workflows recipes/authoring, control plane, installer, okf roster); "loop evaluation" and "probes" there are engine concepts, not site audits. Verified 2026-12-31.
- The archive claims no page for the design system, the site, the kit, or the skill references. Absence, not staleness. Source: governing plan R7; the plan's Stale section.
- No phase cites a wiki page, and the plan prescribes no wiki updates. Source: R7.

### Directives

- The two audit reports, as delivered, are the record's authority; both stand verbatim and unedited in the brief. Source: `04-audit.md:3`.
- Audit target: `apps/www` served at localhost:5173 — routes `/`, `/blog`, `/blog/golang-channels`, themes light and dark, viewports 1440 and 390. Source: `04-audit.md:3`.
- Neither audit changed a project file. Source: `04-audit.md:3`; Hallmark pre-flight line.
- `DESIGN.md` wins on any conflict. Source: `04-audit.md:3`; governing plan header.
- The scale ruling settles the size vocabulary: sanctioned namespaces are `--q-space-*` and `--q-size-*` only; unprefixed `--size-*` is not vocabulary; definition direction is name → scale; no `rem`, no `em` in component CSS. Source: `03-scale-ruling.md:11-16`, amended R4 at 20.
- The ruling supersedes the conflicting lines of the phase .01 raised text; the raised text stands as written history. Source: `03-scale-ruling.md:5`.
- The prism collision resolves by byte-intact reads plus the scoped compat definitions already landed. Source: `03-scale-ruling.md:22`.
- Score: 13/20, 17 issues (P0 0, P1 4, P2 7, P3 6); verdict: Floor 15 standing FAIL instances across 5 gates, Reflex 6 (1 dismissed at render), Finish 7 answered. Source: `04-audit.md:20,27,127`.
- The audits' own systemic read: route-level compositions bypass kit components (nav, band, scroll-to-top, expert CTA, cards); the ladder is exact where `.q-title`/`.q-heading` are used and drifted wherever type is hand-styled; color math is clean — failures are structural. Source: `04-audit.md:59`.
- The foreman steers the icon order toward the rexun reference: the kit's Button icon support and its consumers must follow rexun's shape. Consumers named: the post's scroll-to-top (already rebuilt on the Button `icon` prop in this worktree), the header theme switch, the header social icon links. Source: foreman steer, relayed 2026-12-31.
- The red verdict ".q-btn--primary loses its text color on dark theme" stands open. The static ground clears the committed trees; the hunt section carries the detail. Source: foreman verdict, relayed 2026-12-31.

### Boundaries & Exclusions

- The knowledge archive is engine-scoped; no page claims here. Source: R7.
- The two locked-system collisions (Hallmark gates 67 and 39b against `DESIGN.md`) are owner decisions, not code decisions. Source: `04-audit.md:96,110,127`.
- Prompts and skills stay out of scope (R8). The plan's rabbit holes (illustration recolors, z-scale, prism recolors, sticky nav, Storybook) stand. Source: governing plan.
- The waitlist form stays inert (ADR-261226-01 stands); copy, `data.json`, analytics, logo paths belong to ADR-261228-01. Source: governing plan Phase 3 and demand table.

### Patterns to Avoid

- Route-level composition that bypasses the kit — nav, band, scroll-to-top, expert CTA, cards. The record names this the first systemic pattern. Source: `04-audit.md:59`.
- Hand-styled type outside the ladder — drift appears exactly where type is hand-styled. Source: `04-audit.md:59`.
- Cyan beyond its reserved uses — the record calls cyan on six feature icons a scalpel violation. Source: `04-audit.md:51`; `DESIGN.md:218`.
- Two solid-cyan CTAs in competition — the post page pairs the dead `.action` link with the kit `q-btn--primary`. Source: `04-audit.md:35`; `DESIGN.md:219`.
- Colors off the ramps — the wordmark underscore rides raw hex `#32e6e2` against `--q-accent` `#3CE9E5`. Source: `04-audit.md:37`; guardrail 3.

### Historical Context

- The three phases landed on `main`: plan 01 `73ed61a` (token vocabulary), plan 02 `ff62e01` (Button, Input, Field + gallery), plan 03 `325cf42` (homepage composition). This worktree's HEAD is `325cf42`.
- The mismatch class the boot checks read against lives in record `261226-01-sveltekit-modern-tooling/07-implementation-analysis` (Findings): SSR ships the shell; hydration drops it to one anonymous `DIV`; production loss implied, not measured.
- The same record's "theme substrate" finding named `color-scheme`; Phases 1 replaced the mechanism with `data-theme` on `<html>` (R2, R6). The record text was not updated.
- Phase 1 dropped `@fontsource/lexend`; Lexend and Courier Prime load from fonts.gstatic.com through the sheet's `@font-face` blocks. Source: `02-design-system-adoption-plan.01.changelog.md:18`; `theme.css:14-93`.
- The scale ruling is a human steering relayed through the `lean / foreman` run, recorded verbatim in substance; it covers the size vocabulary only — file ceiling, `toggle()` semantics, theme mechanism, phase boundaries, and `DESIGN.md` as conflict winner stand unchanged. Source: `03-scale-ruling.md:3,25`.

## File References

### Kit — the system the audits measure against

- `Button`: `libs/ui/src/lib/components/button.svelte:1-100` — kinds `primary|secondary|ghost`, sizes `sm|md|lg`, `href` renders an anchor. Non-goals at 10-11: no second shape, no loading, icons, tonal kinds, xs — "waits for a consumer". The record names the scroll-to-top as that missing consumer. Source: `04-audit.md:35,69`.
- `Input`: `libs/ui/src/lib/components/input.svelte:1-64` — `invalid` paints the dashed border and sets `aria-invalid`; validates nothing. The record's finding 8: the page never drives `invalid` on blur.
- `Field`: `libs/ui/src/lib/components/field.svelte:1-67` — `helper?`/`error?` paragraphs carry ids derived from the label; no reserved message height (Finish F14, measured 0/20px).
- Kit exports: `libs/ui/src/lib/components/index.ts:1-8` — `Button`, `Field` with `Field.Input` attached at line 8.
- Sheet: `libs/ui/src/lib/theme.css` — `@font-face` blocks 14-93 (fonts.gstatic.com); type ladder 501-509; role aliases 544-561; named spacing 584-592; numeric spacing 606-619; utilities `.q-*` at 697-832 (19 classes; no `.q-nav`, no `.q-band`, no `.q-switch`).

### Homepage — record findings against exact lines

- Logo link: `apps/www/src/routes/(public)/logo.svelte:13` — svg with no `aria-hidden` and no label, sole content of the header link at `header.svelte:23-27`. The unnamed-link finding (WCAG 2.4.4/4.1.2).
- Wordmark underscore: `logo.svelte:42` — `<rect ... fill="#32e6e2">`; every other path is `currentColor` (18, 22, 26, 30, 34, 38). The unregistered-hex finding.
- Logo SMIL: `logo.svelte:43-45` — `<animate attributeName="opacity" values="0.25;1;0.25" dur="1.25s" repeatCount="indefinite"/>`.
- Feature icons: `apps/www/src/routes/(public)/feature/feature-list-icon.svelte:12` — svg, no `aria-hidden`, `stroke="currentColor"`; cyan arrives from `landing.css:135` (`color: var(--q-accent)`). The scalpel finding, 6+ instances.
- Nav: `header.svelte:29-41` — plain anchors; no `.q-nav` class, no CTA; styles 74-149. The not-`.q-nav` finding (measured 84px static; 390px stacking without disclosure menu).
- Waitlist form: `footer.svelte:24-54` — inert form (`onsubmit` prevented, comment 21-23); two `Field` + `Field.Input` at 27-44 without `required`; nothing drives `Input.invalid`. The invalid-state finding. The Hallmark honesty gate cites the same comment block (`04-audit.md:100`).
- Footer submit: `footer.svelte:46` — `Button type="submit" kind="primary"`; this is the post page's second competing cyan CTA (the Footer rides the shared `(public)` layout).
- Footer casing: `footer.svelte:59` — `© {year} Quantm` against the lowercase law; stock "All rights reserved" line (Finish 19).
- Footer heading: `footer.svelte:20` — `h4.q-heading` after the last content H2 (Finish F21 level skip).
- Theme switch: `switch.svelte:9-24` — bare in-place `<button>`, icon-only 40×24 (styles 32-35); `aria-pressed` present; the detector's 44px-target finding and the Hallmark 49 WARN dismissal live here.
- Landing type: `landing.css:14-17` — hero H1 takes `--q-fs-display-1`/`--q-lh-8`, no `letter-spacing` line (DESIGN.md display spec carries `-0.02em`); hero prose 20px/28px at 45 (`--q-fs-5`); feature padding 48px at 62 (`--q-size-8`).
- `.feature.dark`: `landing.css:71-78` — reads `--q-surface-sunken`; the record measured `#EFF3FF` light / `#061424` dark, correct in both themes; the class name shadows the `[data-theme]` axis (finding 16).
- Layout shell: `+layout.svelte:31-49` — skip link, `Header`, `main#main`, `Footer`, consent gate; `max-inline-size: 1440px` + `padding-inline: var(--q-size-8)` at 52-58 → the measured 1344px canvas; `z-index: 500` literal at 71 (documented `--z-toast` R4 replacement).
- Base rules: `app.css:1-40` — `.sr-only` at 30-40; no `overflow-x` declaration on `html`/`body` (Hallmark gate 34's latent miss); `body { min-height: 100vh }` at 23-27.

### Blog — record findings against exact lines

- Index column: `blog/blog.css:6` — `max-inline-size: 40rem` on `.blog`, flex row, no centering — the 640px left-pinned column (Critical 1; Hallmark 77+58). The value is a `rem` literal in component CSS.
- Index H1: `blog/+page.svelte:17` — `<h1 class="sr-only">Blog</h1>`; `.sr-only` renders 1×1px absolute — the invisible off-ladder title (finding 10; Hallmark gate 54 note).
- Pill: `blog/pill.svelte:62-66` — `.pill-text` `text-transform: uppercase` + `var(--q-tracking-wider)` — the tracked-caps gate 67; height literal `24px` at 31; transition literals `0.2s` at 42-44 (not `--q-dur-fast`).
- Post eyebrow: `blog/[slug]/+page.svelte:44-46` — `Pill title={data.meta.category} href="/blog"` above the H1 — the detector's `kicker-above-heading` and Hallmark gate 54.
- Post H1: `blog/[slug]/style.css:53-59` — `--q-fs-display-2` (= `--q-fs-7`, the 44/48 subtitle values) with `font-weight: 700`, no tracking — finding 10's mis-tracked H1.
- Sticky ToC: `style.css:170-171` — `position: sticky; top: var(--q-size-4)` — keeps the cyan `.action` in-viewport.
- Expert CTA: `blog/[slug]/+page.svelte:80-83` — `<a href="#" class="action">Talk to An Expert`; styles `style.css:214-229` — `background: var(--q-accent)`, `--q-text-on-accent`, weight 600. Dead link, second cyan CTA (Critical 2; Recommended 2).
- Scroll-to-top: `+page.svelte:68-70` — `button.scroll-to-top` with `aria-label`; styles `style.css:247-261` — `--q-surface-raised` ground, `--q-r-md`, hand-built — the hand-styled control the record names as the icon-only Button's missing consumer.
- ToC scrape: `+page.svelte:26-38` — mdsvex exposes no heading list; the TOC scrapes `h1…h6` from the DOM after mount.
- Code palette: `style.css:8-22` — the scoped compat block: ten `--code-*` fixed literals on `--code-bg: var(--q-ground)`, plus `--brand`/`--highlight`/`--surface-1` re-pointed into ramps; the comment block 2-7 carries the decision (always-dark code panels; prism reads verbatim). Hallmark gate 48 counts the hex at 9-19.
- Prism file: `blog/[slug]/prismjs.css:25` — `font-family: monospace` (the generic-mono finding); `em` literals at 11-12 and 26-27; `1.5em` line-height at 27. The reads stay byte-intact by the ruling's prism resolution.
- Style order: `blog/[slug]/+layout.svelte:4-5` — `style.css` imports before `prismjs.css` so prism's classed selectors win the equal-specificity cascade (file comment 2-3).
- Post bodies: `apps/www/src/content/golang-channels.md` — miro.medium.com hotlinks at 10, 91, 143 (`resize:fit:4800` on 10, 91); `golang-sync.md` — five hotlinks at 12, 63, 140, 180, 239 (`fit:1400`); every image `alt="Svelte"` on a Go article — findings 5 and 76.
- Content loader: `apps/www/src/lib/content.ts` — `#lib/content`, `one(slug)` behind `blog/[slug]/+page.ts:9`.

### Audit evidence — recorded paths

- Report copy: `apps/www/.impeccable/audit/2026-12-30T22-32-20Z__project.md` — recorded at `04-audit.md:73`.
- Screenshots: `.playwright-mcp/audit-*.png`, `hm-www-*.png` — recorded at `04-audit.md:34,81`.

### The node's diff surfaces (git status --short, 2026-12-31)

Kit, `libs/ui` — modified:

- `.gitignore` — carries the generated-artifact line `+/src/lib/icon/icons.json` under a `# Generated` heading; the rexun artifact discipline, carried.
- `package.json` — +4: `@iconify-json/lucide ^1.2.170`, `@iconify-json/simple-icons ^1.2.108`, `@iconify/svelte ^5.2.4`, `@iconify/utils ^3.1.3`.
- `project.json` — +18: a `gen-icons` target (`nx:run-commands`, `cache: true`, inputs = the script + both collection JSONs, outputs = `src/lib/icon/icons.json` — the true write path; rexun's declared-output mismatch is not carried), and `dependsOn: ["gen-icons"]` added to serve and build.
- `components/button.svelte` (the `icon` prop + `.q-btn--icon`), `components/input.svelte`, `components/index.ts`, `routes/+layout.svelte`, `routes/+page.svelte` (the gallery).

Kit — new (untracked):

- `src/lib/_skips.yaml` — the ruled-skip ledger.
- `src/lib/components/button.yaml`, `field.yaml`, `input.yaml` — the spec contracts.
- `src/lib/icon/` — `icon.svelte` + the generated `icons.json` (gitignored).
- `tools/gen-icons.cjs` — the generator, ported.

Site, `apps/www` — modified: `package.json`; `src/content/golang-channels.md`, `src/content/golang-sync.md`; `routes/(public)/`: `+layout.svelte`, `blog/+page.svelte`, `blog/[slug]/+page.svelte`, `blog/[slug]/style.css`, `blog/blog.css`, `feature/feature-list-icon.svelte`, `feature/feature-list.svelte`, `footer.svelte`, `google-analytics.svelte`, `header.svelte`, `landing.css`, `logo.svelte`, `switch.svelte`. Untouched by the diff: `hero.svelte`, `consent-banner.svelte`, `+page.svelte`, `data.json`, `app.html`, `app.css`, the theme store — the plan-01/03 landings hold.

Records and workspace root — modified: `DESIGN.md` at the root (±121 lines; the sampled diff is a formatting pass — table alignment, emphasis marks, a css block reflow; the token tables read unchanged); root `package.json` and `pnpm-lock.yaml` (the iconify collections); `docs/261230-01-design-system-adoption/`: the proposal `01`, the plan `02`, `.01.brief`, `.02.brief`, `.03.raised`, `index.md`, `assets/colors-and-type.css`; untracked: `03-scale-ruling.md`, `04-audit.md`, `04-audit.dump.md`. Cross-record docs also carry modifications: `261222-02` (`05-package-audit`, `06-package-fix-changelog`, `index`), `261225-01` (`01`, changelog, `index`), `261226-01` (`02-implementation-plan-plan.06.dump.md` — an earlier recon dump), `261228-01` (`01`, `05-home`, `06-home`, `index`).

### The proposal — the pitch's own ground

- Pitch: `docs/261230-01-design-system-adoption/01-design-system-adoption.md` — "Adopting the quantm.io design system: tokens, two primitives, the homepage", dated 2026-12-30, status pitch; `DESIGN.md` wins over it (line 5). It is itself modified in this node's diff.
- The pitch's facts table (15-25) carried the current state so nobody digs: the 781-line sheet with `apps/www` its only custom-property consumer (17); baked-hex illustrations unaffected by token changes (18); the old sheet styling `h1`–`h6`, `p`, `button`, lists, inputs as elements with the blog inheriting from it (19); undefined reads — `--code-*` ten names, `--size-content-4`, and `landing.css`'s `--color-1` (20); the `color-scheme` writer with no SSR attribute (21); `Hello` unconsumed (22); the two stale skill references at `.agents/skills/website/references/styling.md` and `components.md` (23); the inert form and the copy ADR (24-25).
- The rexun pointer predates everything: "The rexun `Button` and `FormField` at `/Users/ysf/Work/rexun/apps/website/src/lib/ui/` are the shape of the target" (51) — props-driven, class and rest forwarded, one-word prop names, only the slice the site consumes; `loading`, icons, signals, tonal kinds and `xs` wait for a consumer.
- Appetite: two weeks, order fixed by dependency — tokens, then primitives, then the homepage; blog migrates with the tokens because deletion breaks it; skill references corrected in the same batch (29-31); drop-lever: the showcase route (33).
- Solution slices: the sheet from the reference copy `assets/colors-and-type.css` with Google-Fonts `@font-face` and no aliases (37-39); the three primitives with the paint and physics per `DESIGN.md` (43-53); the homepage (55-57); the blog on the same tokens with its own rules and the terminal-panel code ground (59-61); the website skill (63-65).
- Rabbit holes (67-78) and no-gos (80-86) carried to the plan verbatim; the plan added the rulings the pitch left open.

### Rexun reference — the icon order (foreman steer)

Ground frame, per the foreman's correction: the design package (`/Users/ysf/Work/rexun/libs/design`) is the token and build authority and grounds the theme machine; the component catalog, its spec yamls, and the icon codegen live app-side (`apps/website/src/lib/ui/`, `apps/website/tools/`) and stand as corroboration. ADR reads are dropped; every pattern below cites code.

- Rexun Button: `/Users/ysf/Work/rexun/apps/website/src/lib/ui/button/button.svelte:8-27` — `icon?: string` is an icon ALIAS into the icon tooling; the glyph renders before text through `Icon` at 84-86, sized `1em` (`calculated`, line 50).
- Rexun icon-only mode: `button.svelte:48` — `bare = icon && !loading && (text === undefined || text === '')`; the `icon` class at 240-253 locks `width: var(--ctl-{size})` per size with `padding: 0` — width rides the same ladder as height.
- Rexun Icon: `/Users/ysf/Work/rexun/apps/website/src/lib/ui/icon/icon.svelte:1-32` — wraps `@iconify/svelte`; `name` is required and resolves against an offline set, `icons.json` (`{icons: {alias: {body, width, height}}}`, `fill="currentColor"` paths); browser-gated at 30 — renders nothing on the server and nothing for an unknown name, no error; defaults `1.25rem`; `SVGAttributes` passthrough.
- Rexun icon export: `icon/index.ts:1` — `export { default as Icon, type Props as IconProps }`.
- Rexun contracts: `button/button.yaml:1-60` — the machine contract beside the source: `component`/`description`/`extends`/`axes` (signal values, kind values + default, size values + default), `dimensions` as token patterns (`--ctl-{size}`, `--r-{size}`), the `compose` table (solid: surface `signal.fill`, ink `signal.on-fill`, hairline transparent; soft/plain/faint rows), `states` (hover/active/focus/disabled/loading), and `rules` carrying only what an engine cannot infer (count law "one solid primary per view", the lift physics, the reduced-motion retirement). Every catalog directory pairs `*.yaml` + `API.md` + stories + `index.ts`.
- Kit Button today: `libs/ui/src/lib/components/button.svelte:20` — `icon?: boolean`, a bare-square flag, not an alias; `.q-btn--icon` at 103-107 squares with `padding: 0; aspect-ratio: 1`; glyphs stay the caller's (comment 11-12). The rebuilt scroll-to-top renders its lucide glyph as the snippet child: `blog/[slug]/+page.svelte:69-71`.
- Named consumers today: the scroll-to-top on the kit Button (rebuilt); the theme switch `switch.svelte:9-24` — bare in-place `<button>` with lucide glyphs; the social links `header.svelte:42-71` — bare anchors with `@icons-pack/svelte-simple-icons` glyphs. Site glyph sources: `lucide-svelte`, `@icons-pack/svelte-simple-icons`, inline svg (`logo.svelte`, `feature-list-icon.svelte`).
- The kit ships no Icon component — no icon file exists under `libs/ui/src` (checked 2026-12-31).

#### The rexun icon build pipeline

- Origin: the `@iconify-json/material-symbols` collection in the workspace `node_modules`; the PWA mark asset lives in `libs/design/src/images/mark.svg` (`gen-pwa-icons` reads it).
- Generator: `apps/website/tools/gen-icons.cjs:1-99` — a `groups` registry (iconset name → collection, 7-9) and a hand-mapped `config`, alias → `{ iconset, name }` (11-75); `getIcons(source, [name])` extracts each glyph (84); the set's `width`/`height` stamp onto every entry (86-90); missing sets or names `console.warn`, not fail (80-93); it writes `{ icons }` to `src/lib/ui/icon/icons.json` (96-98).
- Alias convention: semantic renames, not mechanical transforms — lowercase, separators stripped, meaning kept: `keyboard-arrow-down` → `arrowdown`, `monitoring` → `activity`, `ink-pen` → `pen`, `logout` → `signout`, `view-cozy` → `comfortable`. 63 aliases in the config; the icon story ADR still says "30 icons" — the ADR predates catalog growth.
- Registration: the generated JSON is the only registry; `icon.svelte:7` and the catalog story read it directly; no other registration step exists.
- nx target: `apps/website/project.json:76-88` — `gen-icons`, `nx:run-commands`, `cache: true`; inputs are the script plus the collection JSON; outputs are declared as `src/lib/components/ui/icon/icons.json` — the declared path does not match the generator's write path (`src/lib/ui/icon/`), a mismatch sitting in rexun's wiring.
- Graph placement: `build` and `serve` both `dependsOn: ["gen-icons", "gen-pwa-icons", "gen-fonts", "check", "^build"]` (project.json:12,20) — generation rides every build and serve. Sibling codegen targets: `gen-pwa-icons` (script + mark.svg → five static PWA pngs, 89-104), `gen-fonts` (script → `static/fonts`, 105-114).
- Artifact status: `icons.json` is gitignored — "Generated icon data (regenerated via `nx run @rexun/website:gen-icons`)" (`apps/website/.gitignore:29-30`) — and absent from git history.
- Build output: no JSON-specific vite config exists; the static `import data from './icons.json'` (`icon.svelte:7`) rides vite's native JSON import into the client bundle — the SSR render gate drops the glyph, not the data.
- Consumer imports: one barrel — `import { Button, Icon } from '#lib/ui/index.js'` (`invite-form.svelte:9`, `chrome.svelte:5`); the `#lib` import map in `package.json` resolves it to `src/lib/index.js`.
- Consumer split: the kit Button takes the alias for standard actions — `icon="arrowleft" text="Back"` (`(dashboards)/+layout.svelte:58`), `icon="plus"` (`app/+page.svelte:23`), `icon="upload"` / `icon="sparkle"` (`welcome/copy.svelte:38-39`), `icon="personadd"` (`invite-form.svelte:53`); standalone `<Icon>` composes inside bespoke chrome controls — the theme and density toggles and the help anchor (`welcome/chrome.svelte:30-59`) — rexun styles those controls locally and never routes them through Button.

### The icon implementation, verbatim (the directive's ground)

The foreman ordered verbatim emission — "read the actual implementation and match it". The five-line snippet filter is set aside for this section by order.

#### `tools/gen-icons.cjs` — full source (99 lines)

```js
const fs = require('fs');
const path = require('path');
const { getIcons } = require('@iconify/utils');

const ROOT = path.resolve(__dirname, '..');

const groups = {
  'material-symbols': require('@iconify-json/material-symbols/icons.json'),
};

const config = {
  app: { iconset: 'material-symbols', name: 'apps' },
  arrowdown: { iconset: 'material-symbols', name: 'keyboard-arrow-down' },
  arrowleft: { iconset: 'material-symbols', name: 'arrow-back' },
  arrowup: { iconset: 'material-symbols', name: 'keyboard-arrow-up' },
  activity: { iconset: 'material-symbols', name: 'monitoring' },
  assessments: { iconset: 'material-symbols', name: 'quiz' },
  book: { iconset: 'material-symbols', name: 'menu-book' },
  calendar: { iconset: 'material-symbols', name: 'event' },
  capture: { iconset: 'material-symbols', name: 'photo-camera' },
  check: { iconset: 'material-symbols', name: 'check' },
  checkcircle: { iconset: 'material-symbols', name: 'check-circle' },
  chevronleft: { iconset: 'material-symbols', name: 'chevron-left' },
  chevronright: { iconset: 'material-symbols', name: 'chevron-right' },
  classroom: { iconset: 'material-symbols', name: 'school' },
  clock: { iconset: 'material-symbols', name: 'schedule' },
  close: { iconset: 'material-symbols', name: 'close' },
  comfortable: { iconset: 'material-symbols', name: 'view-cozy' },
  darkmode: { iconset: 'material-symbols', name: 'dark-mode' },
  dashboard: { iconset: 'material-symbols', name: 'dashboard' },
  dense: { iconset: 'material-symbols', name: 'view-compact' },
  description: { iconset: 'material-symbols', name: 'description' },
  doc: { iconset: 'material-symbols', name: 'article' },
  eraser: { iconset: 'material-symbols', name: 'ink-eraser' },
  exam: { iconset: 'material-symbols', name: 'assignment' },
  expand: { iconset: 'material-symbols', name: 'fullscreen' },
  flag: { iconset: 'material-symbols', name: 'flag' },
  flash: { iconset: 'material-symbols', name: 'flash-on' },
  flip: { iconset: 'material-symbols', name: 'cameraswitch' },
  folder: { iconset: 'material-symbols', name: 'folder' },
  gallery: { iconset: 'material-symbols', name: 'cards-stack' },
  help: { iconset: 'material-symbols', name: 'chat-outline' },
  home: { iconset: 'material-symbols', name: 'home-rounded' },
  image: { iconset: 'material-symbols', name: 'image' },
  info: { iconset: 'material-symbols', name: 'info' },
  lightmode: { iconset: 'material-symbols', name: 'light-mode' },
  link: { iconset: 'material-symbols', name: 'link' },
  mail: { iconset: 'material-symbols', name: 'mail' },
  menu: { iconset: 'material-symbols', name: 'menu' },
  morehorizontal: { iconset: 'material-symbols', name: 'more-horiz' },
  next: { iconset: 'material-symbols', name: 'fast-forward-rounded' },
  omitted: { iconset: 'material-symbols', name: 'remove' },
  partial: { iconset: 'material-symbols', name: 'contrast' },
  pen: { iconset: 'material-symbols', name: 'ink-pen' },
  pencil: { iconset: 'material-symbols', name: 'edit' },
  personadd: { iconset: 'material-symbols', name: 'person-add' },
  pick: { iconset: 'material-symbols', name: 'pinch' },
  plus: { iconset: 'material-symbols', name: 'add' },
  print: { iconset: 'material-symbols', name: 'print' },
  profile: { iconset: 'material-symbols', name: 'person' },
  refresh: { iconset: 'material-symbols', name: 'refresh' },
  regrade: { iconset: 'material-symbols', name: 'autorenew' },
  school: { iconset: 'material-symbols', name: 'school' },
  search: { iconset: 'material-symbols', name: 'search' },
  settings: { iconset: 'material-symbols', name: 'settings' },
  share: { iconset: 'material-symbols', name: 'share' },
  signout: { iconset: 'material-symbols', name: 'logout' },
  sparkle: { iconset: 'material-symbols', name: 'wand-stars-rounded' },
  student: { iconset: 'material-symbols', name: 'group' },
  topic: { iconset: 'material-symbols', name: 'topic' },
  undo: { iconset: 'material-symbols', name: 'undo' },
  upload: { iconset: 'material-symbols', name: 'upload' },
  wallet: { iconset: 'material-symbols', name: 'account-balance-wallet' },
  warning: { iconset: 'material-symbols', name: 'warning' },
};

const icons = {};
for (const [alias, { iconset, name }] of Object.entries(config)) {
  const source = groups[iconset];
  if (!source) {
    console.warn(`[gen-icons] iconset "${iconset}" not registered in groups`);
    continue;
  }
  const extracted = getIcons(source, [name]);
  if (extracted.icons[name]) {
    icons[alias] = {
      ...extracted.icons[name],
      width: source.width,
      height: source.height,
    };
  } else {
    console.warn(`[gen-icons] "${name}" not found in ${iconset}`);
  }
}

const out = path.resolve(ROOT, 'src/lib/ui/icon/icons.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ icons }), 'utf8');
console.log(`[gen-icons] ${Object.keys(icons).length} icons → ${out}`);
```

#### rexun's `icons.json` — actual structure

The file is **one line** of JSON — `{"icons":{…}}` with no line breaks; "first 40 lines" does not exist. Root key: `icons`. Each entry: `{"body": "<svg inner markup>", "width": 24, "height": 24}` — the generator stamps the collection's root `width`/`height` onto every entry, so entries are self-contained. One entry verbatim (`close`):

```json
"close": { "body": "<path fill=\"currentColor\" d=\"M6.4 19L5 17.6l5.6-5.6L5 6.4L6.4 5l5.6 5.6L17.6 5L19 6.4L13.4 12l5.6 5.6l-1.4 1.4l-5.6-5.6z\"/>", "width": 24, "height": 24 }
```

#### Body presentation — evidence from this worktree's installed collections

Top-level shape of both installed collections (everything outside `icons`): `prefix` (`"lucide"` / `"simple-icons"`), a large `aliases` parent map, `lastModified`, `width: 24`, `height: 24`. The sets carry no set-level style defaults — and they do not need any, because **every body is self-presenting**. Verbatim entries from `node_modules/@iconify-json/lucide/icons.json` (this worktree):

```json
"calendar": { "body": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"2\"><path d=\"M8 2v3m8-3v3\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"/><path d=\"M3 9h18\"/></g>" }
"user-pen": { "body": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"2\"><path d=\"M11.5 15H7a4 4 0 0 0-4 4v2m18.378-4.374a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z\"/><circle cx=\"10\" cy=\"7\" r=\"4\"/></g>" }
"sun": { "body": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"2\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41\"/></g>" }
```

Answer to the presentation question: the lucide stroke set's bodies **carry their own presentation attributes** — every body wraps its shapes in `<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">`. They are not bare paths relying on set-level defaults. `simple-icons` `x`, verbatim from `node_modules/@iconify-json/simple-icons/icons.json`:

```json
"x": { "body": "<path fill=\"currentColor\" d=\"M14.234 10.162L22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299l-.929-1.329L3.076 1.56h3.182l5.965 8.532l.929 1.329l7.754 11.09h-3.182z\"/>" }
```

The fill set carries `fill="currentColor"` on the path. Consequence: body-only entries render both sets correctly with no collection metadata beyond the stamped `width`/`height`.

#### Rexun's icon dependency surface — exact entries

`apps/website/package.json`, all three inside `devDependencies` (lines 13-15):

```json
"@iconify-json/material-symbols": "^1.2.101",
"@iconify/svelte": "^5.2.4",
"@iconify/utils": "^3.1.3",
```

The workspace root `package.json` and `libs/design/package.json` name no iconify package. Placement logic: the collection and utils are build-time (the generator), the svelte wrapper is runtime — rexun puts all three in the app's devDependencies.

Quantm's surface right now (this worktree, 2026-12-31): the root `package.json` devDependencies carry `"@iconify-json/lucide": "^1.2.170"` (line 11) and `"@iconify-json/simple-icons": "^1.2.108"` (line 12) — both collections installed and read for this dump. `@iconify/svelte` is **not yet in the tree**. The dying deps: `lucide-svelte@1.0.1` and `@icons-pack/svelte-simple-icons@7.2.0` appear in **no package.json** anymore while still resolving from `apps/www/node_modules/` (pnpm store entries live) — removed from the manifests, imports remain at `switch.svelte:3-4`, `header.svelte:5-7`, `blog/[slug]/+page.svelte:2-4`, `blog/+page.svelte:2-3`. The death is mid-flight.

#### `@iconify/svelte` — consumption facts from the installed package (5.2.4)

- Exports: the `svelte` condition resolves `dist/Icon.svelte`; an `OfflineIcon.svelte` variant and `functions`/`offline-functions` modules exist beside it.
- Props via `$props()` — the wrapper passes `icon` (a complete `IconifyIcon` object: `{body, width, height}`), `width`, `height`, `class`; `generateIcon(iconData.data, props)` reads the iconify customizations (inline, flip, rotate) from the same props.
- Rendering, verbatim from `dist/Icon.svelte:100-108`:

```svelte
{#if data}
  {#if data.svg}
    <svg {...data.attributes}>
      {@html data.body}
    </svg>
  {:else}
    <span {...data.attributes}></span>
  {/if}
{/if}
```

- **SSR: the library renders server-side with complete icon data.** No browser gate, no onMount-only render exists in the component — `checkIconState(props.icon, …)` resolves a body-only object synchronously and the svg lands in the SSR HTML. The async machinery (`loading`, the `counter`/`loaded` re-render) serves only name-string API loading, which rexun never uses. The `{#if browser && icon}` gate in rexun's `icon.svelte:30` is rexun's choice, not the library's requirement — and against quantm's mismatch record it is a decision to make, not a default to copy.
- **Body-only entries render stroke sets correctly**: the body is inlined verbatim via `{@html data.body}` — the lucide `<g stroke=…>` wrapper and the simple-icons `fill="currentColor"` survive intact. The stamped `width`/`height` on each entry satisfy the svg's dimension attributes; without them the library falls back to its own dimension defaults.
- Unknown or missing data renders **nothing, silently** — `{#if data}` closes over the failure; no error path.

### Red verdict hunt — ".q-btn--primary loses its text color on dark theme"

Cleared paths, static, 2026-12-31:

- Token chain: `--q-text-on-accent: var(--q-secondary-30)` sits in all four scopes — `:root:269`, light pin `:335`, dark `:392`, auto-dark `:451`. `--q-secondary-30: #254486` is defined once at `:root:184` and never redefined; custom-property inheritance carries it into every scope. Identical on BASE `325cf42` and this worktree (verified by `git show`).
- Button rule: `.q-btn--primary { color: var(--q-text-on-accent) }` intact in both trees (`button.svelte:64-68`; BASE lines 62-66). This node's diff touches the icon prop and `.q-btn--icon` only.
- No `:global` rules exist anywhere in `apps/www/src` or `libs/ui/src` (grep 2026-12-31).
- CSS inventory closed: vite resolves `@quantm.io/ui` from source through the `@quantm/source` condition and no `dist/` exists (`vite.config.ts` comment 23-27) — one sheet copy. Site css is the sheet, `app.css`, `landing.css`, `blog.css`, `style.css`, `prismjs.css`, plus scoped component styles; the kit demo imports `#lib/theme.css` — the same file.
- Sheet base rules: no `button` element rule exists; `a { color: var(--q-accent-text) }` at `theme.css:668` loses specificity to svelte-scoped class rules; the only other `--q-text-on-accent` consumer is `::selection` (`theme.css:662-665`).
- Theme writers: exactly two — the `app.html:5-15` pre-paint script and the store's `reflect()` (`theme.svelte.ts:37-43`). Static pins, not writers: the consent aside (`consent-banner.svelte:11`) and the footer form (`footer.svelte:37` — this node's diff; absent on BASE).

Remaining candidates, static cannot clear:

- A stale dev-server module graph. The audit record reuses a pre-existing server, and a fresh `nx serve` hit vite's command lock (`04-audit.md:9`). A server started before a sheet edit can serve a stale dark scope; HMR does not guarantee invalidation across worktree switches or mid-flight edits.
- An intermediate in-flight sheet state during this node's work, observed live before the fix landed. Both committed trees are clean.

Surface note:

- The standing server is DOWN now: no listener on port 5173 (`lsof` exit 1; `curl` 000, checked 2026-12-31). The foreman's observation dates to a past session; per the dispatch, that server served the BASE worktree (main @ `325cf42`, without this node's diff).
- The BASE/current comparison cannot explain the verdict: token definitions, the button rule, and the scope structure are identical on both trees. A live boot against the current tree is the decisive check; nothing serves right now.

### Solution note — the icon adoption shape (foreman-ordered)

- Icon component: an `Icon` in `libs/ui/src/lib/components` on the rexun wrapper shape — `name` plus `width`/`height` plus `SVGAttributes` passthrough, catalog-keyed, render-nothing on unknown names, `currentColor` fill; exported through `components/index.ts` and the package root, one barrel with `Button`.
- Generator and target: a `tools/gen-icons.cjs` in `libs/ui` (groups registry plus the alias config) behind an nx `gen-icons` target — `nx:run-commands`, `cache: true`, inputs the script plus the iconify collection, outputs the real write path; rexun's declared-output mismatch (`components/ui/icon/` vs the actual `ui/icon/`) is the trap to avoid. `libs/ui/project.json` today carries no codegen target and no caching — the wiring is net-new; `build` and `serve` take the `dependsOn` entry so generation rides every build and serve.
- Artifact discipline: `icons.json` stays a gitignored, regenerated artifact — the committed seed is the alias config, matching the workspace rule that derived content is build output, never a committed copy. The kit resolves from source in `apps/www` (`@quantm/source`, no dist), so the generated file must exist in the source tree at serve time — generation has to ride the worktree-ready path or first serve, the way rexun's serve depends on `gen-icons`.
- Dependencies: `@iconify/utils` + `@iconify-json/material-symbols` (build time) and `@iconify/svelte` (runtime wrapper) are net-new third-party deps — none exist in this workspace today. The workspace rule gates new deps on explicit approval and justification; the foreman's steer is that vector, recorded here.
- Button `icon` prop: the rexun shape replaces the boolean flag — `icon` becomes the alias rendered before text through `Icon` at `1em`; icon-only fires when `icon` is set and the label is empty or omitted; `.q-btn--icon` squares by locking `width` to the control ladder per size rung (rexun `button.svelte:240-253`), replacing the current `aspect-ratio: 1`.
- Scroll-to-top: keeps `<Button icon size="lg" kind="secondary" aria-label="Scroll back to top">`; the lucide snippet child gives way to the alias once the tooling lands — the chevron glyph enters the alias config under a semantic name.
- Theme switch: rexun's own pattern for bespoke controls is the ground — the chrome theme and density toggles stay locally styled controls with `<Icon>` inside (`chrome.svelte:42-59`), never Button. The quantm switch keeps its in-place track anatomy and takes `<Icon>` for the sun and moon glyphs.
- Social links: anchors keep their element; the rexun help anchor (`chrome.svelte:30-40`) is the pattern — anchor, `<Icon>`, label. Brand glyphs are a second collection: the `groups` registry carries multiple iconsets, so a simple-icons collection slots in beside material-symbols if the aliases want real brand marks.
- SSR fact to settle: rexun gates rendering on `browser` — the server ships no glyph. The quantm shell is SSR and the mismatch record watches hydration; a browser-gated Icon would leave icon-less SSR HTML and add glyphs after hydration. The gate is rexun's choice, not an @iconify/svelte requirement — the body data is local, so server rendering is a check, not a given. The decision surface is the mismatch record; gate or no gate, the choice is the implementer's.
- Catalog story: the icon story is a catalog grid read straight from the generated data — `icon.stories.svelte:13` iterates `Object.keys(data.icons)` with width and height the only controls (`:5-11`); it drops into the kit gallery as the icon section.
- The spec carry: a `button.yaml` beside `Button` in `libs/ui/src/lib/components` on the seven-key shape — component, description (role plus count law: "one solid primary per viewport" is DESIGN.md's own law), extends, axes (`kind: primary|secondary|ghost`, default primary; `size: sm|md|lg`, default md; `icon`), dimensions as token patterns (`--q-control-h-{size}`, the fixed `--q-r-md`), compose (primary: `--q-accent` fill, `--q-text-on-accent` ink; secondary: `--q-border-strong` hairline; ghost: `--q-text-muted` ink), states (hover lift + `--q-shadow-1`, active settle, disabled, focus), rules (one shape — no second radius; one primary per viewport; `href` renders an anchor; `disabled` bites the button branch only). `field.yaml` and `input.yaml` follow; `input.yaml` carries the no-`size`-prop rule and the validates-nothing law. If `Icon` lands, it takes rexun's ruled-skip path — the data-driven-glyph skip reason, recorded in a `_skips.yaml` ledger that reconciles contracts against the tree.
- The unions stay compiler-owned: the kit's `Props` interfaces in the `.svelte` sources are the single home (quantm has no shared props module today); each yaml `axes` mirrors its interface exactly, and `API.md` sits beside each source in the same voice — hand-synced or generated, the implementer's call; rexun's generator did not surface in the searched code.
- The package carry: rexun's design-package split (tokens/assets/styles in one lib, components app-side) does not transfer — `libs/ui` is already both, and splitting it serves nothing this node needs. What transfers is the wiring discipline: cacheable codegen targets with true declared outputs, the sheet shipped as one inlined file (quantm's sheet is already one `theme.css` — the `@import` composition is the difference; keep the one file), `sideEffects` on the css export, and the source-resolution condition `@quantm/source` already playing the `@rexun/repo` role.

### Rexun token architecture — the theme machine

File map: `libs/design/src/styles/` composes `styles.css` from `_reset`, `_tokens` (588 lines), `_signals` (71), `_animations`, `_decorative`, `_utilities`, `_typography`, `_markdown`. The token file states its own order in the header: light defaults at `:root`, the dense retune, dark in both the media block and the attribute block, explicit-light reset last, the reduced-motion kill closing the file.

- Layer 1, static primitives: spacing `--size-1…16`, fonts, weights, tracking, measure, motion — declared once, outside every switch block; the density-invariant values carry an explicit comment ("declared once, outside the switch blocks", `_tokens.css:164`).
- Layer 2, desk roles: `--paper/--card/--ink/--muted/--faint/--line/--outline/--edge/--sel-tint/--mix/--shadow-color/--scrim` — the theme-remapped set; the dark block replaces every one ("the black desk", `_tokens.css:371-391`).
- Layer 3, signal rows: per signal `--{s}`, `--{s}-tint`, `--{s}-soft`, `--{s}-face`, `--{s}-write` (`exceeds/positive/warn/danger/fail/primary`). The row comment carries the rule: fills are theme-static and stay out of the dark block; tints and softs dig to family-hue recesses in dark (fill 16%/52% into card); faces and writes alias the fill in light and lift to pastels in dark (`_tokens.css:46-49, 393-421`).
- Layer 4, the slot bridge: six root slots `--fill/--on-fill/--tint/--soft/--write/--face` sit at `:root` carrying the primary row (`_tokens.css:80-94`); the six signal classes in `_signals.css:12-64` override all six; absence renders primary — "a control is never paintless".
- Layer 5, derived recesses: `--floor/--mat/--tray/--well/--fence` are `color-mix` formulas whose mix partners are themselves theme tokens — the dark dig recomputes (`_tokens.css:38-44, 423-428`). `--link-visited` derives per theme the same way (`:430`).
- Adjacent axes on attributes: `[data-density='dense']` remaps gaps, pads, radii (`_tokens.css:294-315`); `[data-sidebar='rail']` remaps the sidebar width (`:286-288`).

The switch mechanics:

- The theme attribute **is `color-scheme`** on `<html>` — dual duty: the UA form-control/scrollbar switch and the token scope selector. `[color-scheme='dark']` (`_tokens.css:438`) and `[color-scheme='light']` (`:508`) are the explicit pins; each block re-states `color-scheme` itself (`:439`, `:509`).
- Auto-dark: `@media (prefers-color-scheme: dark) { :root { … } }` (`:366-432`) serves OS-dark when the attribute is unset; the explicit-light block sits last and resets dark for OS-dark plus pinned light.
- No `data-theme` exists anywhere in rexun's css. The pre-paint script writes the attribute directly: `root.setAttribute('color-scheme', storedTheme)` (`apps/website/src/app.html:109-111`); the store's `color` state drives the same tier (`stores/theme.ts:9`).
- The ordering invariant lives in the file: a commented WCAG ledger at the pair declarations (`_tokens.css:96-115`) pins "in every theme the alarm pair out-contrasts the neutral pair", with the dark-block comment carrying the reasoning where the neutral write deliberately holds the muted band (`:393-397`).
- The dark face promotion is recorded at the declaration: marker and face lift to `#d9d2c7` deliberately off the neutral band, ΔE00 3.4 from `--muted`, 10.05:1/11.70:1 (`:379-383`).
- Reduced motion is a token kill, not a selector kill: `--motion-fast` resolves to `0s` so every duration reading it inherits stillness, plus the shared animation kill closing the file (`:570-584`).

Theme-blind components:

- `button.svelte` reads only the six slots, desk roles, and static primitives — `var(--fill)`, `var(--on-fill)`, `var(--mix)`, `var(--card)`, `var(--ink)`, `var(--line)`, `var(--ctl-*)`, `var(--motion-fast)` — zero raw colors, zero theme conditionals, no `.dark` selector in any component file. The kind classes swap which slots are read; the signal classes swap what the slots hold; the theme blocks swap what the slots resolve to. Three independent axes, one read surface.
- The hover/active physics are derived, not precomputed: `color-mix(in srgb, var(--fill) 84%, var(--mix))` at the button (`button.svelte:122`) — the wash tracks whatever fill and mix the active theme holds.

### Rexun libs/design — the token and build package

- Package role: tokens, stylesheets, brand assets, and email templates only — no components. The component catalog and its spec yamls live app-side in `apps/website/src/lib/ui/`; the design package is the theme machine's home. Layout: `src/styles/` (8 composed partials), `src/images/` (`logo.svg`, `mark.svg`), `src/templates/` (nunjucks emails), `gulpfile.mjs`, package-root docs (`DESIGN.md`, `COLOR.md`, `TYPOGRAPHY.md`, `README.md`).
- The shipped sheet is one file: the `styles` gulp task runs `src/styles/styles.css` through postcss — `nesting()`, `autoprefixer()`, `bundle()` (inlines the eight `@import` partials), `cssnano()` — into a single `dist/styles/styles.css` (`gulpfile.mjs:49-53`). The layered source compiles to one minified sheet; the eight partials never ship separately.
- Build graph: `build = series(clean, parallel(styles, images))` (`gulpfile.mjs:132`); images copy to `dist/images/` behind the `./logo` and `./mark` exports.
- Email pipeline: `emails` compiles `emails.css` with `postcss-css-variables` — custom properties inlined for email clients — then nunjucks-renders the templates and `css-inline`s the styles into the HTML, writing into `apps/api/src/templates/emails` (`gulpfile.mjs:58-100`) — a cross-project output the nx target declares.
- nx wiring (`libs/design/project.json`): `build` cacheable, inputs `src/**/*` + the gulpfile, outputs `dist`; `emails` cacheable with its output declared in the api project's tree; `preview` (browserSync :4000) and `handoff` (:4444) uncached.
- Exports (`package.json`): `.` under the `@rexun/repo` condition resolves to `./src/index.ts` — the same source-resolution trick quantm mirrors with `@quantm/source` on `@quantm.io/ui`; `./styles` ships the built sheet; `./logo`/`./mark` ship assets typed by `asset.d.ts`. `sideEffects` marks every css file, so bundlers keep the sheet.
- The control ladder the button reads lives here: `--ctl-md: 2.75rem` (44px), `--ctl-lg: 3.25rem` (52px), radii rungs `--r-xs…card`, `--focus-ring`/`--focus-ring-offset`, `--disabled-*` tokens (`_tokens.css:182-210+`); `[data-density='dense']` retunes the rungs (`:294-315`).

### Rexun component spec layer — from the code

- The spec file sits beside the source: `apps/website/src/lib/ui/button/button.yaml` — axes, dimensions, compose, states, rules, as summarized above. Badge, form-field, spinner carry their own yamls; 30 contracts cover the catalog.
- The ruled-skip ledger: `apps/website/src/lib/ui/_skips.yaml` — "30 yamls + these 7 skips = 37 component directories". Each skip cites the component's surface honesty in one line: icon ("data-driven glyph… no signal, kind, size, or variant leaf interpolates"), divider ("propless"), camera (all-callback), pwa and orbital (propless), menu (data and callbacks only), drop-zone (its visual contract is card.yaml's).
- `API.md` sits beside every source and carries the same vocabulary; icon's `API.md` embeds the ledger reason verbatim under a `**Skip:**` heading — the spec surface and the skip ledger speak with one voice.
- The axis unions are compiler-owned in one home: `apps/website/src/lib/types/props.ts` exports `SignalProp`, `SizeProp`, `TreatmentProp`; each yaml `axes` mirrors the union, so a retired spelling either fails the prop type or silently lands in `...rest`.
- No machine reader: the stories are hand-written CSF (`button.stories.ts` names its controls; nothing imports the yaml), and a search of `tools/`, the app, and the design package found no yaml reader. The contract's consumers are the `API.md` sync, the tree reconciliation against `_skips.yaml`, and the reader — human or agent.

### The spec shapes, verbatim (for writing kit contracts against)

`button.yaml` verbatim — `apps/website/src/lib/ui/button/button.yaml`:

```yaml
# Button — the action primitive. One solid primary per view.
component: button
description: The action primitive; one solid primary per view.
extends: HTMLAttributed
axes:
  signal:
    values: [exceeds, positive, warn, danger, fail, primary]
  kind:
    values: [solid, soft, plain, faint]
    default: solid
  size:
    values: [xs, sm, md, lg]
    default: md
dimensions:
  height: --ctl-{size}
  radius: --r-{size}
compose:
  solid:
    surface: signal.fill
    ink: signal.on-fill
    hairline: transparent
  soft:
    surface: signal.tint
    ink: signal.write
    hairline: signal.soft
  plain:
    surface: transparent
    ink: signal.face
    hairline: signal.face
  faint:
    surface: --card
    ink: --ink
    hairline: --line
states:
  hover:
    soft:
      hairline: signal.write
  active:
    shadow: none
  focus:
    ring: --focus-ring
    halo: --sel-tint
  disabled:
    surface: --disabled-fill
    ink: --disabled-text
    hairline: --disabled-border
    shadow: none
  loading:
    label: spinner
rules:
  - typography is uppercase at tracking-wide, weight 5
  - the border is 0.09375rem transparent — the sticker stroke; plain thins to 0.0625rem in the face ink
  - padding rides --gap-lg at lg, --gap-md below
  - the shadow is the lift — a per-size --lift (lg 0.25rem, md 0.1875rem, sm and xs 0.125rem) floats the sticker above its shadow
  - hover washes the ground to the fill 84 percent mix and shrinks the shadow one step — the button holds its ground until the commit; active presses the full lift flat to shadow-zero and the fill 78 percent mix
  - the focus halo rings 0.1875rem of --sel-tint
  - soft, plain, and faint rest at shadow none — the hover shadow returns shrunken, the press flattens again
  - plain keeps no hover ground — the shadow step alone; faint's hover ground is the inline card mix (card 96 percent)
  - the press composes full-depth against its ground — a parent's hover offset (the card lift) is established before the press and holds static through it, so the commit plays its authored lift; the page-relative residual is the parent's ambient invitation, recorded invisible
  - the press transform retires under reduced motion
```

Structural facts the example carries (read from it, not from any normative doc):

- Seven top-level keys in fixed order: `component`, `description`, `extends`, `axes`, `dimensions`, `compose`, `states` (interactive components only), plus the `rules` list. The file opens with one `#` comment line stating role plus count law, and `description` repeats it as a sentence.
- An axis is `values:` plus optional `default:` — `signal` carries no default (omission is signal-absence); `kind` and `size` carry defaults.
- `dimensions` maps a property to a token pattern; `{size}` interpolates the scaling axis.
- `compose` maps each rendering-axis value to slot leaves. Every leaf is exactly one of four forms, all visible in the example: a token pattern (`--ctl-{size}`), a bare token name (`--focus-ring`, `--card`), a signal role (`signal.fill`, `signal.on-fill` — the active signal's row), or a structural literal (`transparent`, `none`).
- `states` can gate on an axis value (`hover: soft: hairline:` — the state entry only under `soft`) and can override an axis value instead of painting properties (`loading: label: spinner`).
- `rules` entries are prose sentences, one law each; count limits, precedence, and physics live there, never in compose.

`_skips.yaml` ledger format, verbatim field names — `apps/website/src/lib/ui/_skips.yaml`:

```yaml
# Ruled skips — components with no honest visual contract to declare.
# Every skip cites the component's surface (specs/01-component.md honesty bar).
# The tree reconciles exactly: 30 yamls + these 7 skips = 37 component directories.

skips:
  icon:
    reason: data-driven glyph — name plus raw width/height strings and SVGAttributes passthrough onto the rendered svg; no signal, kind, size, or variant leaf interpolates
  divider:
    reason: propless — Props is HTMLAttributes<HTMLHRElement> only; the fixed 1px line and the --gap-lg margins are owned by class passthrough
```

One root key `skips:`; one entry per skipped component keyed by its directory name; one field, `reason:`, carrying the honesty citation. The header comment carries the reconciliation law (contracts + skips = directory count).

`API.md` shapes. The skip form, verbatim — `apps/website/src/lib/ui/icon/API.md` (the whole file):

```markdown
# Icon

No declared visual contract. `import { Icon } from '$lib/ui'`

**Skip:** data-driven glyph — name plus raw width/height strings and SVGAttributes passthrough onto the rendered svg; no signal, kind, size, or variant leaf interpolates
```

The full form's heading skeleton — `apps/website/src/lib/ui/button/API.md`: `# Button`; an intro line ending in the import path (`import { Button } from '$lib/ui'`); `## Axes` (one bullet per axis: values, default); `## Dimensions` (one line of token patterns: `height --ctl-{size} · padding --gap-{size} · radius --r-{size} · shadow --shadow-{size}`); `## Composition` (one bold bullet per compose row: `**solid** — surface signal.fill, ink signal.on-fill, hairline transparent`); `## States` (one bold bullet per state: `**hover** — solid: 84% --fill over --mix, …`; `**loading** — label spinner`).

## Conventions & Capabilities

- Primitive composition: `Field.Input` via the `Object.assign` attach (`components/index.ts:8`); `class` merges, rest spreads on both primitives.
- Scoped compat definitions: a route root block owns token definitions a shared file reads verbatim (`style.css:8-22` serving `prismjs.css`) — the R3 pattern for blog self-rules and the R4 literal escape.
- `sr-only`: `app.css:30-40` — the visually-hidden channel the blog index uses for its H1.
- Style routing: route CSS imports at the layout level in a set order (`blog/[slug]/+layout.svelte:4-5`, `blog/+layout.svelte:2`, `+page.svelte:5` for `landing.css`).
- mdsvex: post bodies are markdown under `apps/www/src/content/`, loaded through `#lib/content`; images ride the markdown, styled by `style.css:83-91`.
- Fonts: the sheet owns delivery — two families, eight `@font-face` blocks, all fonts.gstatic.com (`theme.css:14-93`).
- Bench evidence convention: audit reports copy into `apps/www/.impeccable/audit/`, screenshots into `.playwright-mcp/` (record lines 73, 34, 81).

## Divergence & Observations

- Audit finding 17 says `@fontsource/lexend` sits in dependencies. The tree carries no `@fontsource` in any package.json, and the Phase 1 changelog records the dep dropped in favor of the sheet's `@font-face` blocks. The fonts.gstatic.com half of the finding holds. Stated, not reconciled.
- The record's evidence paths do not resolve in this tree: `apps/www/.impeccable/` and `.playwright-mcp/` do not exist here (checked 2026-12-31). The brief's verbatim report text is the only evidence carrier in this worktree.
- The 640px column reads `max-inline-size: 40rem` (`blog.css:6`, `style.css:41`) — a `rem` literal in component CSS, where the scale ruling rules "no `rem`, no `em` in component CSS". The ruling postdates the Phase .01 raised text and covers the size vocabulary; both lines stand on the record.
- `prismjs.css` carries `em` literals (11-12, 26-27) and `font-family: monospace` (25); the ruling keeps its reads byte-intact via the scoped shim resolution. The audit flags the monospace; the byte-intact ruling and the audit finding both stand.
- The waitlist-band finding measures `rgba(0,0,0,0)` on band and parent (`04-audit.md:43`); the footer source sets `background-color: var(--q-surface)` on the `footer` element (`footer.svelte:73`). Measured result against source line — both recorded.
- The logo's underscore pulse is SMIL (`logo.svelte:44`), not CSS; the audits' reduced-motion pass measured CSS transitions collapsing to 1e-05s (`04-audit.md:62,102`). SMIL does not ride that cascade — stated, not reconciled.
- Hero H1 tracking: the source sets no `letter-spacing` (`landing.css:14-17`); the record reports computed `normal` against the display spec `-0.02em` (`04-audit.md:54`). Source and measurement agree; `DESIGN.md` carries the spec.
- The post's competing cyan pair: the dead `.action` (`style.css:214-229`, `href="#"` at `+page.svelte:80`) and the shared-layout Footer submit Button (`footer.svelte:46`). The Footer renders on every route; the record's evidence names the post viewport.
- The kit Button ships no icon-only variant (`button.svelte:10-11`); the record names scroll-to-top as its consumer and routes the fix through the kit (Recommended 4). The plan's rabbit holes rule no `Badge`, `Switch`, `Terminal`, `Card`, or `Dialog` primitive — an icon button variant is not in that list.
- `switch.svelte:39` claims "the sheet's base element rules also style bare `<button>s" and guards with `background: none !important`. The sheet's base section (`theme.css:643-700`) carries no `button` rule in this tree — the comment names a rule the sheet does not carry. Stated, not reconciled.
