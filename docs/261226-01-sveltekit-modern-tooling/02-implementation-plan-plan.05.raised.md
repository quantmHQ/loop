# 02-implementation-plan-plan.05.brief — raised

## Boundary

Measured against [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 5.

- Tier: `code`. Domain: app. No wiki page owns this work. Location: `apps/www`.
- Depends on Phase 4, `www-skeleton`.
- In scope: head tags written from `load`, the index page, the blog with its two posts, the app styles, the serverless runtime.
- Owned by other phases: analytics and the consent banner (Phase 6); every section and token of `libs/ui` (Phases 2 and 3); the library edge, `vite.config.ts` and the adapter (Phase 4).
- Phase 5 leaves the root layout that Phase 4 provides in place and adds its head writer to it.

### Rabbit holes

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

### No-gos

- Phase 6 owns analytics and the consent banner. Do not add gtag or a banner here.
- Phases 2 and 3 own `libs/ui`. A missing section or token goes back to those phases; do not add it in the app.
- Do not change the library edge, `vite.config.ts` or the adapter.
- Do not edit `package.json` by hand, except what `sv add` and pnpm write.
- Do not lift any row of the source's "Not lifted" table.

Material the worker fetches; this document asserts none of it:

- The hero and feature copy in `routes/data.json` of the old app.
- The old rendering files and the three stylesheets the brief lists.
- The heading lines of `golang-channels.md` and `golang-sync.md`.
- The installed versions and APIs of mdsvex and SvelteKit, after `sv add mdsvex`.

## Goal

Make every visitor and crawler of the quantm.io home and blog read each page's title, description and full content from static bytes, with no server behind them.

## Success

- The served HTML of each route contains its title and description (Rung 1).
- Both posts render with heading ids (Rung 3, Rendered posts).
- `nx build @quantm.io/www` passes on the default adapter, with no endpoint under `src/routes/api` (Rung 2).
- No file under `apps/www/src` imports SCSS (Rung 3, Clean lift).
- Phase 4's gate is green again: `nx run-many -t check,lint,format` passes on both projects, and `apps/loop` builds, lints and type checks as before. The standing bench runs this gate; this phase adds no step for it.

## Ladder

### Rung 1 — Serve the head from prerendered bytes

Done better means the head is complete in the file the host serves, before any script runs. The old site wrote a title per page on the client and no description at all.

Raw material: the served HTML of the four routes (index, blog list, two posts), read as bytes. Load-bearing assumption: with `ssr = true` and `prerender = true`, SvelteKit writes the `<svelte:head>` output of the root layout into the prerendered file. rexun ADR-00214 states it; the bytes must prove it. Target treated as reasonable: four routes, one writer, zero per-page head markup.

#### Head per route

##### Owner

`agent`

##### Lifetime

`durable` — the head writer lives in the root layout that Phase 4 provides and that this phase leaves in place.

##### Check

For each of the four routes, compare the `<title>` text and the `description` meta content in the served HTML with the `title` and `description` that route's `load` returns. Also compare the served bytes with the prerendered HTML file for that route.

##### Green

All four routes show a title and a description equal to their `load` values. The served head equals the prerendered file's head, with no script required to produce it.

##### Red

Any route has no description, an empty title, or a head that differs from its `load` values. This is a circuit breaker.

##### Judge

Search crawler analyst. One judge, spawned after Rung 2's build lands, reading only the served and prerendered HTML of the four routes.

### Rung 2 — Ship no runtime server

Done better means the build output is a set of static files and nothing that executes on a request. The old blog list read a server endpoint; the raise removes the need for one instead of replacing it.

Raw material: the build output directory and the `src/routes` tree. Load-bearing assumption: the brief's claim "nothing on the site needs a server at runtime" holds for the lifted blog rendering. Target: zero request-time code paths in the output.

#### Static output

##### Owner

`agent`

##### Lifetime

`durable` — every later phase must keep the site serverless.

##### Check

Observe the build output of `@quantm.io/www` on the default adapter: whether a prerendered HTML file exists for each route, and whether any route under `src/routes/api` exists.

##### Green

The build passes. Each of the four routes has a prerendered HTML file in the output. `src/routes/api` does not exist.

##### Red

The build fails, a route has no prerendered file, or any endpoint exists under `src/routes/api`. This is a circuit breaker.

##### Judge

Static hosting auditor. One judge per build, reading only the build output and the routes tree.

### Rung 3 — Lift clean

Done better means the lifted code carries exactly what the plan rules lift and nothing it rules out. The SCSS becomes plain CSS and the mdsvex and SvelteKit API changes are settled in the lifted files themselves.

Raw material: the two markdown posts, `routes/data.json`, and the files under `apps/www/src`, compared with the old app at `1196ea5`. Load-bearing assumption: the `anchors` plugin of the installed mdsvex gives every heading an id with no `rehype-slug`. The rendered posts must prove it.

#### Rendered posts

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

List every heading line in each post's markdown source. For each, observe the rendered HTML of that post.

##### Green

Every heading line appears in the rendered post as a heading that carries an id. The blog list links to both posts.

##### Red

Any heading has no id, or any heading from the source is missing from the rendered post. This is a circuit breaker.

##### Judge

Migration auditor. One judge per post, reading the markdown source and the rendered HTML only.

#### Page content

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

For each string in the hero and feature copy of `routes/data.json`, observe the served HTML of the index page.

##### Green

Every string is present in the served index page. The page shows header, footer, hero and feature sections from the Phase 3 exports.

##### Red

A copy string or a section is absent. A section missing from `libs/ui` stops the phase; it is not added in the app.

##### Judge

Migration auditor. One judge, reading `routes/data.json` and the served index page only.

#### Clean lift

##### Owner

`agent`

##### Lifetime

`durable` — it guards the plan's "Not lifted" rule for every later phase.

##### Check

Search all files under `apps/www/src` for: an SCSS import; a reference to `rehype-slug`, `remark-toc` or `rehype-unwrap-images`; a per-page `<title>` in `<svelte:head>`; a reference to `svelte-meta-tags`, `super-sitemap`, `schema-dts` or `sveltekit-superforms`; a `gtag` call or a consent banner. Observe whether `routes/robots.txt`, `routes/sitemap.xml`, `routes/consult`, `+error.svelte` or `hooks.server.ts` exist.

##### Green

Every search is empty and none of the files exists. The only writer of `<title>` is the root layout.

##### Red

Any hit, or any of the files present. This is a circuit breaker.

##### Judge

Migration auditor. One judge, spawned after the last move, reading only `apps/www/src`.

## Order

### Move 1 — Confirm the substrate

Confirm Phase 4 landed: `@quantm.io/www` renders a library component and its gate is green. Confirm `@quantm.io/ui` exports header, footer, hero and feature sections with their illustrations. Stop if a section is missing; the gap goes back to Phases 2 or 3.

### Move 2 — Settle the API changes

Read the installed mdsvex and SvelteKit versions and their APIs. Decide, for each lifted file that meets a changed API, the smallest change that keeps the file's behavior. Stop and report if the installed mdsvex has no `anchors` plugin or it cannot give heading ids; this carries the Red of Rendered posts.

### Move 3 — Write the head contract

Start when Move 2 leaves the mdsvex path open. Give each route a `load` that returns `title` and `description`. Make the root layout the only writer of `<title>` and description. Turn prerender and `ssr` on for the public pages. Do not change the adapter.

### Move 4 — Assemble the index page

Start when the head contract is in place. Compose the page from the Phase 3 exports and the copy of `routes/data.json`. Carry no `+page.server.ts` and no `waitlist` action. Stop if the page needs a token or section the library does not export.

### Move 5 — Bring the blog

Lift the two posts and the rendering files the brief lists. Carry the stylesheets as plain CSS. Bring `lucide-svelte` and `open-props` in through pnpm only. Carry no `routes/api/posts`. Stop if a file needs an import on the "Not lifted" table; this carries the Red of Clean lift.

### Move 6 — Bring the app styles

Turn `routes/layout.scss` into plain CSS and keep its `open-props` import. No file under `apps/www/src` imports SCSS after this move.

### Move 7 — Verify against bytes

Build on the default adapter. Run the judge of Static output, then the judge of Head per route, then the judges of Rung 3. A Red stops the phase and names its criterion. The standing bench closes the gate.

## Crew

### Search crawler analyst

Question: does a crawler that executes no script receive each route's title and description? Evidence: the per-route comparison of served bytes, prerendered bytes and `load` values. No conflict. Owns Head per route.

### Static hosting auditor

Question: is the output a set of static files with no request-time code? Evidence: the presence of a prerendered file per route and the absence of `src/routes/api`. No conflict. Owns Static output.

### Migration auditor

Question: did the lift carry what the plan rules lift, and only that? Evidence: heading lines against rendered ids, `data.json` strings against the served index, and the forbidden-reference search over `apps/www/src`. No conflict. Owns Rendered posts, Page content and Clean lift.
