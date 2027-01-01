# Phase 01: one content frame — registry, catch-all route, one layout, one sheet; blog, chrome, and the two carried pages moved onto it

<expectation>

- **What changed** — one line per file. What changed on the product surface.
  - `apps/www/src/lib/content.ts` — `SLUGS` and `lookup` over `src/content/**/*.svx`; slug is the path under `content/` without extension; `published: false` is excluded and refused.
  - `apps/www/src/lib/types/blog.ts` — `PostMeta` gains `description`; `Post`, `PostHeading` removed.
  - `apps/www/src/routes/(content)/[...slug]/{+page.ts,+page.svelte}` — one route renders every page; `entries` seeds prerender from `SLUGS`; `lookup` throw → 404; wrapper keyed by frontmatter `kind`.
  - `apps/www/src/routes/(content)/{+layout.svelte,content.css}` — one layout imports one sheet; sheet carries blog prose, prism, `.blog`, `.post.record`, `.guide`.
  - `apps/www/src/routes/(content)/blog/{+page.ts,+page.svelte}` — index reads `SLUGS`.
  - `apps/www/src/routes/+layout.svelte` — head and chrome merged into the root layout.
  - `apps/www/src/routes/(public)/` — removed; 17 files.
  - `apps/www/src/routes/{+page.ts,+page.svelte,landing.css,data.json}` — homepage at the root; its components in `src/lib/components`.
  - `apps/www/src/content/{flight-record,get-started}.svx` — carried; frontmatter `title`, `description`, `kind`; four webp in `static/`.
  - `apps/www/src/content/blog/*.svx` — renamed from `.md`; `# {title}` and `description` added.
  - `apps/www/src/lib/components/block.svelte` — copy row; the swap runs for the guide only.
  - `apps/www/src/lib/illustrations/` — landing-page components, moved out of the kit.
  - `apps/www/vite.config.ts` — `.svx` only; runes, sveltekit extensions, `prerender.entries` removed; `anchors()` and `adapter-auto` stay.
  - `libs/ui/src/lib/components/{button,consent,field,icon,input,logo,theme}/` — one folder per component: component, `index.ts`, `api.yaml` or a ruled skip; `Logo`, `SwitchTheme`+`theme`, `ConsentBanner`+`consent` hoisted from the app; types exported.
  - `libs/ui/src/lib/vendors/google/` — `GoogleAnalytics` + `gtag` hoisted.
  - `libs/ui/{.gitignore,project.json,tools/gen-icons.cjs}` — `icons.json` output path followed `icon/`.
- **What it cost** — no dependency change; `apps/www/package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` byte-identical to base.
- **Decisions**
  - `=page` dropped from the catch-all: Kit 3.7.0 reads one `params` entry (`defineParams`), not `src/params/<name>.ts`; the registry gate lives in `lookup`.
  - `adapter-auto` stays — the deploy target is an outside-scope finding (plan `:9`, `:58`); `:26`/`:49` are stale.
  - `anchors()` stays — `vite.config.ts` is its consumer; `:21`/`:46` reversed.
  - Carried pages keep their wrapper and rhythm — `kind` selects `.post.record` or `<article class="guide q-measure">`; the copy-row swap is guide-only because a multi-line block must not enter the single-line input. Plan `:12`/`:38` and raised `:11` reversed: a tooling phase changes no pixel.
  - Posts are self-contained — `# {title}` prepended (the old route rendered it); date and author stay on the index.
  - Kit boundary lifted — the "libs/ui is unchanged" check is red by design.
- **Out-of-set ledger**
  - `libs/ui/**` — entire restructure; boundary lifted.
  - `apps/www/src/app.html` — comment referent: `theme.svelte.ts` → the kit's theme store.
  - `content.css` — `.post` flex-row built for the deleted TOC aside, and the doubled `pre[class*='language-']` in the prism block, carried verbatim from the source sheets; dead, not restyled.
  - `.agents/skills/website/references/components.md` — lags the ruled tree; teaches no Kit 3.7.0 matcher form.

</expectation>
