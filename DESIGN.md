---
name: quantm.io
description: Release-engineering tool and marketing platform on Midnight Navy. Bright fills with dark ink, two runtime axes (theme and leading density), Lexend + Courier Prime on a 4px grid.
colors:
  bg: '#f8f9ff'
  surface: '#ffffff'
  surface-sunken: '#eff3ff'
  ink: '#0f1c2d'
  ground: '#132031'
  text: '#0f1c2d'
  text-muted: '#3b475a'
  text-faint: '#535f73'
  border: '#bacac8'
  border-strong: '#6b7a79'
  accent: '#3ce9e5'
  accent-hover: '#23dcd8'
  on-accent: '#254486'
  accent-text: '#254486'
  accent-soft: '#b1c5ff'
  tertiary-bg: '#f5a8e8'
  tertiary-text: '#520e47'
  live: '#3ce9e5'
  building: '#89ceff'
  attention: '#b1c5ff'
  error: '#bc140d'
  status-error-bg: '#ffb4a8'
  status-error-text: '#690001'
  status-warning-bg: '#ffb95f'
  status-warning-text: '#472a00'
  status-success-bg: '#4edea3'
  status-success-text: '#003824'
  status-info-bg: '#89ceff'
  status-info-text: '#00344d'
typography:
  label:
    fontSize: var(--q-fs-0)
    lineHeight: var(--q-lh-0)
  caption:
    fontSize: var(--q-fs-1)
    lineHeight: var(--q-lh-1)
  data:
    fontSize: var(--q-fs-2)
    lineHeight: var(--q-lh-2)
  body:
    fontSize: var(--q-fs-3)
    lineHeight: var(--q-lh-3)
  lead:
    fontSize: var(--q-fs-4)
    lineHeight: var(--q-lh-4)
  heading:
    fontSize: var(--q-fs-5)
    lineHeight: var(--q-lh-5)
  title:
    fontSize: var(--q-fs-6)
    lineHeight: var(--q-lh-6)
  subtitle:
    fontSize: var(--q-fs-7)
    lineHeight: var(--q-lh-7)
  display:
    fontSize: var(--q-fs-8)
    lineHeight: var(--q-lh-8)
  sans:
    fontFamily: Lexend
    weights: 300..700
  mono:
    fontFamily: Courier Prime
    fontFeature: tnum
rounded:
  sm: 6px
  md: 10px
  lg: 16px
  icon: 24%
spacing:
  2xs: 0.25rem
  xs: 0.5rem
  sm: 0.75rem
  md: 1rem
  lg: 1.5rem
  xl: 2rem
  2xl: 3rem
  3xl: 4rem
  4xl: 6rem
control:
  xs: 24px
  sm: 32px
  md: 40px
  lg: 48px
---

# quantm.io Design System

> Release-engineering tool (`$ quantm release --rollback`). Bright fills with dark ink on Midnight Navy, Lexend + Courier Prime on a 4px grid, two runtime axes, flat hairlines.

Canonical token values live in `colors_and_type.css` and `brand.json` (OpenDesign `quantm.io` project) — this document defines roles, composition grammar, and constraints; the token sheet wins on any conflict. Historical evidence and measured vs. derived notes live in `context/provenance.md` (and palette derivations in `tonal.md` / `midnight-navy.md`).

## Visual Atmosphere & Motifs

A precision dev-tool aesthetic: **midnight-navy ink on paper-white surfaces, one electric cyan reserved for the prompt underscore and primary actions, and bright status fills carrying dark ink in both themes.** Nothing glows, nothing gradients, nothing blurs. Structure comes from 1px hairlines and crisp edges; warmth comes from the typewriter mono that speaks for the machine.

Three motifs carry the identity:

- **The prompt underscore** — the cyan block that completes `quantm_`. It appears wherever quantm is waiting for input (wordmarks, cursors, focus accents).
- **The terminal panel** — dark navy (`--q-ground`), mono type, a `$` prompt, and a blinking block cursor (`.q-cursor`). Every machine proof or CLI output lives here.
- **The blueprint grid** — faint construction lines behind the mark, used only in brand compositions, never in product UI.

Imagery is scarce and real: cool, cyan-lit datacenter photography only — never stock scenes or abstract gradient art.

### Runtime Axes — Theme & Leading

Exactly **two** runtime axes remap tokens in CSS. Components read semantic aliases and remain blind to which theme or leading dial is active.

| Axis    | Values                                 | Mechanism                                                          |
| ------- | -------------------------------------- | ------------------------------------------------------------------ |
| Theme   | `light` (default) / `dark`             | `[data-theme="dark"]` (or `prefers-color-scheme: dark` when unset) |
| Leading | `normal` (default) / `dense` / `loose` | `[data-leading="dense"]` (24px) / `[data-leading="loose"]` (32px)  |

Any subtree can pin `[data-theme="light"|"dark"]` or `[data-leading="dense"|"loose"]`.

## Component Grammar

Components compose from base classes plus **kind** (or **status**) and **size** modifiers (`q-<component> q-<component>--<variant> q-<component>--<size>`). Keep modifier order consistent (`kind · modifier · size`) and never stack incompatible kinds.

```css
/* Base button establishes shared geometry; modifiers swap paint or height only */
.q-btn {
  height: var(--q-control-h-md);
  padding: 0 var(--q-space-lg);
  border-radius: var(--q-r-md);
  background: transparent;
  color: var(--q-text);
}

.q-btn--primary {
  font-weight: 600;
  background: var(--q-accent);
  color: var(--q-text-on-accent);
}

.q-btn--sm {
  height: var(--q-control-h-sm);
  padding-inline: var(--q-space-md);
}
```

```html
<!-- Primary CTA (md default) -->
<button class="q-btn q-btn--primary">Join the Waitlist!</button>

<!-- Secondary small action -->
<button class="q-btn q-btn--secondary q-btn--sm">Roll back</button>

<!-- Quiet toolbar link/action -->
<button class="q-btn q-btn--ghost">View logs</button>

<!-- Release status badge (always carries a mono label) -->
<span class="q-badge q-badge--live"><span class="q-dot" aria-hidden="true"></span>LIVE</span>
<span class="q-badge q-badge--failed">FAILED</span>
```

## Surfaces, Ink & Color

### The Palette & Fixed Primary Pair

All colors draw from nine registered ramps in the **Midnight Navy tonal spectrum** (`--q-neutral-02…100`, `--q-nv-10…95`, `--q-primary-10…95`, `--q-secondary-10…95`, `--q-tertiary-10…95`, `--q-emerald-10…95`, `--q-sky-10…95`, `--q-amber-10…95`, `--q-crimson-10…95`).

**Naming law:** ramps carry _color_ names, never signal names. Signals (`live`, `building`, `attention`, `error`, `warning`, `success`, `info`) bind in the semantic layer via `var()`.

**Fixed primary pair (both themes):** Primary 85 (`#3CE9E5`) fill + Secondary 30 (`#254486`) ink — **6.21:1** contrast, identical on light and dark.

### Surfaces & Ink Roles

Product CSS reads semantic aliases only — never raw ramp tones or hex values.

| Token                | Role                                              | Light                   | Dark                   |
| -------------------- | ------------------------------------------------- | ----------------------- | ---------------------- |
| `--q-bg`             | Page canvas                                       | neutral-98 (`#F8F9FF`)  | neutral-10 (`#0F1C2D`) |
| `--q-surface`        | Cards, panels, inputs                             | neutral-100 (`#FFFFFF`) | neutral-17 (`#1E2B3C`) |
| `--q-surface-raised` | Elevated surfaces                                 | neutral-100             | neutral-22 (`#293548`) |
| `--q-surface-sunken` | Input grounds (light), recesses, hover wells      | neutral-96 (`#EFF3FF`)  | neutral-04 (`#061424`) |
| `--q-text`           | Primary body and heading ink                      | neutral-10              | neutral-94 (`#E6EEFF`) |
| `--q-text-muted`     | Secondary text, helper copy, nav links            | neutral-30              | neutral-70             |
| `--q-text-faint`     | Micro-labels, placeholders, table headers         | neutral-40              | neutral-60             |
| `--q-border`         | Hairline separators (decorative)                  | nv-80                   | nv-30                  |
| `--q-border-strong`  | Interactive borders, focus borders                | nv-50                   | nv-60                  |
| `--q-accent`         | Cyan underscore, primary CTA fill, cursor         | primary-85              | primary-85             |
| `--q-accent-text`    | Emphasis text and links                           | secondary-30            | secondary-70           |
| `--q-text-on-accent` | Ink on cyan and bright fills (`--q-text-on-fill`) | secondary-30            | secondary-30           |

Always-dark containers (`--q-ground` terminal panel `#132031`, `--q-ink` CTA band `#0F1C2D`) ignore theme switching and use fixed on-dark ink (`--q-text-on-dark-muted`, `--q-text-on-dark-dim`, `--q-cyan-lift`).

### What Writes on What

| Surface (Light / Dark)                 | Allowed Ink Tiers                              | Allowed Signal / Accent Ink                       |
| -------------------------------------- | ---------------------------------------------- | ------------------------------------------------- |
| `--q-bg` (canvas)                      | `--q-text`, `--q-text-muted`                   | `--q-accent-text`, `--q-error`, filled badges     |
| `--q-surface` (card)                   | `--q-text`, `--q-text-muted`, `--q-text-faint` | `--q-accent-text`, `--q-error`, all status badges |
| `--q-surface-sunken` (recess)          | `--q-text`, `--q-text-muted`, `--q-text-faint` | `--q-accent-text` (avoid cyan text on light)      |
| `--q-ground` / `--q-ink` (dark)        | `--q-paper`, `--q-text-on-dark-muted/dim`      | `--q-cyan`, `--q-cyan-lift`                       |
| Bright fills (`--q-accent`, status bg) | `--q-text-on-fill` / status dark ink only      | never light/white text on bright fills            |

### Statuses & Semantic States

Bright fill + dark ink across both themes; color never travels without a text label.

| Role        | Family     | Light (fill / ink)                    | Dark (fill / ink)           | Token prefix             |
| ----------- | ---------- | ------------------------------------- | --------------------------- | ------------------------ |
| `live`      | primary    | primary-85 / secondary-30             | primary-85 / secondary-30   | `--q-status-live-*`      |
| `building`  | sky        | sky-80 / sky-20                       | sky-70 / sky-20             | `--q-status-building-*`  |
| `attention` | secondary  | secondary-80 / secondary-20           | secondary-80 / secondary-20 | `--q-status-attention-*` |
| `failed`    | ink stamp  | transparent / 1.5px dashed `--q-text` | same                        | `.q-badge--failed`       |
| `tertiary`  | plum-berry | tertiary-80 / tertiary-20             | tertiary-80 / tertiary-20   | `--q-accent-tertiary-*`  |
| `error`     | crimson    | crimson-80 / crimson-20               | crimson-70 / crimson-20     | `--q-status-error-*`     |
| `warning`   | amber      | amber-80 / amber-20                   | amber-80 / amber-20         | `--q-status-warning-*`   |
| `success`   | emerald    | emerald-80 / emerald-20               | emerald-70 / emerald-20     | `--q-status-success-*`   |
| `info`      | sky        | sky-80 / sky-20                       | sky-70 / sky-20             | `--q-status-info-*`      |

Inline error text and invalid borders share `--q-error` (`crimson-40` light / `crimson-70` dark).

### Color Rulings

- **Cyan is a scalpel, not a wash.** Reserve `--q-accent` for the prompt underscore, primary CTA fill, blinking cursor, and link hover underlines. Never use cyan as a page background, large panel fill, or body text on light.
- **One primary CTA per viewport.** Never put two solid cyan buttons in competition.
- **Bright fills carry dark ink.** Never put white text on cyan or pastel tonal fills.
- **State rides with a label.** No color-only dots, stripes, or borders; failed states use the dashed ink stamp rather than red, keeping the release ledger's native vocabulary.

## Typography

### Families & Weights

| Role                                        | Face          | Weights / Features                                     | Token           |
| ------------------------------------------- | ------------- | ------------------------------------------------------ | --------------- |
| Display, headings, body, UI                 | Lexend        | 300–700 (capped at 700); `"Noto Sans SC"` CJK fallback | `--q-font-sans` |
| Machine voice: terminal, code, data, labels | Courier Prime | 400 / 700 + italic; `tabular-nums`, ligatures off      | `--q-font-mono` |

### The Type Ladder

Nine numbered steps (`--q-fs-0…8`, `--q-lh-0…8`). Every line box lands on a 4px multiple.

| Utility       | Size token         | Line token         | Composition                                                   |
| ------------- | ------------------ | ------------------ | ------------------------------------------------------------- |
| `.q-label`    | `--q-fs-0` (12)    | `--q-lh-0` (12)    | mono 400 · uppercase · `--q-tracking-wider` (+0.12em) · faint |
| `.q-caption`  | `--q-fs-1` (14)    | `--q-lh-1` (20)    | sans 400 · `--q-text-muted`                                   |
| `.q-data`     | `--q-fs-2` (15)    | `--q-lh-2` (24)    | mono · `tabular-nums` (separates body and caption)            |
| `.q-body`     | `--q-fs-3` (16)    | `--q-lh-3` (dial)  | sans 400 · 24px dense / 28px normal / 32px loose              |
| `.q-lead`     | `--q-fs-4` (18)    | `--q-lh-4` (28)    | sans 400                                                      |
| `.q-heading`  | `--q-fs-5` (20)    | `--q-lh-5` (24)    | sans 600                                                      |
| `.q-title`    | `--q-fs-6` (28)    | `--q-lh-6` (36)    | sans 600                                                      |
| `.q-subtitle` | `--q-fs-7` (32→44) | `--q-lh-7` (36→48) | sans 600 · `--q-tracking-tight` (−0.02em) · 20ch balanced     |
| `.q-display`  | `--q-fs-8` (40→64) | `--q-lh-8` (44→72) | sans 600 · `--q-tracking-tight` (−0.02em) · 20ch balanced     |

Use `.q-label--console` (`--q-tracking-wide`, `+0.08em`) for tight console eyebrows; keep `+0.12em` on marketing/site labels. Use `.q-mono` or `.q-num` for inline tabular numerals and `.q-measure` to cap prose at `65ch`.

### Typography Rules

- **Snap law:** Display and subtitle leading snaps to `round(nearest, size * 1.1, 4px)` (with `--q-lh-snap: 1.1` fallback).
- **Adjacent-role spacing:** Never stack two proportional roles 2px apart; 15px mono `.q-data` separates 16px body and 14px caption.
- **Voice separation:** Lexend never fakes mono; Courier Prime never sets marketing headlines.
- **Weight & size floors:** Lexend caps at `700`; `12px` (`--q-fs-0`) is the smallest type shipped anywhere.

## Layout, Rhythm, Elevation & Motion

### Spacing, Grid & Controls

- **4px rhythm:** Every vertical step — padding, margins, gaps, control heights, line boxes — is a multiple of 4px via `--q-space-2xs` (4) through `--q-space-4xl` (96). Section rhythm is 64–96px; intra-component gaps are 4–24px.
- **Shared control heights:** `--q-control-h-xs` (24px), `--q-control-h-sm` (32px), `--q-control-h-md` (40px), `--q-control-h-lg` (48px) govern buttons and inputs alike.
- **Container & shell:** `.q-container` max `1120px` with `24px` gutters; 12-column desktop grid; 64px sticky nav; 220px console sidebar (collapsing full width below 768px); breakpoints at `375 / 768 / 1024 / 1440`. Structural borders draw inside padding and never enter rhythm math.

### Radii & Elevation

| Token        | Value  | Use                                               |
| ------------ | ------ | ------------------------------------------------- |
| `--q-r-sm`   | `6px`  | Inputs, badges, filter chips, sidebar items       |
| `--q-r-md`   | `10px` | Cards, panels, terminal, **buttons (only shape)** |
| `--q-r-lg`   | `16px` | Modals, CTA bands, large feature tiles            |
| `--q-r-icon` | `24%`  | App-icon squircle                                 |

Hairlines carry structure; shadows only lift. `--q-shadow-1` lifts cards and hovered primary buttons; `--q-shadow-2` lifts dialogs and menus. No blur-as-depth, no neon glow, no stacked-card shadows.

### Focus & Motion

- **Focus:** `2px solid var(--q-focus)` with `2px` offset on `:focus-visible` (plus optional `--q-focus-ring-soft` 25% mix). Never remove focus outlines.
- **Durations:** `--q-dur-fast` (`150ms`) for hover, press, and focus; `--q-dur-move` (`240ms`) for dialogs and panels; ease `--q-ease` (`cubic-bezier(0.2, 0.7, 0.3, 1)`).
- **Signature motion:** `.q-cursor` blinks at `1.1s steps(1)`. Nothing else loops.
- **Reduced motion:** Under `prefers-reduced-motion: reduce`, all transitions/animations collapse to `0.01ms` and the cursor stays static.

## Component Patterns

- **Buttons (`.q-btn`)** — One shape (`--q-r-md`, no pills), shared control heights (`32 / 40 / 48px`), verb-led labels in Lexend. `--primary` (cyan fill, cobalt ink, weight 600) leans to `--q-cyan-hover`, lifts `translateY(-1px)`, and adds `--q-shadow-1` on hover, then presses flat on active. `--secondary` uses `--q-border-strong`; `--ghost` transitions muted → text on hover.
- **Badges & Statuses (`.q-badge`)** — 24px tall, `6px` radius, mono uppercase label with optional 6px `.q-dot`. Use release tokens (`--live`, `--building`, `--attention`, dashed `--failed`) for release ledgers and semantic tokens (`--error`, `--warning`, `--success`, `--info`, `--tertiary`) for general feedback.
- **Terminal Panel (`.q-terminal`)** — `--q-ground` fill, `--q-paper` text, `15/24` mono, cyan `$` prompt (`.q-prompt`), cyan output highlights (`.q-ok`), dimmed metadata (`.q-dim`), and blinking `.q-cursor`.
- **Cards, Tables & Bands** — `.q-card` pairs `--q-surface`, 1px `--q-border`, `--q-r-md`, and `--q-shadow-1` with a `.q-label` eyebrow. `.q-table` uses dense 24px leading, uppercase mono `th`, hairline row rules, and `.q-mono` tabular cells. `.q-band` is the always-dark `--q-ink` CTA container (`--q-r-lg`).
- **Forms & Composer (`.q-field`, `.q-input`, `.q-composer`)** — Visible `<label>` above 40px `--q-r-sm` inputs (`--q-border` → `--q-border-strong` on hover). Validate on blur, clear on edit; invalid inputs take a dashed ink border (`aria-invalid="true"`) with a single-line mono `.q-field__error` stating cause + remedy.
- **Nav, Sidebar & Dialogs** — `.q-nav` is 64px sticky with wordmark left, links right, and one primary CTA (disclosure menu `< 768px`). `.q-sidebar` is a 220px console rail marking the active route with `[aria-current="page"]` on info fill and pinning a mono status line to the bottom. `dialog.q-dialog` uses native `<dialog>`, `--q-r-lg`, `--q-shadow-2`, and returns focus to its trigger on close.

## Voice & Brand

Terse, verb-led, CLI-fluent. Locked brand copy: **"Ship 15x faster. Rollback in minutes!"** and CTA **"Join the Waitlist!"**.

- **Casing & formatting:** Sentence case everywhere except CSS-uppercased mono micro-labels. Product name is always lowercase `quantm` (wordmark `quantm_`). Commands, flags, versions, and numbers render in mono (`$ quantm release --rollback`).
- **Punctuation & tone:** Short declarative sentences, no hype or filler. Exclamation marks live only in marketing essence lines and the waitlist CTA — never in product UI, errors, or empty states. Never fabricate metrics.
- **Errors:** State cause + remedy in one line (`"No tag found for v2.3. Check quantm tag list."`).
- **Mark reproduction:** Web reproduction is vector-only via `assets/brand/quantm-logo-full-current.svg` (`currentColor` wordmark + cyan underscore) and `assets/brand/quantm-mark.svg`. Reproduce in one ink color on light or paper on dark with clear space ≥ the underscore height; never embed baked-background PNG exports on web surfaces.

## Guardrails

1. **No gradients, glows, glass, or blur** — flat fills and 1px hairlines only.
2. **No cyan washes** — never use cyan as a page background, large panel fill, or light-mode body text; one primary CTA per viewport.
3. **No uncertified hues or label-less color** — every color traces to the nine registered ramps through semantic aliases, and every status badge/dot carries a text label.
4. **Bright fills take dark ink** — never render white or light text on cyan or pastel status fills.
5. **No pills on buttons or switches** — `--q-r-md` (10px) is the button shape; `--q-r-sm` (6px) governs inputs, badges, and chips.
6. **Voice discipline** — proportional Lexend (≤ 700 weight) never fakes mono; Courier Prime never sets marketing headlines; all commands, versions, and data numerals use tabular mono.
7. **4px rhythm & 12px micro floor** — every line box, gap, padding, and control height stays on the 4px grid, and no type ships below 12px (`--q-fs-0`).
8. **Visible labels & honest errors** — never rely on placeholder-only inputs, keystroke-by-keystroke error punishment, or generic `"invalid input"` messages.
9. **Focus & reduced motion** — never strip `:focus-visible` rings, and always honor `prefers-reduced-motion: reduce`.
10. **No restyled wordmark or placeholder copy** — never uppercase `QUANTM`, never crowd the mark, and never ship lorem or invented metrics.

## Quick Token Reference

- **Surfaces:** `--q-bg` · `--q-surface` · `--q-surface-raised` · `--q-surface-sunken` · always-dark `--q-ground` / `--q-ink`
- **Ink:** `--q-text` · `--q-text-muted` · `--q-text-faint` · `--q-text-on-accent` / `--q-text-on-fill` · `--q-text-on-dark-muted` / `--q-text-on-dark-dim`
- **Borders & focus:** `--q-border` · `--q-border-strong` · `--q-focus` · `--q-focus-ring-soft`
- **Accents:** `--q-accent` (`#3CE9E5`) · `--q-accent-hover` · `--q-accent-text` · `--q-accent-soft` · `--q-accent-tertiary-bg/-text`
- **Statuses & semantic:** `--q-status-live-*` · `--q-status-building-*` · `--q-status-attention-*` · `--q-status-error-*` · `--q-error` · `--q-status-warning-*` · `--q-status-success-*` · `--q-status-info-*`
- **Type:** `--q-font-sans` (`Lexend`) · `--q-font-mono` (`Courier Prime`) · `--q-fs-0…8` · `--q-lh-0…8` · `[data-leading="dense"|"loose"]` · `.q-label` … `.q-display` · `.q-mono`
- **Layout & shape:** `--q-space-2xs…4xl` (4px grid) · `--q-control-h-xs/sm/md/lg` (24/32/40/48) · `--q-r-sm/md/lg/icon` (6/10/16/24%) · `.q-container`
- **Elevation & motion:** `--q-shadow-1/2` · `--q-dur-fast` (150ms) · `--q-dur-move` (240ms) · `--q-ease` · `.q-cursor`
