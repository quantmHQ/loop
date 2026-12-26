# Phase 5: www-pages — the site serves its pages with head tags on the wire and no server at runtime

## What changed

- `apps/www/src/routes/+layout.ts` — pins `prerender = true` and `ssr = true` so head bytes reach the served HTML.
- `apps/www/src/routes/+layout.svelte` — the one head writer: every route's `load` returns `title` and `description`; the root layout writes them into `<svelte:head>` and imports no CSS.
- `apps/www/src/routes/(public)/+layout.svelte` — the site family layout: loads `@quantm.io/ui/styles` and `app.css`.
- `apps/www/src/routes/(public)/+page.svelte`, `+page.ts`, `data.json`, `hero.svelte`, `feature/**`, `landing.css` — the index page: the hero and feature components lift app-side per the steer and consume the library's illustration registry; the load maps each feature `key` to its registry entry and returns the tag-stripped hero copy as the description.
- `apps/www/src/routes/(public)/blog/+layout.svelte`, `blog.css` — the blog family layout wires the list sheet: one `.blog` namespace block.
- `apps/www/src/routes/(public)/blog/+page.svelte`, `+page.ts`, `pill.svelte` — the blog list: posts from the eager content glob, no endpoint; the pill keeps scoped component styles.
- `apps/www/src/routes/(public)/blog/[slug]/+layout.svelte`, `style.css`, `prismjs.css`, `+page.svelte`, `+page.ts` — the post page: one `.post` namespace block (the root class renamed from `.blog`); the TOC reads the build-time anchor ids; the `/consult` link and the gtag calls are not carried.
- `apps/www/src/lib/content.ts` — the content query: one eager `import.meta.glob` at module scope; `meta()` lists, `one(slug)` looks up.
- `apps/www/src/lib/fns/index.ts` — `format`, the one date formatter both blog pages share.
- `apps/www/src/lib/types/blog.ts`, `types/index.ts` — `Categories` admits `golang`; `Post.content` is a `Component`; `Post.meta` omits `slug` because the filename is the slug.
- `apps/www/src/content/golang-channels.md`, `golang-sync.md` — the two posts, verbatim.
- `apps/www/src/app.css` — the app layout styles as plain CSS: text-wrap, the `html` rules, `.sr-only`.
- `postcss.config.mjs` — the workspace root runs `postcss-nested`; SCSS is gone.
- `apps/www/package.json`, `tsconfig.json`, `vite.config.ts`, `pnpm-lock.yaml` — mdsvex and `@mdsvex/plugin-anchors` through `sv add`, with extensions for `.md` on mdsvex and the kit plugin; `lucide-svelte` and `postcss-nested` through pnpm; the `#lib` subpath imports and their tsconfig paths; the prerender entries.
- Decision comments on eight source files, from the docblock pass.

Removed: the per-page `<title>` blocks, `head.svelte`, `apps/www/.vscode/extensions.json`, `apps/www/postcss.config.json`, the waitlist CTA.

## What it cost

- The lockfile: mdsvex, `@mdsvex/plugin-anchors`, `lucide-svelte`, `postcss-nested`. Open-props is withdrawn per R11 revised.
- Every build: the prerender pass over four routes plus the mdsvex compile of two posts — about 1.7 s, cached by Nx on the declared outputs.

## Decisions

- The steer moved the hero and feature components into the app; the library keeps the registry. `libs/ui` is untouched by this phase.
- The two blog pages share class names with divergent rules. Svelte scoping kept them apart in the old app; plain CSS does not. Each sheet is one namespace block — `.blog`, `.post` — under the rexun route-group pattern, so no rule bleeds across routes.
- `Post.meta` omits `slug`: mdsvex frontmatter never carries it, and the loader knows the slug already.
- The waitlist CTA is dropped: the prerenderer rejects a link to an id that does not exist, and the waitlist machinery is not lifted. The CTA returns with that machinery.
- `prerender.entries` is an explicit list because `/` links nowhere internal — the nav sections are deferred — so the default crawl cannot reach `/blog`.

## Out-of-set ledger

- `data as Copy` in `+page.ts` is an unchecked cast. A `key` in `data.json` outside the registry yields `undefined` at runtime with no type error; `FeatureKey` binds the type but the cast bypasses it. A guard would restore the plan's "a missing illustration is a type error" guarantee.
- The two-level BEM compounds in `featurelist` — `featurelist-info-icon` and siblings — break the one-level `&-` rule. The lifted markup needs the wrapper elements for layout.
- The pill's scoped `.pill-text` is hand-written. Svelte prunes `&-` concatenations in scoped style blocks before PostCSS runs, so the element selector is literal.
- `lucide-svelte` 1.0.1 carries an upstream deprecation notice. The plan and the record name the package, so it stands.
