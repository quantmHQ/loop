# Audit — the adopted system, rendered and audited by two tools

Date: 2026-12-30. Status: record. Authority: the two audit reports as delivered by the auditing run; both are reproduced verbatim below, unedited. Target: `apps/www` served at localhost:5173 — routes `/`, `/blog`, `/blog/golang-channels`, themes light and dark, viewports 1440 and 390. `DESIGN.md` remained the conflict winner throughout; neither audit changed a project file.

---

# Impeccable audit — quantm.io (`apps/www`) after design-system adoption

Routes `/`, `/blog`, `/blog/golang-channels` · light + dark · 1440×900 + 390×844 · served at localhost:5173 (pre-existing server reused — my `nx serve` attempt hit vite's command lock and exited; nothing I started is left running).

## Audit Health Score

| #         | Dimension                | Score     | Key finding                                                                         |
| --------- | ------------------------ | --------- | ----------------------------------------------------------------------------------- |
| 1         | Accessibility            | 3/4       | Logo link has no accessible name (WCAG 4.1.2, Level A)                              |
| 2         | Performance              | 3/4       | Medium-CDN images at `fit:4800`, `loading="auto"`; @fontsource dep unused           |
| 3         | Theming                  | 3/4       | Both themes fully tokenized; brand-mark underscore is raw hex `#32e6e2`             |
| 4         | Responsive               | 2/4       | Blog/post content pinned to a 640px left column — ~700px dead space at 1440         |
| 5         | Implementation Integrity | 2/4       | Kit adoption real but partial; nav/band/scroll-to-top/expert CTA bypass the grammar |
| **Total** |                          | **13/20** | **Acceptable — significant work needed**                                            |

**Detector verdict** (`impeccable detect`, both viewports): one deterministic finding — `kicker-above-heading` on the post (`div.eyebrow` "GOLANG" above H1). Likely a false positive (category tag, not marketing kicker), flagged for the record. No other automated failures.

## Executive Summary

- Audit Health Score: **13/20** (Acceptable — significant work needed)
- Issues: **17** — P0: 0 · P1: 4 · P2: 7 · P3: 6
- Top issues: (1) blog/post desktop layout pinned left with a dead right half; (2) two competing solid-cyan CTAs on the post page, one of them a dead non-kit link; (3) unnamed logo link (WCAG Level A); (4) brand-mark underscore on an unregistered raw hex.

## Findings

### Critical

1. **Blog/post layout pinned left; half the desktop canvas is empty** — `/blog` + `/blog/golang-channels` · both themes · 1440. Evidence: `main` 1344px wide; `.blog` computed `max-width: 640px` at x=48; band card spans 1344px with content in its left 640px only (`.playwright-mcp/audit-blog-light-1440-full.png`, `audit-post-light-1440-full.png`). Violates DESIGN.md "Container & shell: `.q-container` max 1120px, 12-column grid"; playbook responsive "fixed widths".
2. **Two solid-cyan CTAs compete on the post page** — `/blog/golang-channels` · both themes · 1440 + 390. Evidence: sticky ToC (`top: 20px`) keeps `a.action` bg `rgb(60,233,229)` in-viewport while `button.q-btn--primary` "Join the Waitlist!" scrolls into view; the expert link is `href="#"` (dead). Violates "One primary CTA per viewport. Never put two solid cyan buttons in competition"; component grammar + `button.svelte`'s "routes compose this instead of styling buttons in place". _(Launcher note confirmed: the scroll-to-top is `button.scroll-to-top`, 52×52, white bg, `aria-label="Scroll back to top"` — **not** `.q-btn`; the kit Button explicitly ships no icon-only variant ("Non-goals: … no icons … waits for a consumer"), so this is its missing consumer — either way the hand-styled button is the drift.)_
3. **Logo link has no accessible name** — all routes · both themes · all viewports. Evidence: `<a href="/"><svg…>` — empty text, no `aria-label`/`title`, svg not `aria-hidden`; second tab stop announces nothing. Violates WCAG 2.4.4/4.1.2 (Level A); playbook "missing ARIA".
4. **Wordmark underscore on an unregistered raw hex** — all routes · both themes. Evidence: logo's underscore path fill `#32e6e2` vs token `--q-accent` `#3CE9E5`; all other paths `currentColor`. Violates guardrail 3 ("every color traces to the nine ramps through semantic aliases") and the `quantm-logo-full-current.svg` mark-reproduction clause.

### Major

5. **Article images: wrong alt + unoptimized delivery** — post · both themes · 1440/390. Evidence: 3 images from `miro.medium.com/v2/resize:fit:4800…`, all `alt="Svelte"` on a Go article; `loading="auto"`; 640px slot fed 4800px sources. Violates WCAG 1.1.1; playbook "images without lazy loading, unoptimized assets".
6. **Nav is not `.q-nav`** — all routes · both themes · 1440/390. Evidence: measured 84px, `position: static`, no `.q-nav` class, no nav CTA; at 390 the header stacks to 188px with links inline, no disclosure menu. Violates "`.q-nav` is 64px sticky … one primary CTA (disclosure menu < 768px)".
7. **Waitlist band is not the always-dark `.q-band`** — `/`, `/blog` · light theme (coincidentally correct in dark) · 1440/390. Evidence: band + parent computed `rgba(0,0,0,0)` on the page canvas. Violates "`.q-band` is the always-dark `--q-ink` CTA container (`--q-r-lg`)".
8. **Form invalid-state contract not wired** — `/`, `/blog` waitlist · light verified. Evidence: `not-an-email` + blur → no `aria-invalid`, no error element, border still `1px solid rgb(186,202,200)`; inputs not `required`. Violates "Validate on blur … dashed ink border (`aria-invalid`) with a single-line mono `.q-field__error`"; guardrail 8.
9. **`.q-lead` misused at weight 700 for every landing H3** — `/` · both themes · 1440. Evidence: all feature H3s render `.q-lead` 18px/28px `w700`; ladder defines lead = sans 400 and headings as `.q-heading` 20/24/600. Systematic across all 5 sections.
10. **Blog H1 off-ladder and invisible; post H1 mis-tracked** — `/blog` · both themes · 1440. Evidence: index H1 32px/**28px** lh (line box < glyph size), w700 — matches no ladder step; element is 1×1px absolute so no visible page title. Post H1 uses 44/48 (subtitle values) but w700 + `letter-spacing: normal` (spec 600 + `--q-tracking-tight`). Violates the type ladder.
11. **Code blocks render generic `monospace`, not Courier Prime** — post · both themes. Evidence: every `pre` computed `font-family: monospace`, 16px/24 (terminal spec 15/24), `border-radius: 0`, `font-variant-numeric: normal`; inline `code` correctly Courier Prime. Violates "Voice separation … machine voice = Courier Prime", `.q-terminal` 15/24, tabular-nums.

### Minor

12. **Cyan feature icons** — `/` · both themes · 1440/390: 6+ `.featurelist-highlight-icon` svgs in `rgb(60,233,229)` on light (1.35:1, decorative-exempt), not `aria-hidden`. Violates "Cyan is a scalpel" reserved-use list.
13. **Theme toggle 40×24 target** — all routes · 390: detector `meets44px: false` (meets the 24px minimum); token `--q-control-h-xs` vs playbook target guidance.
14. **Voice/casing** — footer "© 2026 Quantm" (law: lowercase `quantm`); "Talk to An Expert" mid-title capital; extra exclamation CTA beyond the locked copy pair.
15. **Type/rhythm polish** — `/` 1440: H1 tracking `normal` (spec −0.02em); hero subline 20px/28px (off-ladder); h1 UA margins 42.88px (off 4px grid, no reset); feature sections pad 48px (< 64–96px rhythm).
16. **Imagery + naming** — theme-aware kit illustrations contradict "cool, cyan-lit datacenter photography only"; `.feature.dark` actually maps `--q-surface-sunken` (renders correctly both themes — `#EFF3FF` light / `#061424` dark measured — but the class name shadows the `[data-theme]` axis).
17. **Dep/font hygiene** — `@fontsource/lexend` in dependencies but fonts load from fonts.gstatic.com; hover underline on post links is cobalt `currentColor`, not the reserved cyan.

## Systemic patterns

Route-level compositions bypass kit components (nav, band, scroll-to-top, expert CTA, cards); the ladder is exact where `.q-title`/`.q-heading` are used and drifted wherever type is hand-styled. Color math itself is clean — failures are structural.

## What works

Contrast 6.2–16.3:1 everywhere in both themes; the 6.21:1 fixed primary pair exact; 2px+2px `:focus-visible` rings on every stop with working skip link and named icon buttons; `prefers-color-scheme` fallback correct with cleared storage; toggle syncs `data-theme` + storage + `aria-pressed`; reduced motion collapses to 0.01ms; zero horizontal overflow at 390 on all routes; 16px inputs; console 0 errors / 0 warnings; no gradients, glow, or blur anywhere.

## Recommended actions

1. **[P1] `$impeccable adapt`** — rebuild blog/post shells on `.q-container` (1120px) so the reading column centers.
2. **[P1] `$impeccable distill`** — make or remove the ToC expert CTA as a real `.q-btn--primary`; end the two-cyan competition.
3. **[P1] `$impeccable harden`** — name the logo link, fix image alts + lazy loading, wire `aria-invalid`/`.q-field__error` on blur.
4. **[P1] `$impeccable extract`** — token-cyan underscore in the mark; add the icon-button variant to `button.svelte` (scroll-to-top is its consumer); re-express nav/band as `.q-nav`/`.q-band`.
5. **[P2] `$impeccable typeset`** — Courier Prime + 15/24 + tabular-nums on `pre`; H3s to `.q-heading`; visible on-ladder blog title; tracking-tight on display.
6. **[P3] `$impeccable polish`** — casing, cyan discipline + `aria-hidden`, 64px section rhythm, self-hosted fonts.

Report copy saved to `apps/www/.impeccable/audit/2026-12-30T22-32-20Z__project.md`. Re-run `$impeccable audit` after fixes to see the score improve.

Impeccable found setup issues in your project. Run `/impeccable doctor` to see them. Fixing them lets Impeccable catch design problems as you build.

---

# Hallmark audit — quantm.io (`apps/www`)

Genre inferred **modern-minimal** (unstamped project; dev-tool marketing). Pre-flight: `DESIGN.md` at the repo root is a locked system and wins system choices; no `.hallmark/brand-spec.md`; fonts Lexend + Courier Prime via Google Fonts; dev server reused at localhost:5173. Static tier: `sloplint --before` over `apps/www/src/routes` (22 files) · render tier: sloplint's puppeteer was unavailable, so the R/J gates were walked from harness screenshots (`.playwright-mcp/hm-www-light-1280-hero.png`, `hm-www-light-1920-hero.png`, plus the earlier light/dark 1440/390 set). No project file was touched.

**The read, four lines**

1. **For** — pre-launch release-engineering tool; the one action is _join the waitlist_; audience is platform/dev teams.
2. **Works, stays** — a genuinely token-driven two-theme system (every measured text pair 6.2–16.3:1, both themes); flat navy/cyan identity with a consistent illustration kit; the fold is honest at 1280×800 (headline 191–335, lede 378–462, primary action 509–549, visual 132–565 — all visible, 44b **pass**); zero horizontal scroll at 320/390/1440/1920; word budget in the hero window 56 words (58 **pass**); container caps ~1344 px centred at 1920 with 288 px gutters (44d **pass**).
3. **Reads as generated** — the tracked-caps `GOLANG` chip over a category the headline already states; an 11-hue syntax palette divorced from the token system feeding code blocks set in generic `monospace` (the machine voice the brand is built on, dropped); cyan accent sprayed across six feature-list icons; the blog index and post pinned to a 640 px column with the right half of a 1344 px canvas empty.
4. **Broken** — logo link with no accessible name; decorative SVGs unlabeled; a waitlist form that cannot submit wearing stale reCAPTCHA small print (the source comment says so itself: `footer.svelte:22` — "the form anchors the layout and never submits. The reCAPTCHA small print below is stale copy from the old site."); no Hallmark stamp (context: not a Hallmark build — a redesign adds it, gate 20).

## Findings by tier

### Floor — FAIL

| Gate                                       | Where (file:line)                                                                                                                 | Render evidence                                                                                                                                                                                                                        | The read                                                                                                                                                                  | Settles at                                                                              |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **48** colour/font literals outside tokens | `blog/[slug]/style.css:9–19` — 11 raw hex (`--code-text #c3cee3`, `--code-selection #363636`, `#f07178`, `#c792ea`, `#f2ff00`, …) | rendered code ink `rgb(195,206,227)` = the literal; `pre` also computes generic `monospace`, not Courier Prime (post · both themes · 1440/390)                                                                                         | a private palette grown beside the locked token system, and the brand mono face absent exactly where the machine speaks                                                   | **polish** — lift into `:root`, remap to `--q-ground`/`--q-paper`/`--q-font-mono` 15/24 |
| **67** tracked-caps label                  | `blog/pill.svelte:62` (`.pill-text` uppercase)                                                                                    | `GOLANG` chip, mono uppercase ≤ 12 px on `/blog` + both posts, both themes                                                                                                                                                             | the house-rule tell; **direct collision with the locked system** — DESIGN.md specifies `.q-label` mono uppercase +0.12em, so only the owner can reconcile system vs Floor | **polish** (body face, sentence case, untracked) — needs owner sign-off                 |
| **54** the eyebrow                         | `blog/[slug]` post header (static scan flagged `blog/+page.svelte:17`, which is actually the sr-only `<h1>Blog</h1>`)             | `GOLANG` pill sits over a headline containing "in Golang" — the tag carries no fact the reader lacks (post · both themes)                                                                                                              | redundant category eyebrow; the detector's `/blog` hit clears once the hidden 1×1 px h1 becomes a visible title                                                           | **polish**                                                                              |
| **34** overflow-x guard                    | `app.css` (html/body) — `overflow-x: visible` on both                                                                             | no measured overflow 320→1920 (`scrollWidth == innerWidth` everywhere), so latent, but the Floor requires `clip` on both roots                                                                                                         | the guard exists for the day content overflows; today nothing does                                                                                                        | **polish** — one line each on `html`, `body`                                            |
| **33** decorative SVG unlabeled            | `feature/feature-list-icon.svelte:12`, `logo.svelte:13`                                                                           | 6+ cyan feature icons and the header logo SVG render with neither `aria-hidden` nor a label; logo is an unnamed link's only content (all routes, both themes)                                                                          | also the WCAG 4.1.2 unnamed-logo-link defect                                                                                                                              | **polish** — `aria-hidden` on the icon set, `aria-label="quantm home"` on the logo link |
| **70-adjacent, honesty**                   | `footer.svelte:22–24`                                                                                                             | form `onsubmit={preventDefault}` only, no endpoint, no success state (letter of 70 passes — nothing fake is printed); the reCAPTCHA small print beneath claims protection for a submission that cannot happen (all routes, light+dark) | misleading affordance; the code comment already confesses it                                                                                                              | **polish** — cut the stale line or wire the endpoint; name it in the handoff            |

Dismissed with evidence: **27** (motion without reduced-motion fallback) fired on `landing.css:1` at file scope, but the composed cascade carries the fallback — under emulation every transition collapses to 1e-05s (measured) — recorded DISMISSED.

### Reflex — fix or waive

| Gate                                         | Where                                                 | Evidence                                                                                                                                                                                | Depth                                                                                                                                                      |
| -------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **80** drawn illustration                    | `libs/ui/src/lib/illustrations/*` rendered on `/`     | hero SVG 661×561 px (144 paths, 31 fills), section SVGs 409×408 px (90–405 paths), none carrying `aria-label`/`role` (landing · both themes)                                            | waivable on record as the brand's illustration system; otherwise **restyle** toward product captures (gate 84: the product exists — the repo is next door) |
| **44c** hero under-fills its screen          | `/` · light+dark · 1440×900                           | hero bottom y=701, next section starts y=749 — 11 px above the 760 floor                                                                                                                | **polish** — grow the visual or head, never copy                                                                                                           |
| **39b** control height                       | all routes · both themes                              | buttons/inputs render 40 px on a marketing page (44–52 wanted; app-UI guard doesn't apply) — **locked-system collision**: `--q-control-h-md` is DESIGN.md law                           | waive on record, or owner revises the system                                                                                                               |
| **77 + 58** the thin section / screen budget | `/blog`, `/blog/golang-channels` · both themes · 1440 | body column 640/1344 = 48% of container; right half empty; first excerpt runs ~78 words + title + meta ≈ 90+ in the first window while the second post shows the right one-line pattern | the composition itself — only a **restyle/full** run settles; excerpt trimming is polish                                                                   |
| **78** section heads too small               | `/blog` · 1440                                        | median item H2 renders 20 px (≪ 40)                                                                                                                                                     | dismissible on record for an index/listing shape; otherwise **restyle**                                                                                    |
| **26b** missing states                       | `landing.css` / kit                                   | no `:disabled` styling anywhere; the page has form controls                                                                                                                             | **polish** — three disabled channels in the kit                                                                                                            |
| **49** `switch.svelte:9` label (WARN)        | header theme toggle                                   | static hit is the Svelte `{#if}` block; rendered control is icon-only 40×24 — recorded DISMISSED at render                                                                              | —                                                                                                                                                          |

### Finish — answered, never blocking

- **F26** — at 390 the H1's last line is the lone word "minutes!" (hard `<br>` after "faster."); balance or drop the break.
- **F19** — five weights running (Lexend 400/600/700 + Courier 400/700); one stray element computes **Arial** (a face outside tokens — fold into the 48 fix).
- **F14** — helper text slot has no reserved `min-height: 1lh` (measured 0/20px).
- **F16** — `::selection` and `caret-color` themed ✓; `scrollbar-color: auto` ✗.
- **F3** — static WARNs on `.post h1`/`.hero-content h1` are false at render (both compute `text-wrap: balance`); blog item titles still unbalanced.
- **F21** — heading level skipped: last content H2 → footer band H4.
- **76 (WARN)** — post images hotlinked from `miro.medium.com` (load today; fragile and unoptimized — pairs with the impeccable P2).
- **19 (WARN)** — "All rights reserved" stock footer line (`footer.svelte:59`).

## Verdict

**Floor 15 standing FAIL instances across 5 gates · Reflex 6 (1 dismissed at render) · Finish 7 answered.** The system underneath is real and worth keeping — the failures are almost all _polish_-depth (tokens, labels, attributes, one stylesheet) except the blog composition, where only a restyle or full run settles the left-pinned column. The two locked-system collisions (67/39b vs `DESIGN.md`) are owner decisions, not code decisions. Lightest path: **polish** for gates 48/33/34/54/67/26b/44c + the Finish list; **restyle** for the blog shell (77) if the right half is to earn its keep.
