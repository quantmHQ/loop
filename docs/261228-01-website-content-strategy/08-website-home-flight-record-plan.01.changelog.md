# Phase 01: Flight record page at `/flight-record`

- **What changed**
  - `apps/www/src/routes/(public)/flight-record/+page.md` — new. The proposal `07-flight-record.md` as a mdsvex page: title, lede, ten sections in proposal order, References as plain text. The page carries no mermaid. The seven tables are HTML with `scope` and `data-label`.
  - `+page.ts` — new. `load` returns `title` (`From PRD to Pull Request: the flight record | Quantm`) and `description`.
  - `+layout.svelte` — new. Article shell `.post.record > article > .content`. It imports the blog prose sheet and the page sheet.
  - `style.css` — new. Prose rhythm overrides scoped to `.post.record`. Tables render as tables at ≥1024 px and as stacked cards below 1024 px. Cells use Lexend.
  - `flight-record-comic{,-1360}.webp`, `flight-record-timeline{,-1360}.webp` — new. Two figures, two renditions each, imported as Vite assets with `srcset`. Each figure links to its 2720 px file.
  - `apps/www/vite.config.ts` — `/flight-record` added to `prerender.entries`. The page is an orphan until `[home-page]` links it.
- **What it cost**
  - Four webp files, 1.28 MB in total (600, 330, 225, 126 KB). A phone loads the 1360 px renditions (350 KB for both figures).
- **Decisions**
  - New route, not `/blog/[slug]`. The blog pipeline is closed: a `Categories` union, an index that lists each entry, and Pill/date/author chrome. The blog route would invent metadata and change the blog index.
  - Mermaid removed by the author's steering: the site does not render mermaid. The timeline figure replaces the gantt; the comic replaces the fleet state diagram. The Builder and sequence diagrams have no replacement.
  - Tables as HTML, not pipe tables. Stacked rows need a label on each cell; `scope` and `rowheader` need markup. The cell text is the proposal's.
  - Cells in Lexend by the author's steering, not the `.q-table` mono pattern in `DESIGN.md`.
  - Proposal baseline: main's `07-flight-record.md` as edited at 10:15 (planner wording, "from a human", no brackets). The raise, plan, and brief on disk still name mermaid blocks and three brackets; the author's steering supersedes them.
  - Rhythm rules scoped to `.post.record`. Vite ships the borrowed blog sheet in a shared chunk after the page sheet; equal specificity loses on order.
- **Out-of-set ledger**
  - A `rsvelte format` pass at 10:31:16 rewrote eight tracked files outside the node: `libs/ui/src/lib/theme.css` (one value wrapped), two `.agents/skills/website/references/*.md`, and table padding in the proposal, the three briefs, and the plan. No value changed. The author ruled keep; they commit with this node.

## Post-land steering (2027-01-01)

### What changed

- `apps/www/src/content/flight-record.svx` — Updated frontmatter `description` to match the condensed lede, condensed body prose across all sections to dry telemetry, and removed `## What held; what one run cannot prove`, `## References`, and internal investigation commentary.
- `apps/www/src/routes/(content)/content.css` — Changed `.post.record th` and mobile `.post.record td::before` to `text-transform: none`, set `.post.record .content h2` (`margin-block: var(--q-size-8) var(--q-size-2)`) and `h3` (`margin-block: var(--q-size-7) var(--q-size-2)`), and added CSS rationale comments from `docblock`.

### Decisions

- Steering override on `07-flight-record.md`: Stripped internal author source references and retrospective caveats from `/flight-record` and condensed prose per operator steering.
- `.post.record` table and heading rhythm: Scoped `text-transform: none` and `h2`/`h3` spacing rules strictly to `.post.record` in `content.css` so blog and guide routes stay unchanged.

### Out-of-set ledger

- `apps/www/src/routes/(content)/[...slug]/+page.svelte`, `apps/www/src/routes/(content)/[...slug]/+page.ts` — Reformatted arrow parens by `rsvelte format` during quality verification; committed with this pass.
