# apps/www content frame

- Tier: code
- Domain: `apps/www`; no knowledge-graph page claims it
- Dependency: none
- Governing Plan: [11-www-content-pages-plan.md](11-www-content-pages-plan.md)

## Problem

`apps/www` has no frame for a content page. The blog route and the build config are the only owners of content. A new page must build its own layout, sheet, and route, and edit `vite.config.ts`. The site needs one registry, one route, one layout, and one sheet that every content page inherits, with the chrome at the root and the two regressed pages carried onto it.

## Appetite

One structural change in `apps/www`: one module, one route directory, one layout, one sheet, two renamed posts, one moved index, one chrome relocation, two carried pages, one config file.

## Rulings

- `Boundary:` scope is the Fix direction of `/Users/ysf/Work/quantm/quantm/docs/261228-01-website-content-strategy/10-website-content-strategy-diagnosis.md`. Its four outside-scope findings are excluded.
- `Choice:` the `/blog` index takes the reading column and `(content)` holds both routes, the catch-all route and the `/blog` index.
- `Choice:` the two uncommitted worktrees at `74e7489` (`quantm.261228-01-get-started-page`, `quantm.flight-record-page`) are the source for the two pages' copy and images. Their route scaffolding is not carried: layouts, per-page sheets, `+page.ts`, the `:is(…)` heading-anchor rules. The worktrees are read-only.
- `Choice:` deleting `anchors()` removes heading links. No anchor styling is added.
- `Choice:` where the homepage parts end up is the one relocation this phase makes. Restyling them is out of scope.
- `Boundary:` page copy is not rewritten. The copy is carried as it stands in each worktree.
- `Boundary:` `libs/ui` is unchanged.
- `Boundary:` `08-home-page` owns the homepage copy and its `Flight record` links. This phase does not edit homepage copy.
- `Dependency:` `adapter-static` replaces `adapter-auto` as the proposal states. It is the one new dependency.

## Solution

`Approach:` a page is one `.svx` file under `src/content/`. Its frontmatter feeds the head. One route renders every page. One layout and one sheet own the document grammar. Every route inherits the chrome from the root layout.

### Scope

| Item                                      | Change                                                                                                                              |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/content.ts`                      | Exposes `SLUGS` and `lookup` over `src/content/**/*.svx`                                                                            |
| `(content)/[...slug=page]/`               | `+page.ts` reads frontmatter; `+page.svelte` renders it                                                                             |
| `(content)/+layout.svelte`, `content.css` | The one document grammar                                                                                                            |
| `routes/(public)/blog/[slug]/*`           | Deleted                                                                                                                             |
| Blog posts                                | `src/content/*.md` become `src/content/blog/*.svx`                                                                                  |
| `/blog` index                             | Moved into `(content)`; reads `SLUGS`                                                                                               |
| `routes/(public)/+layout.svelte`          | Shared chrome moves into `routes/+layout.svelte`                                                                                    |
| `(public)` directory                      | Removed; homepage parts (`+page.svelte`, `+page.ts`, `feature/*`, `hero.svelte`, `data.json`, `landing.css`) stay with the homepage |
| Flight record                             | Carried from `quantm.flight-record-page` as `src/content/flight-record.svx`; four webp to `static/`                                 |
| Get started                               | Carried from `quantm.261228-01-get-started-page` as `src/content/get-started.svx`                                                   |
| `vite.config.ts:9`                        | `plugins: [anchors()]` deleted                                                                                                      |
| `vite.config.ts:11`                       | `extensions: ['.svelte']`                                                                                                           |
| `vite.config.ts:12-14`                    | `compilerOptions.runes` deleted                                                                                                     |
| `vite.config.ts:17-20`                    | `adapter-static` replaces `adapter-auto` and the template comments                                                                  |
| `vite.config.ts:21-23`                    | `prerender.entries` deleted                                                                                                         |

What remains in the mdsvex and sveltekit calls: `mdsvex({ extensions: ['.svx'], heading_ids: true })`, `sveltekit({ adapter })`, `environments`.

Done when: `/`, `/blog`, both posts, `/flight-record`, and `/get-started` prerender through the crawler with no `prerender.entries`; no `(public)` directory remains; every route renders the shared chrome; both carried pages' copy matches its worktree source; the full workspace builds and passes.

### Rabbit holes

- Styling heading anchors.
- Touching `libs/ui/src/lib/theme.css`.
- Resolving the adapter deploy target or the template-text origin.
- Carrying a per-page layout, sheet, or loader out of a worktree, or merging the worktree branches.
- Restyling homepage parts while relocating them.

### No-gos

- No homepage copy changes. `08-home-page` owns those and runs after this phase.
- No `libs/ui` changes.
- No new routes beyond the one catch-all route.
- No dependency beyond `adapter-static`.
- No e2e tests.
