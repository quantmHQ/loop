# apps/www content pages

## Problem

Nothing in `apps/www` owns content except the blog route and the build config. Each new content page builds its own frame: a route directory, a layout, a prose stylesheet, and an edit to `vite.config.ts`. The first two pages paid it separately in two worktrees and collided on the same config line. The site needs one content frame so a page is one file.

## Rulings

- `Boundary:` scope is the Fix direction of `/Users/ysf/Work/quantm/quantm/docs/261228-01-website-content-strategy/10-website-content-strategy-diagnosis.md`. Its four outside-scope findings are excluded: adapter deploy target, template-text origin, homepage parts at the group root, flat `.html` output.
- `Supersedes:` `08-website-home-flight-record-plan.md` phases `flight-record-page` and `get-started-page`. They built the regressed shape in the two worktrees the diagnosis names. `home-page` stays and is gated on this plan.
- `Choice:` the `/blog` index takes the reading column and `(content)` holds both routes. One group, one grammar, no exception member.
- `Choice:` the two uncommitted worktrees at `74e7489` (`quantm.261228-01-get-started-page`, `quantm.flight-record-page`) are the source for the two pages' copy and images. Their route scaffolding is not carried: layouts, per-page sheets, `+page.ts`, the `:is(…)` heading-anchor rules. The worktrees are read-only.
- `Choice:` deleting `anchors()` removes heading links. No anchor styling is added.
- `Domain:` no knowledge-graph page claims `apps/www`; every page disowns it. The phase cites `apps/www` as its domain owner.
- `Dependency:` `adapter-static` replaces `adapter-auto` as the proposal states. It is the one new dependency.
- `Stale:` none. The diagnosis's claims hold in the main tree: `src/lib/content.ts:11` globs `../content/*.md`; `vite.config.ts` carries `anchors()`, `extensions: ['.svelte', '.md']`, `runes`, `adapter-auto`, and `prerender.entries`; `(public)` is the only group.

## Solution

One code phase in `apps/www`. It builds the content frame, moves the blog and the shared chrome onto it, and carries the two pages. `08-home-page` runs after it.

`Approach:` a page is one `.svx` under `src/content/`. Its frontmatter feeds the head. One route renders every page. One layout and one sheet own the document grammar. Every route inherits the chrome from the root layout.

### Phases

| Phase               | Tier | Domain     | Goal                                                                                                                                                                                                       | Depends on |
| ------------------- | ---- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `www-content-frame` | code | `apps/www` | One content registry, one catch-all route, one layout and `content.css` in `(content)`; blog, shared chrome, Flight record, and Get started moved onto it; `(public)` removed; five `vite.config.ts` edits | none       |

Size: one structural change — one module, one route directory, one layout, one sheet, two renamed posts, one moved index, one chrome relocation, two carried pages, one config file.

#### `www-content-frame`

Scope is the proposal's "The page", "Name of the group", and "Build config" sections, plus carrying the two pages:

- `src/lib/content.ts` exposes `SLUGS` and `lookup` over `src/content/**/*.svx`.
- One `[...slug=page]` route in `(content)`: `+page.ts` reads frontmatter, `+page.svelte` renders it.
- One `+layout.svelte` and one `content.css` own the document grammar.
- `routes/(public)/blog/[slug]/*` is deleted. Posts become `content/blog/*.svx`. The `/blog` index moves into `(content)` and reads `SLUGS`.
- `(public)` is removed; the chrome moves into the root `routes/+layout.svelte`. Homepage parts stay with the homepage.
- Flight record and Get started carried as `src/content/*.svx`; four webp images to `static/`.
- `vite.config.ts`: line 9 `anchors()` deleted; line 11 `extensions: ['.svelte']`; lines 12–14 `runes` deleted; lines 17–20 `adapter-static` replaces `adapter-auto` and the comments; lines 21–23 `prerender.entries` deleted. What remains: `mdsvex({ extensions: ['.svx'], heading_ids: true })`, `sveltekit({ adapter })`, `environments`.

Boundary: `libs/ui` is unchanged. Where the homepage parts end up is the one relocation the phase makes; restyling them is out of scope.

Done when: `/`, `/blog`, both posts, `/flight-record`, and `/get-started` prerender through the crawler with no `prerender.entries`; no `(public)` directory remains; every route renders the shared chrome; both carried pages' copy matches its worktree source; the full workspace builds and passes.

### Dependency graph

```text
www-content-frame --> [08] home-page
```

### Rabbit holes

- Styling heading anchors. The links are removed, not styled.
- Touching `libs/ui/src/lib/theme.css`. The accent-link rule stops mattering once no heading carries an anchor.
- Resolving the adapter deploy target or the `sv create` template-text origin. Both are outside-scope findings.
- Carrying a page's per-page layout, sheet, or loader out of a worktree, or merging the worktree branches.
- Restyling homepage parts while relocating them.

### No-gos

- No homepage copy changes. `08-home-page` owns those and runs after this plan.
- No `libs/ui` changes.
- No new routes beyond the one catch-all route.
- No dependency beyond `adapter-static`.
- No e2e tests.
