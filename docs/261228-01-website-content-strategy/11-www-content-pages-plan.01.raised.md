# apps/www content frame — raised

Governing plan: [11-www-content-pages-plan.md](11-www-content-pages-plan.md). Tier: code. Domain: `apps/www`.

## Boundary

- `Boundary:` scope is the Fix direction of `/Users/ysf/Work/quantm/quantm/docs/261228-01-website-content-strategy/10-website-content-strategy-diagnosis.md`. Its four outside-scope findings are excluded.
- `Boundary:` page copy is not rewritten. The copy is carried as it stands in each worktree.
- `Boundary:` `libs/ui` is unchanged.
- `Boundary:` `08-home-page` owns the homepage copy and its `Flight record` links. This phase does not edit homepage copy.
- `Choice:` the `/blog` index takes the reading column and `(content)` holds both routes, the catch-all route and the `/blog` index.
- `Choice:` the two uncommitted worktrees at `74e7489` (`quantm.261228-01-get-started-page`, `quantm.flight-record-page`) are the source for the two pages' copy and images. Their route scaffolding is not carried: layouts, per-page sheets, `+page.ts`, the `:is(…)` heading-anchor rules. The worktrees are read-only.
- `Choice:` deleting `anchors()` removes heading links. No anchor styling is added.
- `Choice:` where the homepage parts end up is the one relocation this phase makes. Restyling them is out of scope.
- `Dependency:` `adapter-static` replaces `adapter-auto` as the proposal states. It is the one new dependency.

No-gos: no homepage copy changes, no `libs/ui` changes, no route beyond the one catch-all route, no dependency beyond `adapter-static`, no e2e tests.

Scope table and the five `vite.config.ts` edits: the brief carries them. The worker reads them there.

## Goal

Make the next content page one file: a page lands in `src/content/` with no route, layout, sheet, or config edit.

## Success

All six routes prerender through the crawler with no `prerender.entries`. No `(public)` directory remains. Every route renders the shared chrome. Both carried pages' copy matches its worktree source. The full workspace builds and passes.

## Ladder

### Rung 1 — Prove the frame on its own output

Done means the built site shows the frame, not the source tree. The raw material is the prerendered output and the two worktree sources. The assumption to break: that the crawler finds every page once `prerender.entries` is gone.

#### Crawler reaches every route

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

The prerendered output for `/`, `/blog`, both posts, `/flight-record`, and `/get-started`, and the absence of `prerender.entries` in `vite.config.ts`.

##### Green

All six pages exist in the output. `prerender.entries` is absent.

##### Red

Any page is missing, or `prerender.entries` is present.

##### Judge

Release engineer. Reads the built output and `vite.config.ts` once, after the worker reports.

#### One chrome, one group

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

Each rendered page against the others, and the `routes/` tree.

##### Green

Every page carries the chrome from the root layout. No `(public)` directory exists. `(content)` holds the catch-all route and the `/blog` index.

##### Red

A page lacks the chrome, or `(public)` remains, or a second content layout or sheet exists.

##### Judge

Release engineer. Same reading as the crawler criterion.

#### Carried copy is verbatim

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

The text of `flight-record.svx` and `get-started.svx` against the same pages in their worktrees, and the four webp files.

##### Green

The copy is identical. The four images are in `static/`.

##### Red

Any wording differs, or an image is missing. A copy edit fails here, however small.

##### Judge

Content editor. Reads the two pairs of files side by side once, after the worker reports.

## Order

### Move 1 — Gate on the sources

The two worktrees exist at `74e7489` and hold both pages. Stop if either is absent or changed; report it. Do not proceed on reconstructed copy.

### Move 2 — Build the frame

Create the registry, the `(content)` group with its layout and sheet, the catch-all route, and the `vite.config.ts` edits. Stop if a change requires an edit outside the scope table.

### Move 3 — Move the blog and chrome, carry the two pages

Move the posts, the `/blog` index, and the chrome. Carry the two pages and the four images from the worktrees. Leave the worktrees read-only. Stop if a page seems to need its own layout, sheet, or loader; that is a rabbit hole.

### Move 4 — Verify against the criteria

The three judges read. A Red on carried copy is verbatim stops the work; cite it and report. Do not rewrite copy to pass.

## Crew

### Release engineer

Answered: does the built site prove the frame? Evidence: the output pages and the route tree are the only material that shows the crawler and the chrome. Owns the criteria crawler reaches every route and one chrome, one group.

### Content editor

Answered: was the copy carried intact? Evidence: a side-by-side read of each page against its worktree source. Owns the criterion carried copy is verbatim. No conflict with the release engineer.
