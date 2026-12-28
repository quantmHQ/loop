# Brief 01: tooling-substrate — raised

Source: [02-implementation-plan-plan.01.brief.md](02-implementation-plan-plan.01.brief.md). Governing plan: [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 1.

## Boundary

Measured against the governing plan, Phase 1 of 6. Tier `code`. One change set at the workspace root.

Inside:

- Bring in `rsvelte` and its peers. "`rsvelte` covers lint, format and type check for Svelte files."
- Keep the workspace discipline: "Lint and format are oxlint and oxfmt, the tools this workspace already runs." "Config stays JSON: Nx tracks an `extends` chain as task input only for JSON configs (ADR-00209)."
- The three commands the later targets run: `rsvelte lint`, `rsvelte format`, `svelte-kit sync && rsvelte typecheck`.

### Rabbit holes

- The `devtools` add-on: "The `devtools` add-on offers an `oxc` plugin. What it installs is unknown; it is declined."
- TypeScript 7 at the root. "`apps/loop` keeps `tsc` 6."
- Any Svelte project, `project.json`, `vite.config.ts` or `svelte.config.js`.
- ESLint and Prettier.
- Tests, test runners, and tooling the source does not name.

### No-gos

- Phase 2 owns `libs/ui`, its `project.json` and the `rsvelte lint` claim about the nearest `svelte.config.js`.
- Phases 2 and 4 own the `nx.json` inference exclusions.
- Do not edit `package.json` by hand.
- Do not register `@nx/vite/plugin`.

Material the worker fetches; this brief asserts none of it:

- The root manifest, the lockfile and the root config files as they stand before the change.
- The TypeScript version `apps/loop` resolves before the change.
- The published package metadata of `rsvelte`: its peer dependencies and the config files each command reads.
- Practices from `/Users/ysf/Work/rexun`: `rsvelte.config.json` and `apps/website/project.json`.
- Design from `/Users/ysf/Work/quantm/web` at `1196ea5`.

## Goal

Make each later phase's `check`, `lint` and `format` target pass on its first run, with `apps/loop` building, linting and type checking exactly as before.

## Success

- `rsvelte` resolves from the workspace root (Rung 1, Root resolution).
- `apps/loop` "builds, lints and type checks as before" (Order, Move 4).
- "The root TypeScript entry is unchanged." (Rung 1, TypeScript entry).
- Dependencies entered through pnpm only (Rung 1, Manifest and lockfile).
- A Svelte file outside the tree is linted and formatted by the new tooling under the workspace's format settings, and every added config file is JSON (Rung 2).

## Ladder

### Rung 1 — Bring in the tooling without moving the baseline

Done better means the install leaves every existing consumer where it was. The raw material is the dependency tree before and after: the root manifest, the lockfile, and the TypeScript version each project resolves. The load-bearing assumption is the source's claim: "`tsrs` is a peer of `@rsvelte/cli`, so no TypeScript entry changes at the root and `apps/loop` keeps `tsc` 6." The dependency tree must prove it. The target is a change set that adds and never rewrites: no existing version of an existing dependency moves.

#### Root resolution

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

`rsvelte` is invoked from the workspace root and answers with its own output, on a workspace with no Svelte project in it.

##### Green

The command resolves from the workspace root and is not a command-not-found error.

##### Red

The command does not resolve at the root, or resolves only from inside a project directory.

##### Judge

Workspace integrator. Reads the root change set and the root invocation result. One pass.

#### TypeScript entry

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

The root TypeScript entry and the TypeScript version `apps/loop` resolves, compared before and after the install.

##### Green

Both are byte-identical to the baseline recorded in Order, Move 1. `apps/loop` keeps `tsc` 6.

##### Red

The root TypeScript entry changes, or `apps/loop` resolves a different TypeScript major. This verdict is a circuit breaker. Nobody argues it down.

##### Judge

Dependency auditor. Reads the two dependency trees. One pass, after the install.

#### Manifest and lockfile

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

The root manifest and lockfile diff against the baseline, plus a clean install from that pair.

##### Green

Only the Svelte tooling entries are added. A clean install from the changed manifest and lockfile succeeds without changing either file. No `devtools` add-on, ESLint, Prettier or TypeScript 7 entry appears.

##### Red

Any other dependency changes version, the install rewrites the lockfile, a hand edit is visible in the manifest, or a declined tool appears. This verdict is a circuit breaker.

##### Judge

Dependency auditor. Reads the manifest and lockfile diff. One pass, after the install.

### Rung 2 — Prove the tooling on a Svelte file before any project exists

Done better means the tooling is shown to work, not assumed from a successful install. The raw material is one scratch `.svelte` file that carries a deliberate lint violation and a deliberate formatting violation. The file lives outside the repository tree and is deleted after the observation. The new signal is the answer to a question the source leaves open: does the new formatter follow the workspace's existing oxfmt settings, or does it bring its own?

#### Svelte lint and format

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

The lint and the format command, each run from the workspace root on the scratch file.

##### Green

Lint reports the planted violation. Format rewrites the file to the settings the workspace's `.oxfmtrc.json` declares, and a second format pass changes nothing.

##### Red

Either command fails on the file, lint reports nothing, or the formatted output contradicts `.oxfmtrc.json`. This verdict is a circuit breaker.

##### Judge

Workspace integrator. Reads the scratch file before and after, and `.oxfmtrc.json`. One pass.

#### JSON config only

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

The set of config files at the workspace root, compared before and after the change.

##### Green

Every added config file is JSON. `nx.json` is unchanged. No `project.json`, `vite.config.ts` or `svelte.config.js` is added.

##### Red

A JavaScript or TypeScript config file is added, or `nx.json` changes. This verdict is a circuit breaker.

##### Judge

Workspace integrator. Reads the root file list diff. One pass, before the change set is reported.

## Order

### Move 1 — Record the baseline

No change is made yet. Record the root TypeScript entry, the TypeScript version `apps/loop` resolves, the list of root config files, and the root manifest and lockfile as they stand. Stop if `apps/loop` does not build, lint and type check before the change; a red baseline is escalated, not fixed here.

### Move 2 — Read the package metadata

Fetch the published metadata of `rsvelte`. Confirm its peer dependencies and the config files `lint`, `format` and `typecheck` read. Stop and escalate if the metadata contradicts the peer claim in Rung 1; this carries the Red of TypeScript entry.

### Move 3 — Bring in the tooling

The baseline is recorded and the metadata agrees. Add the tooling through pnpm at the latest versions. Stop if the install asks to change the root TypeScript entry; this carries the Red of TypeScript entry. Do not accept the `devtools` add-on.

### Move 4 — Gate on the baseline

The install is complete. Build, lint and type check `apps/loop` as before. Stop if any of the three changes outcome; this is the standing bench, and its Red is a circuit breaker.

### Move 5 — Prove on a scratch file

The gate in Move 4 is green. Observe Svelte lint and format on one scratch `.svelte` file outside the tree. Delete the file after the observation. Stop on the Red of that criterion. Do not create a Svelte project to make the observation pass.

### Move 6 — Close the change set

Every criterion is green. Observe JSON config only and Manifest and lockfile on the final diff. Record two facts for Phase 2 and stop: the resolved versions of the added packages, and whether `svelte-kit sync` resolves from the root. Neither fact is a requirement of this phase. The `svelte-kit sync && rsvelte typecheck` command is proven in Phase 2, where a SvelteKit project exists.

## Crew

### Dependency auditor

Question answered: does the install move anything the workspace already depends on? Evidence: the before-and-after dependency trees, the manifest and lockfile diff, the clean install from the changed pair. Conflict with the Workspace integrator: none. It owns TypeScript entry and Manifest and lockfile, and is the judge for each.

### Workspace integrator

Question answered: does the tooling work on a Svelte file under the workspace's existing format settings, and is the Nx config discipline kept? Evidence: the root invocation, the scratch file before and after, the root config file list. Conflict with the Dependency auditor: none. It owns Root resolution, Svelte lint and format and JSON config only, and is the judge for each.
