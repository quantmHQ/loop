# Implementation Analysis

Runtime analysis of the migrated site against the quantm/web reference, at the point the implementation graph was declared done.

## Verdict

Content parity is real. Runtime parity is not. In a browser, the app renders every page without its site shell — no navigation, no waitlist capture, no footer, no legal links — and offers no way to switch themes. The completion record verified prerendered bytes, served CSS, and gate suites; no check observed the hydrated DOM. Decisions taken on the record alone will overstate readiness.

## Evidence base

Fixed-viewport (1440×900) comparison of the dev servers: `@quantm.io/www` (:5173) against `quantm/web` (:5174), four routes (`/`, `/blog`, `/blog/golang-channels`, `/blog/golang-sync`), light and forced dark, full-page screenshots plus DOM and computed-style probes. Twelve screenshots in [docs/investigation/](./investigation/). Token and color values are measured computed styles, not source reads. No source investigation was performed; nothing below is a root-cause claim beyond the recorded console signal.

## Findings

### The site shell exists only before hydration

The SSR HTML contains the full shell: skip link, About / Contact / Blog navigation, social icons, the hero's teal "Join the Waitlist!" CTA, the waitlist form, the reCAPTCHA notice, the footer logo, and the copyright bar with Privacy Policy / Terms of Service links.

After hydration, the live DOM contains none of it. `document.body` holds a single anonymous `DIV`; there is no `<header>`, no `<footer>`, no nav anchors on any route. The reference app logs the same warning class and recovers its shell; this app does not.

Console evidence: repeated `svelte hydration_mismatch` warnings ([svelte.dev/e/hydration_mismatch](https://svelte.dev/e/hydration_mismatch)).

Measured page-height shortfall (new vs reference, full page): 3833 vs 4837 on `/`, 900 vs 1770 on `/blog`, 5807 vs 6836 and 7866 vs 8895 on the two posts — a uniform 1004–1029 px, consistent with the dropped shell block on every route.

Blast radius: client-side users get no navigation entry points, no waitlist capture, and no legal links on any page.

Not measured: the production build. Hydration runs in production too, and mechanism implies the same loss, but nothing here measured prod output. Treat production loss as implied, not established.

### Theme switching has no substrate

Reference mechanism, measured: the header toggle (aria-label "Toggle theme") writes localStorage `qtm.theme` as a JSON-encoded `"system"` / `"light"` / `"dark"` string; on load the value is reflected as a `color-scheme` attribute on `<html>`, and the CSS swap follows it.

New app, measured: setting `qtm.theme` to `"dark"` and reloading changes nothing; the `color-scheme` attribute is never set on `<html>`. The only working path is the raw `prefers-color-scheme` media query — emulating dark flips the page correctly, with correct token values.

Consequence: a user on a light-mode OS cannot reach dark mode. R13 defers the SwitchTheme component; when it lands there is nothing for it to drive — the read, store, and reflect wiring does not exist.

### No page container

Content renders flush to the viewport edge: hero text, GOLANG pills, and the article column start at x=0, and feature-section backgrounds run full-bleed. The reference insets all content in a centered container with page-background margins around the section bands. Visible on every route in both themes.

### Component-scale deltas

| #   | Delta                    | Reference                                                        | New app                           | Where                         |
| --- | ------------------------ | ---------------------------------------------------------------- | --------------------------------- | ----------------------------- |
| 1   | Code block text color    | `rgb(195, 206, 227)` soft slate                                  | `rgb(60, 233, 229)` teal accent   | all `pre`/`code`, both themes |
| 2   | Inline code chip         | dark chip `rgb(38, 50, 56)`, light text                          | transparent background, teal text | inline `code`, both themes    |
| 3   | Dark shadow swap         | `--shadow-sm/md/lg` alpha raised 0.04→0.08, 0.08→0.12, 0.12→0.16 | light values kept                 | dark theme only               |
| 4   | "Talk to an Expert!" CTA | teal button under the table of contents on both posts            | absent; TOC renders without it    | post routes, both themes      |
| 5   | Token coverage           | 269 `:root` custom properties                                    | 144                               | global                        |

Token detail: the missing ~125 properties are the open-props scale — size steps (`--size-px-*`, `--size-fluid-*`, `--size-relative-*`, breakpoint sizes), radius families (`--radius-blob-*`, `--radius-drawn-*`, `--radius-conditional-*`), `--shadow-1..6` with `--shadow-color`/`--shadow-strength`, `--inner-shadow-*`, `--border-size-*`, `--ease-1`, and most font-family stacks including `--font-mono`. The new app defines one token the reference does not: `--color-1: oklch(95% 0.06 0)`. Any rule referencing a missing token resolves to nothing.

### What holds

| Dimension        | Result                                                                                                                                                                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Titles           | identical on all four routes                                                                                                                                                                                                           |
| Type metrics     | Lexend 700; h1 48.448 px root, 32.496 px blog, 38.256 px posts — identical text and computed sizes                                                                                                                                     |
| Light palette    | body `rgb(249, 250, 252)`, text `rgb(15, 28, 45)` — identical                                                                                                                                                                          |
| Dark palette     | `--background #0f1c2d`, `--text-1 #f9fafc`, `--text-2 #b8c3dd`, `--link`/`--brand`/`--focus #3ce9e5`, `--surface-1..4`, `--border #4a5a7a`, `--error #f07178`, highlight/hover/active mixes — identical wherever both define the token |
| Component colors | pill `#1e314a` bg with white text, TOC box, blockquote background and teal border — identical across both apps and both themes                                                                                                         |
| Content          | h2 counts (4/2/5/6), image counts (3/5), route sets, blog slugs, article structure (code blocks, outputs, callouts, TOC links), illustrations — identical                                                                              |
| Dark rendering   | visually sound on both apps wherever content exists                                                                                                                                                                                    |

The lift is faithful where the code was lifted. The deltas sit in the layout tree, the theme substrate, and a small set of component rules — not in the content.

## Verification basis of the record

The record's greens certify prerendered file bytes (static hosting), served CSS mechanism (quality), the head contract, and copy strings. None observed the hydrated DOM; the shell loss and the theme substrate gap are invisible to every one of those checks. Completion criteria that certified bytes certified bytes; a runtime-parity criterion does not exist in the record yet.

Carried unchanged from the record: the `$lib` alias gap under svelte-check 4.8.2 / TS7 (app code uses relative imports and `#lib`); the `@quantm.io/loop:typecheck` flake under parallel run-many (serial passes green); the lucide-svelte 1.0.1 upstream deprecation; the quantm/web source-pin divergence resolved at `b4f6c85`. The consent banner renders on neither dev server (no GA configured on either; the reference has no consent system) and was not comparable in this exercise.

## Decision surface

For the owner: whether "landed" can stand as "done" — the runtime app lacks navigation, waitlist capture, legal links, and theme switching.

For the planner: the completion record needs a runtime-parity criterion before the next phase rides on it; the existing criteria say bytes where they certified bytes.

For the next builder: the findings above are complete against the served apps at 1440×900 on this date, each with its evidence; nothing requires re-derivation. The layout-tree findings (shell, container) and the theme substrate are separate defects and fail independently.

## References

- Record: [02-implementation-plan-plan.md](02-implementation-plan-plan.md), [02-implementation-plan-plan.resolutions.md](02-implementation-plan-plan.resolutions.md) (R13, R15), landing merge `66de1a7` on `marketing`
- Screenshots: [docs/investigation/](./investigation/) — `new-5173-*` / `ref-5174-*`, light ×8, dark ×4
- Console: `.playwright-mcp/console-2026-12-26T22-40-03-964Z.log` — `hydration_mismatch`, [svelte.dev/e/hydration_mismatch](https://svelte.dev/e/hydration_mismatch)
