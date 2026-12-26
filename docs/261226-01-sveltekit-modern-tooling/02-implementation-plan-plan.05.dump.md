# Grounding: 02-implementation-plan-plan.05.brief — www-pages

## Documentation & Directives

- **Compile scope:** `okfs` returns no page for Svelte, SvelteKit, the website, Nx project targets, Vite conditions, prerender, head tags, or mdsvex (seven keyword searches, 2026-12-26). Every page it returns disowns the work. No wiki page hosts this phase.
- **Directive (the human's steer, resolved by the foreman):** the hero and feature components lift into `apps/www` app-side and consume the library's illustration registry; header, footer, `Logo`, `SwitchTheme` and the theme store stay deferred (R13). This steer supersedes changelog 05:39's "no section assembly" for these two components; that entry's "no open-props import" clause was ruled under the superseded premise.
- **Directive (the human's ruling on styling, relayed by the foreman):** "rexun solves these problem .. ask builder to use rexun pattern .. it has good engineering practices .. and it will tell exactly how it will be done .. (route level route groups) .. see rexun." — the lift's stylesheet placement and selector naming follow rexun's route-group mechanism; it rules over the `website` skill's styling rule (styles only in `<style lang="postcss">` blocks, never separate CSS files).
- **Directive (R13, changelog 05:21):** the four sections, `Logo`, `SwitchTheme` and its store, their styles, and every token declaration are deferred out of every phase; they return with the theming system, later work, not this plan. This ruling replaced the plan's Phase 3 scope mid-execution.
- **Directive (changelog 05:39):** "Phase 5 per R13: no section assembly; the load contract and the blog stand; no open-props import."
- **Directive (changelog 05:22):** R9, R10 and the revised R11 are moot; the four ruled packages (`lucide-svelte`, `svelte-persisted-store`, `@icons-pack/svelte-simple-icons`, `postcss-nested`) had no remaining consumer at Phase 3 close, so no dependency entered then.
- **Directive (changelog 05:40):** Phase 6 stands minus `social_click` / `banner_click` — the events' carriers were the deferred sections.
- **Directive (rexun ADR-00214, via plan):** public pages prerender with `ssr = true` + `prerender = true`; head bytes reach the wire.
- **Boundary (plan, Rulings):** every phase cites its tree location in place of a wiki page; the phase's location is `apps/www`.
- **Boundary (plan, Rabbit holes):** no row of the "Not lifted" table; no `@nx/vite/plugin`; no `devtools` add-on; no hosting decision; no tests or new tooling.
- **Pattern to avoid:** per-page `<title>` blocks in `<svelte:head>` and `head.svelte` — the old per-page head mechanism; the plan replaces it with one `load` contract and one root-layout writer.
- **Pattern to avoid:** runtime illustration discovery through `import.meta.glob` in `onMount` with two `@ts-expect-error` suppressions — Phase 3 replaced it with the static typed registry.
- **Pattern to avoid:** SCSS and the `flex` / `mq` mixins — the plan lifts styles as plain CSS and rules the mixins out.
- **Historical context:** the Phase 3 port grounded through `git show` per R12; the format pass re-delivered the cargo 5,660 → 4,116 component lines; the registry is exhaustive by construction and a missing member is a type error (`TS2741` probe, changelog 05:31).

## File References

Current workspace (`@quantm.io/www` as landed by Phase 4, HEAD `967e475`):

- `@quantm.io/www` package: `apps/www/package.json:1-27` — `@sveltejs/kit ^3.7.0`, `svelte ^5.63.0`, `@sveltejs/adapter-auto ^10.0.0`, `@sveltejs/vite-plugin-svelte ^7.4.0`, `vite ^8.4.6`, `typescript ^7.1.2`; `@quantm.io/ui workspace:*`.
- Source-condition edge: `apps/www/vite.config.ts:19-31` — `environments.client/ssr` restate Vite's default conditions and append `@quantm/source`; the comment records why the restatement is load-bearing.
- Run mode: `apps/www/vite.config.ts:5-16` — `sveltekit({ compilerOptions: { runes: ... }, adapter: adapter() })`; the adapter is set inside the vite plugin, not in a Svelte config.
- Nx targets: `apps/www/project.json:1-33` — `build` (`vite build`), `serve`, `check` (`svelte-kit sync && rsvelte typecheck`), `lint` (`rsvelte lint src`), `format`, all `nx:run-commands` with `cwd: {projectRoot}`.
- Root layout: `apps/www/src/routes/+layout.svelte:1-6` — renders `{@render children()}` only; the raise says this phase adds the head writer to it.
- Index page: `apps/www/src/routes/+page.svelte:1-6` — renders `Hello` from `@quantm.io/ui`; its comment names the lifted homepage as its replacement.
- No `svelte.config.js` exists under `apps/www`.
- Library entry: `libs/ui/src/lib/index.ts:1-3` — star-exports `./components` and `./illustrations`.
- Component entry: `libs/ui/src/lib/components/index.ts:1` — exports `Hello` only. No header, footer, hero, or feature component exists under `libs/ui/src/lib/components/`.
- Illustration registry: `libs/ui/src/lib/illustrations.ts:1-44` — `Illustration`, `FeatureIllustration`, `Illustrations`, `illustrations`; keys `hero`, `mergequeue`, `changesets`, `immutableinfra`, `progressiverollouts`, every member required.
- Theme tokens: `libs/ui/src/lib/theme.css:1-9` — Lexend import and the `--font-sans` token; Phase 2's port.
- Plugin inference: `nx.json` — `@nx/js/typescript` excludes `libs/ui/**/*` and `apps/www/**/*`; `@nx/js/node`, `@nx/oxlint` (`lint`), `@nx/jest/plugin` (`test`) stay active.
- Compiler condition: `tsconfig.base.json` — `customConditions: ["@quantm/source"]`.

Old app (`quantm/web` at `1196ea5`, confirmed HEAD):

- Hero and feature copy: `apps/www/src/routes/data.json:1-84` — `hero.title`, `hero.content`, four `features[]` (`name`, `description`, `highlights[].title` / `.description`, `key`: `mergequeue`, `changesets`, `immutableinfra`, `progressiverollouts`); copy strings carry inline `<strong>` / `<br/>` markup.
- Hero section: `apps/www/src/components/home/hero.svelte:1-161` — props `title?: string`, `content?: string`, `image: string` (a module path string); renders `{@html title}` and `{@html content}`; two CTAs (`https://github.com/quantmHQ/durable-delivery` external, `#join-waitlist` anchor); `gtag` import from `@quantm.io/shared/vendors` (:2) with two `banner_click` handlers (:13-21); `import.meta.glob('/src/svgs/*.svelte', { eager: true })` in `onMount` resolves `image` (:23-27); SCSS with `flex` / `mq` mixins.
- Feature section: `apps/www/src/components/home/feature/feature.svelte:1-64` — props `dark?: boolean`, `data: FeatureData`; renders `FeatureList` and `<data.image />`; sets `background-color: var(--color-1)`; SCSS with both mixins.
- Feature list: `apps/www/src/components/home/feature/FeatureList.svelte:1-122` — renders `data.icon` at `width="64px"`, loops `data.highlights` with `FeatureListIcon` at 24px; SCSS `mq` mixin only.
- Highlight icon: `apps/www/src/components/home/feature/FeatureListIcon.svelte:1-24` — component-local inline SVG arrow, props `width` / `height`; not under `svgs/`, not in the registry.
- Feature types: `apps/www/src/components/home/feature/types.ts:1-42` — `FeatureHighlightData`, `FeatureDataWithDynamicImages` (icon and image as path strings), `FeatureData` (icon and image as `ImageComponent` from `$types`).
- Feature barrel: `apps/www/src/components/home/feature/index.ts:1-28` — FSL-1.1-MIT header; exports `Feature`, `FeatureList`, `FeatureListIcon` and both types.
- Index page composition: `apps/www/src/routes/+page.svelte:1-54` — imports `Feature`, `Hero`; local `title` constant and `description = strip(data.hero.content)` tag-strip (:15-16); per-page head block (:27-33); `onMount` glob over `/src/svgs/features/*.svelte` with two `@ts-expect-error` suppressions resolves icons and images; `dark={even(i)}` alternation; `<Hero {...data.hero} />`.
- Index load: `apps/www/src/routes/+page.ts:22-77` — `PageLoad` maps `data.features` through a `components` map keyed by `feature.key` — the registry's verbatim keys (changelog 05:23); returns `hero.image` as the path string `'/src/svgs/HeroImage.svelte'`.
- Post sources: `apps/www/src/content/golang-channels.md:1-161`, `apps/www/src/content/golang-sync.md:1-245`.
- Post frontmatter (channels): `golang-channels.md:1-6` — `title`, `excerpt`, `date: '2024-10-10'`, `author: Muhammad Asghar Ali`, `category: golang`, `published: true`.
- Post frontmatter (sync): `golang-sync.md:1-6` — same shape, `date: '2024-10-14'`; the excerpt string is long and carries backticks.
- Heading lines (channels): `## Data Synchronization and Sharing` (:38), `## Channels` (:44), `## Mutex` (:101), `## Conclusion` (:155) — all level 2.
- Heading lines (sync): `## sync.Mutex` (:14), `## sync.RWMutex` (:67), `## sync.WaitGroup` (:144), `## sync.Once` (:184), `## Conclusion` (:243) — all level 2.
- Blog list page: `apps/www/src/routes/blog/+page.svelte:1-119` — per-page `<title>` and description block (:15-21), `lucide-svelte` icon imports (:2-3), `Pill`, an `sr-only` `h1`, the post loop over `data.posts`.
- Blog list data: `apps/www/src/routes/blog/+page.server.ts:21-30` — `PageServerLoad` fetches `api/posts`; no `+page.ts` exists at `routes/blog/`.
- Post page: `apps/www/src/routes/blog/[slug]/+page.svelte:1-286` — per-page head block (:37-44), four `lucide-svelte` imports, `onMount` TOC builder over `h1..h6` (:24-33), `<data.content />` render, aside TOC with a `Talk to An Expert` link to `/consult` (:117-126), inline SCSS with `flex` / `mq` mixins, imports of `./style.scss` and `./prismjs.scss` (:14-15).
- Post load: `apps/www/src/routes/blog/[slug]/+page.ts:22-38` — `error(404, ...)` on failure; calls `one(params.slug)`.
- Post listing utilities: `apps/www/src/components/blog/utils.ts:1-78` — `meta()` (eager `import.meta.glob('../../content/*.md')`, date sort), `one(slug)` (dynamic import, throws when `metadata.published` is false), `slugs()`.
- Category pill: `apps/www/src/components/blog/pill.svelte:1-81` — `title: string`, `href?: string`; link or static label.
- Types: `apps/www/src/types/blog.d.ts:1-17` — `Categories = 'sveltekit' | 'svelte'`, `PostMeta`, `Post`; `apps/www/src/types/index.d.ts:15-33` — `PostHeading`, re-exports.
- Post styles: `apps/www/src/routes/blog/[slug]/style.scss:1-57` (`.content img`, `blockquote` with `color-mix`, no `@use`/`@import`); `apps/www/src/routes/blog/[slug]/prismjs.scss:1-239` (prism theme, no `@use`/`@import`).
- App layout styles: `apps/www/src/routes/layout.scss:1-45` — five `open-props` partial imports (fonts, sizes, borders, zindex, shadows; normalize and buttons commented out), two `@quantm.io/shared/styles` imports, `text-wrap` rules, `.sr-only`.
- Old mdsvex wiring: `apps/www/svelte.config.js:36-49` — `extensions: ['.svelte', '.svx', '.md']`, `remarkPlugins: [rehype__unwrap_image, [remark__toc, { tight: true }]]`, `rehypePlugins: [rehype__slug]`; the file also carries the Firebase adapter, SCSS aliases and a `cssHash` compiler option — all outside the lift.
- Old illustration source: `apps/www/src/svgs/` — nine components (`HeroImage.svelte`, four `--image`, four `--icon`); already ported kebab-case into `libs/ui/src/lib/illustrations/` in Phase 3.

## Conventions & Capabilities

- Conditions pattern: `rexun/apps/website/vite.config.ts:24-31` — client and ssr environments restate Vite's defaults and append the repo condition; `apps/www/vite.config.ts` already mirrors it with `@quantm/source`.
- Target pattern: `rexun/apps/website/project.json` — `nx:run-commands` targets with `cwd: {projectRoot}`; `apps/www/project.json` already mirrors it.
- Typecheck pattern: `rexun/rsvelte.config.json` — `plugins.typescript.check.tsconfig` names a tsconfig; `apps/www` has no `rsvelte.config.json`; its `check` target runs bare `rsvelte typecheck`.
- App organization (the R13-cited model, `rexun/apps/website/src`): `app.css` at the src root; `content/` for markdown; `lib/` split into `assets`, `fns`, `queries`, `stores`, `types`, `ui`; `modules/` for feature areas; `routes/` for pages.
- Component placement: `lib/ui/<kebab-dir>/<kebab>.svelte` — one directory per component, the component file named as its directory (`button/button.svelte`), sub-parts as kebab-case siblings in the same directory (`card/header.svelte`, `card/body.svelte`), an `index.ts` barrel per directory, and an alphabetical star-export barrel at `lib/ui/index.ts`.
- Page sections app-side: kebab-case `.svelte` files colocated next to the routes that use them (`routes/(public)/consent-banner.svelte`, `help.svelte`, `icons.svelte`); route-local stylesheets ride beside the page as kebab-case `.css` (`routes/(public)/landing.css`, `[...slug=page]/content.css`).
- Route groups: `routes/(public)` and `routes/(dashboards)` — parenthesized groups sharing a layout with no URL segment; each group's `+layout.svelte` owns its chrome and imports its sheets.
- Sheet wiring: the group layout imports its route-local sheet — `(public)/+layout.svelte:17` imports `./landing.css`; the nested `[...slug=page]/+layout.svelte:4` imports `./content.css`; `(dashboards)/+layout.svelte:13` imports `@rexun/design/styles`; the global base `app.css` rides the `(public)` layout (`:16`); the root layout imports no CSS.
- Bleed prevention, layer 1 — namespace on the group wrapper: `(public)/+layout.svelte:90` applies `<div class="landing" class:is-dark={dark}>`; every rule in landing.css lives under that single top-level `.landing` block — no `:root`, `html`, `body`, `*` or top-level `@media` exists outside it — so the rules bite only where the wrapper is rendered; the `[...slug=page]` pages render inside the same wrapper by design ("tos renders inside the same .landing namespace").
- Bleed prevention, layer 2 — one namespace per sheet: `content.css` is one top-level `.doc` block, owned by the `[...slug]` route — "one document grammar for every markdown page", its container riding the page-shell tokens (`--maxw` / `--pad`).
- Bleed prevention, layer 3 — component rules stay scoped: component-local rules sit in `<style>` blocks under Svelte's scoping (help.svelte, consent-banner.svelte, +error.svelte, 404, the auth pages, the group layout itself); landing.css:8-12 states the split — generic element rules stay in the page component, the shared sheet carries the namespaced content rules.
- Nesting engine: rexun's root `postcss.config.mjs` runs `postcss-nested`; the sheets are written as one nested block per namespace, nested `@media` included — the same plugin the plan prescribes for the lift.
- App stylesheet wiring: `src/app.css` imports from the route-group layout (`routes/(public)/+layout.svelte:16`).
- House CSS style (landing.css:8-12): one shared stylesheet namespaced under a class (`.landing`); one-word blocks, `&-` elements, `&.` modifiers; generic element rules stay scoped in `+page.svelte`.
- Types placement: `src/lib/types/` — kebab-case `.ts` files with a star-export `index.ts` barrel (`types/index.ts:1-6`).
- Content placement: `src/content/*.svx`, kebab-case, subdirectories allowed (`content/whitepapers/`); the content query module is `src/lib/content.ts:1-14` — one eager `import.meta.glob<Entry>('/src/content/**/*.svx')` at module scope, exporting `SLUGS` and `lookup(slug)`.
- mdsvex wiring: `apps/website/vite.config.ts:98-105` — `mdsvex({ extensions: ['.svx'], heading_ids: true, frontmatter: { parse: ... } })` inside the vite plugin list; no `svelte.config.js` exists in rexun's website either.
- Heading ids at build: the mdsvex block sets `heading_ids: true` explicitly; its comment (:102-104) reads "heading ids must exist in the prerendered bytes — a mount-time DOM fix never reaches the served HTML. mdsvex's built-in slugger keeps this dependency-free."
- Alias: `#lib` and `#lib/*` resolve through package.json `imports` — the mechanism `libs/ui` already uses.
- Store naming: reactive stores carry the `.svelte.ts` suffix (`lib/stores/auth.svelte.ts`); plain `.ts` otherwise.
- Head writer precedent: rexun's root layout is the one writer of `<title>` in a single `<svelte:head>` block (`routes/+layout.svelte:110-113`), fed by `#lib/meta.svelte.ts`.
- Component type shape: `libs/ui/src/lib/illustrations.ts:4` — `Illustration = Component<{ width?: string; height?: string }>`; the old `ImageComponent` (`apps/www/src/types/index.d.ts:19`) is `ComponentType<SvelteComponent<{ width?: string; height?: string }>>` — the same prop shape.
- Brand aliases: `libs/ui/src/lib/theme.css:78-79` — `--quantm-blue` and `--quantm-green` exist as global aliases; the hero's brand tokens resolve against the ported theme.
- Semantic mapping: `theme.css:82-97` carries the suffixed primitives; `theme.css:166-177` maps the unsuffixed `--text-1`, `--text-2`, `--surface-2`, `--border`, `--highlight`, `--focus` to the dark set, and `theme.css:187-198` remaps them for light.
- Spacing and radius: `--size-1..15`, `--size-content-1..3`, and `--radius-2` are open-props tokens (open-props.min.css carries `--size-2: .5rem`, `--radius-2: 5px`, `--size-content-2: 45ch`); the old `layout.scss` imports the open-props partials that define them.
- Type-scale overlap: `theme.css:41-47` defines its own `--font-letterspacing-0..4` and `--font-lineheight-00..` scales; open-props defines the same names with different values (`--font-letterspacing-1`: `0.01em` in theme.css vs `.025em` in open-props).
- `mq` mixin: `quantm/web/packages/shared/styles/mixins/mq.scss:1-9` — vendored include-media v2.0.0 (MIT); its `$breakpoints` map (:27-31) carries `phone: 320px`, `tablet: 768px`, `desktop: 1024px`.
- Inlined effect: `mq.media('<=tablet')` compiles to `@media (max-width: 768px)` — the `<=` operator takes the `max` prefix and subtracts no unit interval; only strict `<` subtracts 1px (mq.scss interval logic).
- Breakpoint surface: all ten `mq.media` call sites in the lifted files use the same `'<=tablet'` expression — hero.svelte (:79, :101, :134), feature.svelte (:39), FeatureList.svelte (:58, :69, :97), blog list `+page.svelte` (:69), blog post `+page.svelte` (:136, :207); no other breakpoint or media expression appears in the lift.
- Toolchain: root `package.json` carries `@rsvelte/cli ^0.9.0`; `rsvelte lint` reads the nearest `svelte.config.js` is an unverified plan claim, settled in Phase 2.
- mdsvex: latest published version is `1.2.0` (npm, 2026-12-26); its `anchors` plugin and heading-id behavior stay unverified until install — the plan settles this in Move 2.

## Divergence & Observations

- Brief Move 1 asks the library to export header, footer, hero and feature sections. The library exports `Hello` and the illustration registry only. Under the steer, the hero and feature components lift app-side and Move 1's export check narrows to header and footer; R13 still defers those two, so the stop condition on them stands as written.
- Brief Move 4 says "Compose the page from the Phase 3 exports". The steer moves the composition app-side, consuming the registry; the raise's Move 4 and its `Page content` rung predate the steer.
- Brief Move 6 keeps the `open-props` import of `routes/layout.scss`. Changelog 05:39 says "no open-props import". Import accounting for the steered components: no hero or feature file imports open-props directly; their styles consume open-props-defined tokens (`--size-*`, `--radius-2`, `--size-content-*`) that resolve from the app's layout stylesheet; changelog 05:39's clause was ruled under the superseded no-assembly premise.
- Hero's third-party import is `gtag` from `@quantm.io/shared/vendors` (hero.svelte:2); both handlers send `banner_click`. The plan assigns the `gtag` calls to Phase 6, in the app.
- Hero's second CTA anchors to `#join-waitlist`; the waitlist form is on the plan's not-lifted list and no section carries that id in the steered scope.
- Brief lists `lucide-svelte` as a lifted import through pnpm; the blog pages import four lucide icons; changelog 05:22 named `lucide-svelte` consumerless at Phase 3 close.
- Plan and brief prescribe plain CSS "with `postcss-nested`"; changelog 05:22 named `postcss-nested` consumerless. The two post stylesheets, the blog pages, and the steered hero and feature components use SCSS nesting today.
- Raise `Page content` green requires "header, footer, hero and feature sections from the Phase 3 exports"; no such exports exist; the steer moves the hero and feature sections app-side.
- Both posts carry `category: golang`; the old `Categories` type admits only `'sveltekit' | 'svelte'` (`types/blog.d.ts:1`).
- `--color-1` (feature.svelte's feature background) is defined in neither `theme.css`, open-props, nor the old shared styles — a grep over `packages/shared/styles` and `apps/www/src` returns no `--color-1:` definition; the declaration never resolved in the source tree.
- `FeatureListIcon` is a component-local inline SVG arrow; it rides with the feature files and outside the registry.
- The old index page derives its description by stripping tags from `data.hero.content` (`routes/+page.svelte:16`); the raise's head contract returns `title` and `description` from each route's `load`.
- The old `FeatureData.icon/image` type and the registry's `Illustration` share the `{width?, height?}` component prop shape; the old page passes icon and image as path strings resolved at runtime, and the registry replaces that resolution.
- The post page's aside links to `/consult` (`routes/blog/[slug]/+page.svelte:117-126`); `routes/consult` is on the plan's not-lifted list.
- The blog list's data came from a server fetch (`+page.server.ts:24-29`); the plan rules the endpoint out and the raise replaces the need.
- The post page builds its TOC in `onMount` from the DOM; heading ids at build are the `anchors` claim the plan assigns to mdsvex.
- Five of the old lifted `.ts` files carry FSL-1.1-MIT copyright headers (`blog/[slug]/+page.ts`, `blog/+page.server.ts`, `types/index.d.ts`, `feature/index.ts`, `feature/types.ts`); `utils.ts`, `blog.d.ts`, the `.svelte` files and the stylesheets carry none.
- `apps/www` has no `svelte.config.js`; `sv add mdsvex` meets a vite-plugin-style config where the adapter and compiler options already live in `vite.config.ts` — rexun wires mdsvex in `vite.config.ts` the same way (`vite.config.ts:98-105`).
- The old `svelte.config.js` extensions list includes `.svx`; the two posts are `.md`; rexun's content files are `.svx`.
- `data.json` copy strings carry inline HTML (`<strong>`, `<br/>`); the raise's `Page content` check compares strings against served HTML.
- rexun's mdsvex block names the option `heading_ids` and sets it explicitly; the plan's claim says "its `anchors` plugin is on by default". Both name the ids-at-build behavior; rexun's comment grounds it in prerendered bytes. The plan assigns the API settlement to Move 2.
- The two old blog pages share class names with divergent declarations — `.blog`, `article`, `header`, `.eyebrow`, `.meta` appear on both `routes/blog/+page.svelte` and `routes/blog/[slug]/+page.svelte` with different rules. Svelte's per-component scoping kept them apart at runtime; as plain global CSS they would collide. Rexun's mechanism gives each route sheet its own wrapper namespace applied by its layout.
- The `website` skill's `styling.md` rule (styles in `<style lang="postcss">` blocks, never separate CSS files) stands against the ruling's route-local house sheets; the human's ruling names rexun's route-group pattern as the way it will be done.
