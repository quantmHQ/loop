# Brief 04: www-skeleton — raised

## Boundary

This is Phase 4 of [02-implementation-plan-plan.md](02-implementation-plan-plan.md). Tier `code`. Location `apps/www`. Package `@quantm.io/www`.

In scope:

- "The app is `sv create --template minimal --types ts --no-add-ons`. The add-ons are declined because they include Prettier and ESLint."
- "Nx reads the dependency from the `package.json` entry that `pnpm add --filter @quantm.io/www @quantm.io/ui` writes."
- "`apps/www/vite.config.ts` sets `resolve.conditions` for the `client` and `ssr` environments. The array replaces Vite's defaults, so they are restated and `@quantm/source` is appended."
- "Targets are declared in each `project.json` as `nx:run-commands` with `cwd: {projectRoot}`: `build`, `serve`, `check`, `lint`, `format`."
- "Plugin inference exclusions in nx.json are added only where `nx show project` shows a plugin misfiring."
- "Favicon and `app.html`." "SvelteKit's default adapter." "A change in `libs/ui` has to reach `apps/www` with no build in between."

### Rabbit holes

- The `devtools` add-on is declined.
- `@nx/vite/plugin`.
- The Firebase adapter, `firebase.json`, and any hosting decision. "Where the site is hosted" is open; this phase uses the default adapter only.
- mdsvex, blog routes, the consent banner and per-route head tags (Phases 5 and 6).
- Composing the full index page from Phase 3 sections (Phase 5). This phase renders one library component to prove the edge.
- Server endpoints: "With the form and its endpoints gone, nothing on the site needs a server at runtime."
- ESLint and Prettier.
- Tests and tooling the source does not name.

### No-gos

- Phase 5 owns pages, layouts, content and head tags. Phase 6 owns analytics.
- Phase 2 and Phase 3 own `libs/ui`. Do not change it to make the app pass.
- Do not change `tsconfig.base.json`.
- Do not edit `package.json` by hand, except what `pnpm add` writes.
- Do not lift any row of the source's "Not lifted" table.

## Goal

Make Phases 5 and 6 land pages and analytics without touching tooling again.

## Success

- `nx graph` shows `@quantm.io/www` depending on `@quantm.io/ui`.
- A change under `libs/ui` makes `nx affected -t build` include `@quantm.io/www`.
- The served page renders a component from `@quantm.io/ui`. An edit under `libs/ui` reaches that page with no build.
- `nx build @quantm.io/www` passes on the default adapter. The built page contains the library component.
- `nx show project @quantm.io/www` shows no plugin misfire.
- `nx run-many -t check,lint,format` passes on both projects. `apps/loop` builds, lints and type checks as before.
- The served HTML carries the shell: two icon links, the viewport meta, `%sveltekit.head%`, the body wrapper, no vendor script.

## Ladder

### Rung 1 — Lift the shell and pass the gate

Done-better means the app exists as a plain Nx project and the shell is the old shell, byte for byte in what it carries. The raw material is `apps/www/static/favicon.png`, `favicon.svg` and `apps/www/src/app.html` in `quantm/web` at `1196ea5`. The old `svelte.config.js` is not material: its aliases and `csrf.checkOrigin` stay out.

#### Shell fidelity

Mandate: the shell in the app is the lifted shell, with nothing added.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

Compare the served HTML of the running app with the old `app.html`. Observe the icon links, the viewport meta, the head slot and the body wrapper. Observe whether any script tag is present.

##### Green

The served HTML holds two icon links, the viewport meta, the head output and the body wrapper. It holds no vendor script. The two favicon files are present in the app's static directory.

##### Red

A shell element is missing or altered. A script, an alias or a config value from the old `svelte.config.js` is carried. The Firebase adapter or `firebase.json` is present.

##### Judge

Lift and regression auditor. One reading of the served HTML against the old file. No other file.

#### Phase gate

Mandate: both Svelte projects pass the gate and `apps/loop` is as before.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

Observe the result of `nx run-many -t check,lint,format` on `@quantm.io/www` and `@quantm.io/ui`. Observe the build, lint and type check of `apps/loop`.

##### Green

Every target passes on both projects. `apps/loop` passes as before.

##### Red

Any target fails. `apps/loop` changes behavior. The failure needs a change under `libs/ui` to pass: this is a circuit breaker, and Phase 2 owns it.

##### Judge

Lift and regression auditor. One run, both projects and `apps/loop`, nothing else.

### Rung 2 — Seat the project in Nx

Done-better means Nx sees the app exactly as declared: five targets, no inferred target it did not ask for, no exclusion written on faith. The raw material is `nx show project @quantm.io/www` before and after any exclusion, and rexun `apps/website/project.json` as the pattern. The plan lists the misfiring plugins as an unverified claim. This phase settles it for a SvelteKit app.

#### No plugin misfire

Mandate: the project's targets are the declared five.

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

Observe `nx show project @quantm.io/www`. Compare its targets with the five declared in `project.json`. Observe which entries in `nx.json` name `@quantm.io/www`.

##### Green

The five targets appear, each as `nx:run-commands` with `cwd: {projectRoot}`. No other target appears. Each exclusion that names the app answers a misfire that was observed before it was written. `@nx/vite/plugin` is not registered.

##### Red

An inferred target remains. An exclusion exists without an observed misfire. A misfire survives its exclusion. `@nx/vite/plugin` is registered.

##### Judge

Build tooling engineer. One `nx show project` reading, one reading of `nx.json`.

### Rung 3 — Make the edge carry source

Done-better means the library reaches the app through the graph, through the resolver and through the dev server, with no build in between. The raw material is the graph, the affected listing, the dev server's module graph and the served HTML, in both the client and the `ssr` environment. The material to fetch is Vite's default conditions for each environment; this document does not assert them. The material to fetch is the component Phase 2 exports; this phase renders one of them.

Load-bearing assumption: the `client` and `ssr` defaults differ. A client list copied into `ssr` can serve correctly in development and resolve the library wrongly in the build on the default adapter. The build must prove or break it.

Unreasonable target, treated as reasonable: an edit under `libs/ui` is visible in the served page in under one second, with no full reload and no build. The judge reports the latency it measures.

#### Graph edge

Mandate: Nx derives the dependency from the `package.json` entry that pnpm writes.

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

Observe `nx graph`. Observe the projects that `nx affected -t build` lists for a change under `libs/ui`.

##### Green

`@quantm.io/www` depends on `@quantm.io/ui`. `nx affected -t build` includes `@quantm.io/www`. The entry was written by pnpm.

##### Red

The edge is absent. The affected listing omits the app. The dependency was written by hand.

##### Judge

Build tooling engineer. One graph reading, one affected listing. This is a synthetic check: no build runs.

#### Source resolution in both environments

Mandate: the app resolves `@quantm.io/ui` from source in `client` and in `ssr`.

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

Observe `nx build @quantm.io/www` on the default adapter. Observe whether the built page contains the library component's markup. Observe where the served page loads the library from.

##### Green

The build passes. The built page contains the component. The served page loads the library from `libs/ui` source, not from a build output.

##### Red

The build fails on the default adapter. The built page lacks the component. The served page loads a built artifact. `tsconfig.base.json` or `libs/ui` needs a change: this is a circuit breaker, and the phase stops.

##### Judge

Module resolution specialist. One build reading, one reading of the dev server's module graph.

#### Live edge

Mandate: a library change reaches the served page with no build.

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

Observe the served page with a library component rendered. Change a file under `libs/ui`. Observe whether the page updates without a full reload. Measure the time from the edit to the visible change. Revert the edit.

##### Green

The page renders a component from `@quantm.io/ui`. The edit is visible with no build and no full reload. `libs/ui` is unchanged after the check.

##### Red

The page does not render the component. The edit needs a build or a reload. The edit stays in `libs/ui`.

##### Judge

Module resolution specialist. One live observation. This is the only live run of the phase.

## Order

### Move 1 — Gate on Phase 2

State first: `libs/ui` exists and its gate is green. `tsconfig.base.json` lists `@quantm/source` in `customConditions`. If either is false, stop. `apps/loop` must be green before any change.

### Move 2 — Scaffold the app

Create `apps/www` with the minimal template, TypeScript types and no add-ons. Record which `sv` invocation resolved; the plan lists the pinned form as unverified. Stop if the scaffold asks for an add-on the boundary excludes.

### Move 3 — Write the edge through pnpm

State first: the scaffold is complete. Let pnpm write the dependency on `@quantm.io/ui`. Stop if a hand edit of `package.json` appears necessary.

### Move 4 — Set the resolve conditions

State first: the edge is in `package.json`. Fetch Vite's default conditions for `client` and for `ssr`. Restate each environment's defaults and append the `quantm/source` condition the library exports under. Stop if the library's export condition is not that one.

### Move 5 — Declare targets and settle inference

State first: the conditions are set. Declare the five targets. Run the project listing. Add an exclusion only for a misfire it shows. Stop when a misfire survives its exclusion; this carries the Red of No plugin misfire.

### Move 6 — Lift the shell

State first: the project seats in Nx. Bring the favicon files and `app.html`. Leave `hooks.server.ts`, the aliases and `csrf.checkOrigin` behind. Keep the default adapter.

### Move 7 — Verify synthetically

Run the graph check, the affected listing and the project listing. Run the phase gate on both projects and `apps/loop`. A Red here stops the phase and cites its criterion.

### Move 8 — Verify live

Run the build on the default adapter. Serve the app. Run the live edge check once. Run the shell fidelity check on the same serving. A Red here stops the phase and cites its criterion.

## Crew

### Build tooling engineer

Question: does Nx see the app as declared, and does the graph carry the edge? Evidence: the project listing against the five targets, the graph, the affected listing. It owns Graph edge and No plugin misfire. It is the judge for each.

### Module resolution specialist

Question: does the library reach the app from source in every environment a build or a dev server uses? Evidence: the restated defaults per environment, the built page, the dev server's module graph. It conflicts with a client-only reading of the brief: one environment's conditions prove nothing about the other. It owns Source resolution in both environments and Live edge.

### Lift and regression auditor

Question: is the shell the old shell, and is anything else in the workspace changed? Evidence: the served HTML against the old `app.html`, the gate on both projects, `apps/loop` before and after. It owns Shell fidelity and Phase gate.
