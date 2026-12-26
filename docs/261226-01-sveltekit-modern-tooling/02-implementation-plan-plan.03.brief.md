# Brief 03: ui-sections

- Tier: `code`
- Domain: library. No wiki page owns this work. Location: `libs/ui`.
- Dependency: Phase 2, `ui-library`.
- Governing Plan: [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 3.

Source text is quoted from [01-sveltekit-modern-tooling.md](01-sveltekit-modern-tooling.md). Grounding: `quantm/web` at `1196ea5`.

## Problem

The header, footer, hero and feature sections exist only in the old repository, styled in SCSS. Its illustrations are found at runtime with suppressed type errors. Each section imports pieces the source does not list. The app has nothing to assemble a page from.

## Appetite

One phase. Four section components, `Logo`, `SwitchTheme`, and one registry of nine illustration components, all exported from `@quantm.io/ui`.

## Solution

### Lift the sections

- "The design: theme tokens, header, footer, hero, feature sections." The tokens are in the library from Phase 2.
- Source files under `apps/www/src/components`: `header.svelte`, `footer.svelte`, `home/hero.svelte`, `home/feature/feature.svelte`, `FeatureList.svelte`, `FeatureListIcon.svelte`, `types.ts`.
- Style with the Phase 2 tokens. "plain CSS with `postcss-nested` instead of SCSS". "The SCSS mixins `flex` and `mq` are not carried."

### Bring the imports these sections need

Governing Plan, "Lifted items bring their imports".

| Import                                                              | Used by        | Goes to                                  |
| ------------------------------------------------------------------- | -------------- | ---------------------------------------- |
| `Logo` from `packages/shared/components/svgs/logo.svelte`           | header, footer | The library                              |
| `SwitchTheme` and its store from `packages/shared/components/theme` | header         | The library                              |
| `@icons-pack/svelte-simple-icons`: SiDiscord, SiGithub, SiX         | header         | The library's dependencies, through pnpm |

### Leave two imports out

- `gtag` in `header.svelte` (`social_click`) and `home/hero.svelte` (`banner_click`). "Dependencies run from the app to the library only." Phase 6 owns these events.
- `JoinWaitlist` in `footer.svelte`. The waitlist form is "Not lifted".

### Lift the illustrations as static imports

- "The illustrations: svgs/, one hero image and four feature pieces, about 5,600 lines of inline SVG." Source: [svgs/](/Users/ysf/Work/quantm/web/apps/www/src/svgs).
- What the directory holds: nine Svelte components, 5,642 lines. `HeroImage.svelte`; four feature images `changeset--image`, `immutable-infra--image`, `merge-queue--image`, `progressive-rollouts--image`; and their four `--icon` components.
- The old mechanism is not carried: "The old site finds its illustrations at runtime through `import.meta.glob` in `onMount`, with two `@ts-expect-error` suppressions."
- Proposed mechanism: "static imports in one typed registry, so a missing illustration is a type error." The registry maps a feature to its icon and image components. The old keys are `mergequeue`, `changesets`, `immutableinfra`, `progressiverollouts`.
- The old types `FeatureData` and `FeatureDataWithDynamicImages` live in `home/feature/types.ts`. The registry makes the dynamic form unnecessary.

### Keep the direction of dependencies

- "Dependencies run from the app to the library only."
- "Brand, theme and design tokens belong to the library. Pages, layouts, content and integrations belong to the app."

### Done when

- Phase 2's gate is green again: `nx run-many -t check,lint,format` passes on `@quantm.io/ui`.
- A missing entry in the registry fails the `check` target.
- No file under `libs/ui` imports `gtag` or anything from a waitlist form.
- `apps/loop` builds, lints and type checks as before.

## Rabbit holes

- `import.meta.glob`, `onMount` loading of illustrations, and `@ts-expect-error`.
- SCSS.
- Pages, layouts and routes. The index page that composes these sections is Phase 5.
- The hero and feature copy in `routes/data.json` (Phase 5).
- Blog posts and mdsvex (Phase 5).
- Google Analytics and the consent banner (Phase 6).
- The waitlist form, HubSpot and reCAPTCHA, which are "Not lifted".
- Tests and tooling the source does not name.

## No-gos

- Phase 5 owns page assembly. Do not create a route or a page here.
- Phase 6 owns analytics. Do not add `gtag`, a callback prop for it, or a banner here.
- Do not change the library's `project.json`, its `@quantm/source` export, or the token structure, except to export what this phase adds.
- Do not add a build step.
- Do not lift any row of the source's "Not lifted" table.
