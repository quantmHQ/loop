# Brief 02: ui-library — raised

## Boundary

Phase 2 of the [governing plan](02-implementation-plan-plan.md). Tier `code`. Location `libs/ui`. Dependency: Phase 1, `tooling-substrate`.

In, verbatim from the brief:

- "The library is `sv create --template library`." Path `libs/ui`, package `@quantm.io/ui`. "No components beyond what `sv create --template library` writes."
- "`@quantm.io/ui`'s `package.json` exports its `src/index.ts` under the `quantm/source` condition." "The library has no build step."
- "Targets are declared in each `project.json` as `nx:run-commands` with `cwd: {projectRoot}`: `build`, `serve`, `check`, `lint`, `format`."
- "Plugin inference exclusions in nx.json are added only where `nx show project` shows a plugin misfiring." Applied to `@quantm.io/ui`.
- "plain CSS with `postcss-nested` instead of SCSS". "The token structure of `theme.scss` is kept." Source: [theme.scss](/Users/ysf/Work/quantm/web/packages/shared/styles/theme.scss), 561 lines, whole. "The element and class rules are lifted with it as the library's base stylesheet, in plain CSS."
- "`theme.scss` starts with `@import '@fontsource/lexend/latin.css'` and sets `--font-sans: 'Lexend'`." "The font is lifted with the tokens." "It enters through pnpm."

### Rabbit holes

Carried from the brief, character for character.

- The `devtools` add-on is declined.
- A build step for `@quantm.io/ui`.
- The SCSS mixins `flex` and `mq`.
- Header, footer, hero, feature sections, `Logo`, `SwitchTheme` and illustrations (Phase 3).
- Pages, layouts, content and integrations: those "belong to the app".
- The theme switch and store in `packages/shared/components/theme` (Phase 3).
- ESLint and Prettier.
- Tests and tooling the source does not name.

### No-gos

Carried from the brief, character for character.

- Phase 3 owns the section components, `Logo`, `SwitchTheme` and the illustration registry. Do not add them here.
- Phase 4 owns `apps/www`, its `vite.config.ts` and the `pnpm add` edge from the app to the library.
- Do not touch `tsconfig.base.json`.
- Do not edit `package.json` by hand, except the `@quantm/source` export the source names.
- Do not lift any row of the source's "Not lifted" table.

## Goal

Make Phase 3 land components into a library whose look is already the old site's, and make Phase 4 consume it from source without undoing anything built here.

## Success

- The token port shows no difference against the source file, except the two mixins. (Token parity)
- A location outside `libs/ui` resolves the library entry and its font import with no build output. (Resolves from outside)
- The manifest carries the `sv` output and the source export, nothing else. (Scaffold provenance)
- The project's Nx output shows declared targets only, and every exclusion traces to an observed misfire. (Clean project graph)
- `apps/loop` gives the same results before and after. (Loop unchanged)
- The `rsvelte lint` claim holds or fails with an observation. (Lint config claim)
- The quality bench passes on `@quantm.io/ui` for `check`, `lint` and `format`.

## Ladder

### Rung 1 — Leave the workspace as found, plus one pure scaffold

Done-better means the new project is what `sv` wrote plus the two hand-written surfaces the source names, and the rest of the workspace shows no trace of the phase. The material is the manifest diff across the phase and the before-and-after result sets for `apps/loop`. The assumption to break: that a scaffold needs a corrective hand edit to work, and that a new project is invisible to its neighbors.

#### Scaffold provenance

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

The manifest of `@quantm.io/ui` before the phase and after it. The dependency entries, their versions, and every line that differs from what `sv` wrote. The lockfile entries the phase added.

##### Green

The only hand difference is the `quantm/source` export of `src/index.ts`. Every dependency entry comes from `sv` or pnpm. Versions are the latest at install time.

##### Red

Any other hand-written manifest line. A version pinned or altered by hand. A dependency that entered without pnpm.

##### Judge

Release engineer. Reads the manifest and lockfile diff only. Judges once, at the end of the phase.

#### Loop unchanged

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

The build, lint and type check results of `apps/loop` from the baseline taken before the scaffold, and the same results at the end of the phase. Any change outside `libs/ui`, the `nx.json` exclusions and the lockfile.

##### Green

Every result that passed at baseline passes at the end, and every result that failed at baseline fails the same way. The change set holds no other path.

##### Red

A result that differs from the baseline. A changed file outside the named paths.

##### Judge

Release engineer. Compares the two result sets. Judges once, at the end.

### Rung 2 — Port the theme without loss

Done-better means the stylesheet is the old file in another syntax, proven by a comparison and not by reading. The raw material is the 561 lines of `theme.scss`. The load-bearing assumption: that nesting is the only SCSS construct the file uses. The signal nobody has looked for: the ledger of what the file holds, which makes the port a diff and not a transcription.

#### Token parity

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

Two ledgers taken from the source file and from the ported file. The first maps each custom property to its value, per light and dark set: `--font-size-*`, `--font-weight-*`, `--font-letterspacing-*`, `--font-lineheight-*`, `--size-header-*`, `--quantm-blue-*`, `--quantm-green-500`, `--quantm-gray-*`, and the semantic names with their suffix: `--brand`, `--text-1`, `--text-2`, `--surface-1` to `--surface-4`, `--border`, `--link`, `--focus`, `--error`, `--background`, `--shadow-*`, `--z-*`, `--color-*`. The second lists the selectors of the element and class rules from about line 252: `html`, `body`, headings, links, buttons, form controls, `.surface-1` to `.surface-4`. A third list names every SCSS construct in the source that is not nesting.

##### Green

Both property ledgers are equal, name for name and value for value, with the names as written. The selector ledgers are equal. The construct list contains the mixins `flex` and `mq`, and nothing else that the port did not resolve with a recorded resolution.

##### Red

A property or selector in the source that is absent in the port, or present with another name or value. A construct on the list with no recorded resolution. Any new token, rule or file that the source does not hold.

##### Judge

Migration auditor. Reads the source file, the ported file and the three ledgers. Judges once, after the port.

### Rung 3 — Prove the library works before a consumer exists

Done-better means the export condition and the font import are shown to resolve from outside the library with no app and no build, the Nx project output carries declared targets only, and the lint claim leaves the phase as a fact. The material is one observation made from outside `libs/ui`, the project output before and after each exclusion, and one lint run. The assumptions to break: that a correct export block implies a resolvable package under pnpm's strict layout, and that an exclusion is owed without a shown misfire.

#### Resolves from outside

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

One resolution of `@quantm.io/ui` made from a location outside `libs/ui`, under the `quantm/source` condition. One resolution of the Lexend import from the ported stylesheet. The files each resolves to. The presence of any build output under `libs/ui`.

##### Green

The entry resolves to `src/index.ts` in the library. The font import resolves to the `@fontsource/lexend` stylesheet. No build output exists. No app-to-library dependency edge exists after the observation.

##### Red

The entry resolves to anything other than `src/index.ts`, or does not resolve. The font import does not resolve from outside the library. A build step or a build artifact. A dependency edge left behind.

##### Judge

Build engineer. Reads the two resolution results. Judges once, after the export is in place.

#### Clean project graph

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

The output of `nx show project @quantm.io/ui` before the first exclusion and after the last. The entries of `nx.json` the phase added. For each entry, the misfire that the earlier output shows. What the `build` target does for a library with no build step, and which tsconfig `check` reads, as recorded decisions.

##### Green

The final output lists the five declared targets and no plugin-inferred target. Each added exclusion corresponds to one shown misfire. The recorded meaning of `build` adds no build output. Zero exclusions is green when zero misfires show.

##### Red

A plugin-inferred target in the final output. An exclusion with no shown misfire. An exclusion for a project other than `@quantm.io/ui`.

##### Judge

Build engineer. Reads both outputs and the `nx.json` diff. Judges at the end of the phase.

#### Lint config claim

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

The source claims that `rsvelte lint` reads the nearest `svelte.config.js` per file, and that `libs/ui` has none above it. The result of lint on the project's files. The configuration that the run used. Where the nearest `svelte.config.js` sits relative to `libs/ui`.

##### Green

The phase report states which configuration the lint run used, and whether the claim holds.

##### Red

The claim is repeated without an observation. Lint passes with no configuration found and the report stays silent about it.

##### Judge

Build engineer. Reads the phase report and the lint result. Judges at the end of the phase.

## Order

### Move 1 — Take the baseline

Phase 1 is landed. Record the build, lint and type check results of `apps/loop`. Stop if a result does not repeat on a second run; the baseline is not a baseline.

### Move 2 — Ledger the source

Read `theme.scss` at `1196ea5`. Build the property, selector and construct ledgers of Token parity. Stop if the construct list holds something that nesting cannot carry; that is the Token parity Red, and it goes to the requester before any scaffold exists.

### Move 3 — Scaffold

Use the unpinned `sv` invocation. Decline the `devtools` add-on. Stop if the scaffold fails to resolve or writes an add-on that was declined; that is the Scaffold provenance Red.

### Move 4 — Add the two hand-written surfaces

Add the `quantm/source` export to the manifest. Add the Lexend font through pnpm. Stop at any other manifest need; that is the Scaffold provenance Red.

### Move 5 — Port the theme

Write the base stylesheet in plain CSS from the ledgers. Carry the light and dark switching selector as the source writes it; the switch component is Phase 3. Compare the ledgers. Stop on any difference; that is the Token parity Red.

### Move 6 — Declare the targets

Write the five targets in the shape of [apps/website/project.json](/Users/ysf/Work/rexun/apps/website/project.json). Take `check` from the named-tsconfig pattern in [rsvelte.config.json](/Users/ysf/Work/rexun/rsvelte.config.json). Record what `build` means here. Stop if a target needs a file the phase does not own.

### Move 7 — Observe the project graph

Read the project output before any exclusion. Add one exclusion per shown misfire. Re-read after each. Stop at an exclusion with no shown misfire; that is the Clean project graph Red.

### Move 8 — Resolve from outside

Make the two resolutions of Resolves from outside without creating the Phase 4 edge. Stop on either Red, and remove anything the observation left behind.

### Move 9 — Settle the claim

Run lint on the project. Record the configuration used and whether the claim holds.

### Move 10 — Compare against the baseline

Re-run the `apps/loop` results. Stop on any difference from the baseline; that is the Loop unchanged Red.

## Crew

### Release engineer

Answered: is the scaffold still the tool's output, and is the rest of the workspace unchanged. Evidence: the manifest and lockfile diff against the `sv` output, and the before-and-after result sets for `apps/loop`. Owns Scaffold provenance and Loop unchanged.

### Migration auditor

Answered: is the port the old file or a reading of it. Evidence: the three ledgers, which turn the port into a set comparison. Owns Token parity. No conflict.

### Build engineer

Answered: does the package resolve under the source condition before any consumer exists, and is every Nx exclusion owed to a misfire. Evidence: two resolutions from outside the library, and the project output before and after exclusions. Conflict with the Release engineer: one observation from outside `libs/ui` touches a path outside the library. The observation is temporary and leaves nothing behind, which keeps Loop unchanged green. Owns Resolves from outside, Clean project graph and Lint config claim.
