# Brief 03: ui-sections — raised

## Boundary

Phase 3 of [02-implementation-plan-plan.md](02-implementation-plan-plan.md). Tier `code`. Location `libs/ui`. Depends on Phase 2, `ui-library`.

In scope:

- Four section components: header, footer, hero, feature.
- `Logo`, `SwitchTheme` and its store.
- One registry of nine illustration components: `HeroImage`, four `--image` and four `--icon`.
- All of the above exported from `@quantm.io/ui`.

Rabbit holes

- `import.meta.glob`, `onMount` loading of illustrations, and `@ts-expect-error`.
- SCSS.
- Pages, layouts and routes. The index page that composes these sections is Phase 5.
- The hero and feature copy in `routes/data.json` (Phase 5).
- Blog posts and mdsvex (Phase 5).
- Google Analytics and the consent banner (Phase 6).
- The waitlist form, HubSpot and reCAPTCHA, which are "Not lifted".
- Tests and tooling the source does not name.

No-gos

- Phase 5 owns page assembly. Do not create a route or a page here.
- Phase 6 owns analytics. Do not add `gtag`, a callback prop for it, or a banner here.
- Do not change the library's `project.json`, its `@quantm/source` export, or the token structure, except to export what this phase adds.
- Do not add a build step.
- Do not lift any row of the source's "Not lifted" table.

## Goal

Let Phase 5 assemble the home page from typed library exports, with every illustration resolved at type check and no runtime lookup left to fail in the browser.

## Success

- The lifted sections match the source in markup, copy and style rules, with no SCSS construct left.
- A missing or misnamed entry in the illustration registry fails the `check` target.
- No file under `libs/ui` imports `gtag` or a waitlist form.
- The library's `check`, `lint` and `format` targets pass, and `apps/loop` builds, lints and type checks as before (Phase 2's gate, Move 6).

## Ladder

### Rung 1 — Lift without residue

The sections are ports, not rewrites. A port is faithful when each source element, text node, attribute and style rule has one counterpart in the new component, written in plain CSS with the Phase 2 tokens. Anything the source does that the brief declines (`gtag`, `JoinWaitlist`) leaves a clean seam: no prop placeholder, no callback stub.

Raw material: the seven source files under `apps/www/src/components` in `quantm/web` at `1196ea5`. The load-bearing assumption is that the mixins `flex` and `mq` can be replaced by plain CSS with no loss of rule. Break it and the break is reported, not patched with a new abstraction.

#### Criterion — Section fidelity

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

A side-by-side of each lifted component against its source file: element tree, text content, hrefs, ARIA attributes, and the set of style rules. Observed on the four components, `Logo` and `SwitchTheme`.

##### Green

Every source element, text node, attribute and style rule has one counterpart. The only differences are the declined `gtag` calls, the declined `JoinWaitlist`, and style syntax. No file under `libs/ui` contains `$` variable syntax, `@mixin`, `@include` or `@use`.

##### Red

A source element, text, attribute or style rule is dropped or altered without a declined reason. A `gtag` placeholder or callback prop exists. Any SCSS construct remains. `import.meta.glob`, `onMount` loading or `@ts-expect-error` appears in a lifted component.

##### Judge

Porting engineer. One reading of all lifted components against the source files, once, after Move 4. The judge reads for a counterpart, not for taste.

#### Criterion — Dependency direction

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

The import graph of every file under `libs/ui`: what each file imports, and which package each import resolves to.

##### Green

No file imports `gtag`, a waitlist form, HubSpot or reCAPTCHA. The library imports only its own files, `@icons-pack/svelte-simple-icons` and Svelte. `project.json`, the `quantm/source` export condition and the token files from Phase 2 are unchanged.

##### Red

Any import of `gtag` or a waitlist form under `libs/ui`. A new build step. A changed `project.json`, export condition or token structure beyond the added exports.

##### Judge

Dependency auditor. One pass over the import graph, after Move 5. The worldview is "dependencies run from the app to the library only".

### Rung 2 — Prove the registry

The registry replaces a runtime lookup with static imports. That claim is true only when the type checker is what finds a missing illustration. The registry maps each of the four old keys (`mergequeue`, `changesets`, `immutableinfra`, `progressiverollouts`) to its icon component and its image component, and `FeatureDataWithDynamicImages` disappears with the dynamic form it served.

Raw material: the nine components in the source `svgs/` directory (5,642 lines) and `home/feature/types.ts`. The unreasonable target treated as reasonable: zero `any`, zero cast, zero optional member in the registry and in the feature section's props. The new signal is a type error where the old site had a suppressed one.

#### Criterion — Missing illustration is a type error

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

A probe on the finished registry: remove one illustration component from the registry, then request it from the feature section's typed path. Observe the `check` target. Restore the registry and observe again.

##### Green

With the entry removed, `check` fails and names the missing key. With the entry restored, `check` passes. The registry carries exactly nine components and four keys.

##### Red

`check` passes with an entry removed. A key resolves to `undefined`, `any` or an optional member. The registry holds a component outside the nine, or holds fewer than nine. `FeatureDataWithDynamicImages` survives in any form.

##### Judge

Type-system designer. One probe pass after Move 5, one confirm pass after restore. The judge decides from the type checker's output alone, not from reading the registry's intent.

### Rung 3 — Hold the library seam

Phase 5 will import these sections by name. A seam holds when every addition is reachable from the library entry and nothing outside `libs/ui` changes to make that true.

#### Criterion — Export surface

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

The library's public entry: which names it exports, and that each resolves to a file under `libs/ui`.

##### Green

The entry exports the four sections, `Logo`, `SwitchTheme`, the theme store, and the registry's types and accessors. Each name resolves. `apps/loop` builds, lints and type checks as before.

##### Red

A section, `Logo`, `SwitchTheme` or the store is present under `libs/ui` but not exported. A change outside `libs/ui` was needed to make an export resolve. `apps/loop` fails a target it passed before this phase.

##### Judge

Dependency auditor. One pass over the entry file, after Move 5, read together with Dependency direction.

## Order

### Move 1 — Confirm the substrate

Phase 2 has landed. `@quantm.io/ui` resolves from source, its tokens exist, and its `check`, `lint` and `format` targets pass. Stop if any of these is false: this phase cannot start on a missing library, and no part of Phase 2 is rebuilt here.

### Move 2 — Fetch the material

Read the seven source component files, the `svgs/` directory and `home/feature/types.ts` from `quantm/web` at `1196ea5`. Read the rexun patterns the governing plan names for Phases 2 and 4. Record every import each file makes, including the ones the brief does not list. Stop if a source file imports something that is neither in Boundary nor declined: escalate it; do not decide it here.

### Move 3 — Bring the imports

`Logo`, `SwitchTheme` with its store, and SiDiscord, SiGithub, SiX from `@icons-pack/svelte-simple-icons` are available to the library. The icons enter through pnpm, never by a hand-edited `package.json`. Decision point: an API that differs between the source's Svelte version and the workspace's is a finding to record, not a wrapper to write. Stop on any version conflict pnpm reports.

### Move 4 — Lift the sections

Header, footer, hero and feature exist under `libs/ui` in plain CSS with the Phase 2 tokens. `gtag` calls and `JoinWaitlist` are left out with no placeholder. Stop if a mixin replacement needs a construct the brief does not carry: record it and escalate.

### Move 5 — Register and export

The registry holds nine components under four keys by static import. The dynamic type form is gone. The library entry exports every addition. Stop if an export needs a change to `project.json`, the export condition or a token file: Boundary forbids it.

### Move 6 — Verify

The judges run once each: Section fidelity after Move 4, Missing illustration is a type error and Export surface after Move 5, Dependency direction over the finished tree. A Red cites its criterion and returns the phase to the move that produced it. All Green, and Phase 2's gate green on `@quantm.io/ui`, closes the phase.

## Crew

### Porting engineer

Question: is each lifted component a counterpart of its source, element for element? Evidence: the discipline of diffing a port against its source, which catches silent copy edits, dropped ARIA attributes and mixins replaced by nothing. Conflict with Type-system designer: none; fidelity concerns markup and style, the registry concerns types. Owns Section fidelity.

### Type-system designer

Question: does the type checker, not the browser, find a missing illustration? Evidence: the probe of removing an entry and reading the checker's verdict, which proves the mechanism instead of trusting it. Conflict with the brief's wording: the brief says "a missing entry fails `check`" as a done condition without a proof; this field supplies the proof. Owns Missing illustration is a type error.

### Dependency auditor

Question: does the dependency arrow still point only from app to library? Evidence: the import graph of `libs/ui` and the library's entry, which together show both forbidden imports and unexported additions. Conflict with none. Owns Dependency direction and Export surface.
