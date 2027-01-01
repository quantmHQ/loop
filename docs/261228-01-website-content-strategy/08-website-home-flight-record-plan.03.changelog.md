# Phase 03: The Get started page is a normal route carrying the proposal copy, each command in a disabled field with a copy control

<expectation>

- **What changed**
  - `apps/www/src/routes/(public)/get-started/+page.md` — the page. mdsvex route page; proposal lines 1–75 verbatim (title, lede, harness line, Install, Launch, Create, Refine, Learn).
  - `apps/www/src/routes/(public)/get-started/+page.ts` — `load` derives `title` (h1 + ` | Quantm`) and `description` (first paragraph) from `./+page.md?raw`. No literals.
  - `apps/www/src/routes/(public)/get-started/+layout.svelte` — `article.guide.q-measure` shell. On mount, each `<pre>` is replaced by `Block` through `mount(…, { anchor })`.
  - `apps/www/src/routes/(public)/get-started/block.svelte` — one code block as a disabled kit `Field.Input` beside a kit `Button` (`secondary`, `icon`, `md`). Copy writes the command; the icon shows `check` for 2 s.
  - `apps/www/src/routes/(public)/get-started/get-started.css` — `.guide` prose on `--q-*` tokens; `.guide > pre` is the prerendered stand-in for `.cmd` with the same height and margins; `.cmd` is the field row.
  - `apps/www/vite.config.ts` — `prerender.entries` gains `/get-started`. No header or footer link reaches the page.
  - `libs/ui/tools/gen-icons.cjs` — `copy` and `check` aliases from `lucide`.
- **What it cost** — `+page.ts` embeds the markdown source as a string (`?raw`, about 4 KB) on server and client, beside the compiled page module.
- **Decisions**
  - Steering set the page as a normal route, not a `/blog/[slug]` article. The article route requires frontmatter (`excerpt`, `date`, `category`, `author`) that the proposal does not carry and that no `Categories` value fits.
  - Steering removed `## References` and `## Manual MCP configuration`. The work order and the proposal at HEAD still name them. Six code blocks remain: one `sh`, five `text`, all single-line commands.
  - `+page.md` is the route page so the copy stays byte-verbatim. The copy control mounts client-side because the markdown cannot carry a component and the mdsvex options are global to the blog.
  - The prerendered `<pre>` matches the input's box so hydration does not shift layout.
  - `.tok` syntax tokens stay one color (ruling).
- **Out-of-set ledger**
  - `libs/ui/tools/gen-icons.cjs`: two icon aliases. The kit had no copy or check glyph; the kit icon channel is the one home for glyphs. `gen-icons` regenerates `icons.json` on the next `@quantm.io/ui` build.

</expectation>
