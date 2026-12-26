# Brief 05: www-pages

- Tier: `code`
- Domain: app. No wiki page owns this work. Location: `apps/www`.
- Dependency: Phase 4, `www-skeleton`.
- Governing Plan: [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 5.

Source text is quoted from [01-sveltekit-modern-tooling.md](01-sveltekit-modern-tooling.md). Grounding: `quantm/web` at `1196ea5` and rexun ADR-00214.

## Problem

In the old site each route writes its own `<title>` in `<svelte:head>` and no route writes a description. The page copy is served by `+page.server.ts`. The blog list reads a server endpoint, `api/posts`. None of this is in the workspace, and no page composes the lifted sections.

## Appetite

One phase. The root layout's head tags, the index page, and the blog with its two posts.

## Solution

### Write head tags from `load`

- Proposed: "each route's `load` returns `title` and `description`, and the root layout writes them to `<svelte:head>`."
- The per-page `<title>` blocks are not carried. `head.svelte` is not carried.
- Pages must prerender for the tags to reach the served bytes. rexun ADR-00214: "Public pages prerender with `ssr = true` + `prerender = true`; head bytes reach the wire."

### Assemble the index page

- "Pages, layouts, content and integrations belong to the app."
- Compose the page from the Phase 3 exports: header, footer, hero and feature sections with their illustrations.
- The hero and feature copy is in `routes/data.json` in the old app. Lift it as page content (Governing Plan, lifted imports). The old `+page.server.ts` and its `waitlist` action are not carried.

### Bring the blog without a server endpoint

- "The blog: two posts and their rendering." Posts: `golang-channels.md`, `golang-sync.md` in `apps/www/src/content`.
- "mdsvex is installed through `sv add mdsvex`. Its `anchors` plugin is on by default and gives headings ids at build."
- Old rendering files under `apps/www/src`: `routes/blog/+page.svelte`, `routes/blog/[slug]/+page.svelte`, `routes/blog/[slug]/+page.ts`, `components/blog/pill.svelte`, `components/blog/utils.ts`, `types/blog.d.ts`, and the two stylesheets next to the post page.
- Not carried: `routes/api/posts` and the server load that reads it, and the plugins `rehype-slug`, `remark-toc`, `rehype-unwrap-images` (Governing Plan, not lifted by the same rule).
- Lifted imports (Governing Plan): `lucide-svelte` and `open-props` enter through pnpm. The stylesheets become plain CSS with `postcss-nested`.
- Settle the API change the lifted code meets: "mdsvex 0.12 to 1.2", and "SvelteKit 2 to 3".

### Bring the app styles

- `routes/layout.scss` becomes plain CSS. Its `open-props` import is lifted.

### Keep the runtime serverless

- "SvelteKit's default adapter." "With the form and its endpoints gone, nothing on the site needs a server at runtime."

### Not lifted from the old routes

`routes/robots.txt`, `routes/sitemap.xml`, `routes/consult`, `routes/+error.svelte`, `hooks.server.ts`, and the `debug` flag in `lib/config` (Governing Plan).

### Done when

- Phase 4's gate is green again: `nx run-many -t check,lint,format` passes on both projects, and `apps/loop` builds, lints and type checks as before.
- The served HTML of each route contains its title and description.
- Both posts render with heading ids.
- `nx build @quantm.io/www` passes on the default adapter, with no endpoint under `src/routes/api`.
- No file under `apps/www/src` imports SCSS.

## Rabbit holes

- The per-page `<title>` blocks and `head.svelte`.
- `routes/api/posts`, `routes/api/recaptcha`, `hooks.server.ts`.
- The waitlist form, its HubSpot call, reCAPTCHA and the verify endpoint: "Only the waitlist form used it."
- "The legal pages: Dropped."
- `svelte-meta-tags`, `super-sitemap`, `schema-dts`, `sveltekit-superforms`.
- SCSS.
- Analytics. The consent banner and gtag are Phase 6.
- A second adapter or a hosting decision.
- ESLint and Prettier.
- Tests and tooling the source does not name.

## No-gos

- Phase 6 owns analytics and the consent banner. Do not add gtag or a banner here.
- Phases 2 and 3 own `libs/ui`. A missing section or token goes back to those phases; do not add it in the app.
- Do not change the library edge, `vite.config.ts` or the adapter.
- Do not edit `package.json` by hand, except what `sv add` and pnpm write.
- Do not lift any row of the source's "Not lifted" table.
