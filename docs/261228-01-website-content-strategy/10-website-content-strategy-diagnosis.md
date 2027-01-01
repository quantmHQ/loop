# apps/www content pages: diagnosis

## Symptom

Each new content page in `apps/www` costs a route directory, a layout, a prose stylesheet, and an edit to `vite.config.ts`. The first two pages paid it separately, in two worktrees at `74e7489`, and both edited the same line.

| Tree                                         | One page, as built                                                                                         | Build-config edit                                           |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| worktree `quantm.261228-01-get-started-page` | 5 route-local files: `+layout.svelte`, `+page.md`, `+page.ts`, `block.svelte`, `get-started.css`; 3 `:is(` | `vite.config.ts:22` `prerender.entries` plus `/get-started` |
| worktree `quantm.flight-record-page`         | 8 route-local files: `+layout.svelte`, `+page.md`, `+page.ts`, `style.css`, 4 webp; 2 `:is(`               | the same line plus `/flight-record`                         |
| reference `../rexun/apps/website`            | 7 pages as 7 files under `src/content/`, served by 4 files in `routes/(public)/[...slug=page]/`            | none; no `prerender` key                                    |

The worktree files are uncommitted; the two branches collide on line 22 at merge.

The report names three regressions from the rexun landing: the layout group's name, `.md` instead of `.svx`, and a build-config entry per page.

## Traced path

Surface to origin; each stop is a file and a line.

### Prose styling repeated per page

`flight-record/+layout.svelte:4` imports `../blog/[slug]/style.css` across route boundaries. Its `style.css:1` then restyles under `.post.record .content` and undoes the imported list rules (`li { position: static; padding-left: 0 }`). `get-started/get-started.css` writes a third grammar under `.guide`.

The sheet both reach for is owned by the blog route: [blog/\[slug\]/+layout.svelte:3-4](<../../apps/www/src/routes/(public)/blog/[slug]/+layout.svelte#L3-L4>) imports `./style.css` and `./prismjs.css`. Both per-page sheets restyle headings, paragraphs, lists, and code.

### Heading anchors unstyled

- `flight-record/style.css`: `:is(h1, h2, h3, h4, h5, h6) a { color: inherit; text-decoration: none }`
- `get-started/get-started.css`: `:is(h1, h2) > a { color: inherit }`

The links come from [vite.config.ts:9](../../apps/www/vite.config.ts#L9): `@mdsvex/plugin-anchors` wraps every heading that has an id in `<a href="#id">`. [theme.css:592-602](../../libs/ui/src/lib/theme.css#L592-L602) paints every `a` in `--q-accent-text`. No committed rule under `apps/www/src` or `libs/ui/src/lib` styles a heading anchor, and the blog's `style.css` has none.

Built output in the flight-record worktree carries 15 heading links in `flight-record.html` and 4 in a blog post (uncommitted).

### Markdown as a route file

Both worktrees placed content in route directories as `+page.md`. [vite.config.ts:11](../../apps/www/vite.config.ts#L11) adds `.md` to SvelteKit's `extensions`; the default is `['.svelte']` (`@sveltejs/kit 3.7.0`, `src/core/config/options.js:115`) and route-file-ness follows that list (`src/core/sync/create_manifest_data/index.js:176, 324-329`). A `.md` file is therefore either content or a route.

The extension also states the wrong contract. mdsvex compiles `.md` and `.svx` identically (the flight-record `+page.md` carries a `<script>` import block and `{expr}` attributes), but `.md` reads as plain markdown, so page-specific design is not written in the content. `get-started/+layout.svelte:9-22` adds a copy button to code blocks as DOM surgery after hydration (`pre.replaceWith(shell); mount(Block, …)`).

### No loader for a non-blog page

[apps/www/src/lib/content.ts:11](../../apps/www/src/lib/content.ts#L11) globs `../content/*.md`, one level, and only `blog/+page.ts:2` and `blog/[slug]/+page.ts:4` consume it. `get-started/+page.ts:2-3` takes title and lede from `src.split('\n\n')` over `+page.md?raw`; no frontmatter reaches the head.

### Pages listed by hand

[vite.config.ts:21-23](../../apps/www/vite.config.ts#L21-L23) lists `/`, `/blog`, and the two posts in `prerender.entries`. SvelteKit's `crawl` defaults to `true` (`options.js:230`) and the root [routes/+layout.ts:4](../../apps/www/src/routes/+layout.ts#L4) already prerenders from `/`. `header.svelte` and `blog/+page.svelte` link all four entries, so the list carries only pages nothing links yet; each new page edits the build config.

### A group with nothing to mark

[routes/(public)/+layout.svelte](<../../apps/www/src/routes/(public)/+layout.svelte>) is the only group. The root [routes/+layout.ts:4-5](../../apps/www/src/routes/+layout.ts#L4-L5) already sets `prerender = true; ssr = true`, so the group overrides nothing, and in a marketing site every route is public, so the name carries no information. The group arrived in `bc2fdaa` (route groups and namespaced sheets per the rexun pattern).

In rexun the same name is correct: `(public)` opposes `(dashboards)`, which runs `ssr = false` behind a different chrome, and `routes/(public)/+layout.ts:8-9` overrides the root `routes/+layout.ts:9`.

## Root cause

Nothing in `apps/www` owns content except the blog route and the build config. A new content page has no frame to inherit, so each page builds one.

| Property                                  | Reference                                               | Effect                                                                       |
| ----------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------- |
| the prose sheet belongs to the blog route | `blog/[slug]/+layout.svelte:3-4`                        | every non-blog page re-derives prose and reaches across routes for it        |
| `.md` is a route file                     | `vite.config.ts:11`                                     | content lands in route directories; a page is a layout, a sheet, and a route |
| heading anchors injected, never styled    | `vite.config.ts:9`, `theme.css:592-602`                 | per-page `:is(…)` compensation; blog headings render as accent links         |
| the registry is the blog's                | `src/lib/content.ts:11`                                 | no loader for a non-blog page; frontmatter does not reach the head           |
| pages listed in the build config          | `vite.config.ts:21-23`                                  | one build-config edit per page; branches collide                             |
| the group marks no boundary               | `routes/(public)/+layout.svelte`, root `+layout.ts:4-5` | landing against document pages has no layout and no shared sheet             |

## Fix direction

### The page

Proposed: a page is one `.svx` file under `apps/www/src/content/`, its frontmatter feeding the head, rendered by one route.

- `src/lib/content.ts` exposes `SLUGS` and `lookup` over `src/content/**/*.svx`.
- One `[...slug=page]` route: `+page.ts` reads frontmatter, `+page.svelte` renders it.
- One `+layout.svelte` and one `content.css` own the document grammar.
- `routes/(public)/blog/[slug]/*` is deleted; posts become `content/blog/*.svx` and the `/blog` index reads `SLUGS`.
- `(public)` is removed; the chrome moves into the root `routes/+layout.svelte`. Homepage parts stay with the homepage.
- Page images go to `static/`.

### Name of the group

Proposed: `(content)`. Every member is a page rendered from `src/content/`, the group's layout is the one grammar they share, and the word already owns the concept (`src/content/`, `#lib/content`). It names the only boundary: the landing is not content.

| Candidate     | Trade-off                                                                            |
| ------------- | ------------------------------------------------------------------------------------ |
| `(documents)` | more precise about form; a second word for what `src/content/` already calls content |
| `(prose)`     | honest about why the group exists; names the mechanism, not the pages                |
| `(articles)`  | fits blog and flight record; excludes get-started and future faq or legal pages      |
| `(public)`    | carries no information here; hides the boundary it should mark                       |

Open: the `/blog` index is about content without being a document. If it takes the reading column, `(content)` holds both routes; if it must break out, the boundary is the layout and that member is the exception to name.

### Build config

| Line in `vite.config.ts` | Change                                                             | Reason                                                      |
| ------------------------ | ------------------------------------------------------------------ | ----------------------------------------------------------- |
| 9                        | delete `plugins: [anchors()]`                                      | heading links are the source of the per-page `:is(…)` rules |
| 11                       | `extensions: ['.svelte']`                                          | content is never a route                                    |
| 12-14                    | delete `compilerOptions.runes`                                     | its own comment says it can go                              |
| 17-20                    | `adapter-static` replaces `adapter-auto` and the template comments | the site is fully prerendered                               |
| 21-23                    | delete `prerender.entries`                                         | the crawler reaches every linked page                       |

What remains: `mdsvex({ extensions: ['.svx'], heading_ids: true })`, `sveltekit({ adapter })`, `environments`.

Scale: one structural change in `apps/www/src/routes` and `src/lib/content.ts` (two `.md` renamed to `.svx`, one route directory, one layout, one sheet) and five edits in `vite.config.ts`. No change to `libs/ui`.

## Outside-scope findings

- `vite.config.ts:17-20`: with `adapter-auto`, when no platform matches, `adapt` logs a warning and emits nothing (`@sveltejs/adapter-auto 10.0.0`, `index.js:149-152`). The deploy target of a fully prerendered site is unresolved.
- `vite.config.ts:12-14, 17-19`: `runes` and the adapter comments read as `sv create` template text; origin not verified, only their own text is in evidence.
- `routes/(public)/feature/*`, `hero.svelte`, `data.json`: homepage parts at the group root beside the shared chrome (`header`, `footer`, `logo`, `switch`).
- Flat `.html` prerender output (default `trailingSlash`): not a defect. Boundary: the owner ruled `.html` extensions are fine as output.

## References

- [`apps/www/vite.config.ts`](../../apps/www/vite.config.ts): lines 9, 11-14, 17-23
- [`apps/www/src/lib/content.ts`](../../apps/www/src/lib/content.ts): line 11
- [`apps/www/src/routes/+layout.ts`](../../apps/www/src/routes/+layout.ts): lines 4-5
- [`apps/www/src/routes/(public)/+layout.svelte`](<../../apps/www/src/routes/(public)/+layout.svelte>)
- [`apps/www/src/routes/(public)/blog/[slug]/+layout.svelte`](<../../apps/www/src/routes/(public)/blog/[slug]/+layout.svelte>): lines 3-4
- [`libs/ui/src/lib/theme.css`](../../libs/ui/src/lib/theme.css): lines 592-602
- [`apps/www/package.json`](../../apps/www/package.json): pins `@sveltejs/kit ^3.7.0`, `@sveltejs/adapter-auto ^10.0.0`, `mdsvex ^1.0.0`, `@mdsvex/plugin-anchors ^0.1.0`
- `bc2fdaa`: route groups and namespaced sheets per the rexun pattern
- Outside the repository: `../rexun/apps/website` (`vite.config.ts`, `src/lib/content.ts`, `routes/(public)/+layout.ts`, `routes/(public)/[...slug=page]/`)
- Uncommitted: worktrees `quantm.261228-01-get-started-page` and `quantm.flight-record-page` at `74e7489`
