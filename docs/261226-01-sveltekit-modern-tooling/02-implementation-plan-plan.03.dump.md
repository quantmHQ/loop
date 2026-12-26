# Grounding: 03-ui-sections

Brief: [02-implementation-plan-plan.03.brief.md](02-implementation-plan-plan.03.brief.md). Raise: [02-implementation-plan-plan.03.raised.md](02-implementation-plan-plan.03.raised.md). Plan: [02-implementation-plan-plan.md](02-implementation-plan-plan.md).

Source tree: `/Users/ysf/Work/quantm/web` at `1196ea5`. Workspace: this worktree, branch `ui-sections`. Rexun: `/Users/ysf/Work/rexun`.

## Documentation & Directives

- **Compile scope:** The wiki holds no page for Svelte, SvelteKit, the website, the UI library, or the sections. The plan ruled this in "Rulings: Domain" after its own `okfs` pass. (okfs searches, 2026-12-26.)
- **Compile scope:** The pages the searches return — control-plane, workflows/recipes, knowledge-graphs, install-experience — describe the loop engine. Each disowns this work.
- **Directives:** The lean/code contracts govern the tier: the test gate fires on new logic with a branch, a loop, a parser, money, or security, or on a whole new file; trivial changes need no test; limits take the `shortcut: <limit>, <when to upgrade>` form; the report names the build and the fuller build that existed. (okf `domains/workflows/recipes`; ADR-261214-01.)
- **Directives:** `lean` lands completed work as an open pull request. Merging stays a separate word. (okf `domains/workflows/recipes`; ADR-261217-02.)
- **Directives:** `.agents/skills/instruct`, `krisp`, and `qtm` are committed links into `apps/loop/dist`. Never write through a link; the write lands in the build output. (okf `domains/install-experience/dev-sync`; ADR-261212-01.)
- **Boundaries & Exclusions:** The sync surface moves authored workflows and skills only. This phase touches none of its edges. (okf `domains/install-experience/dev-sync`.)
- **Boundaries & Exclusions:** `.agents/skills/website`, `standards`, `typescript`, and `nameit` are in-place cargo with no bundle source. Node 2 landed the website skill this way. (Commit `72ecb4a`.)
- **Patterns to Avoid:** Hand edits to `package.json`. Dependencies enter through pnpm only. (Plan, Phase 1; brief.)
- **Patterns to Avoid:** SCSS under `libs/ui`: `$`, `@mixin`, `@include`, `@use`. Plain CSS with the Phase 2 tokens replaced SCSS. (Raise, Section fidelity Green.)
- **Patterns to Avoid:** `import.meta.glob`, `onMount` loading of illustrations, and `@ts-expect-error` in a lifted component. The typed static registry replaces the runtime lookup. (Brief; raise, Rung 2.)
- **Patterns to Avoid:** Imports of `gtag` or a waitlist form under `libs/ui`. Dependencies run from the app to the library only. (Plan; brief.)
- **Patterns to Avoid:** Theme-suffixed variables in components (`--text-1-dark`). The mapping layer in `theme.css` owns them. (`.agents/skills/website/references/styling.md`.)
- **Patterns to Avoid:** `rgba(var(--token), a)`. It does not resolve. Use `color-mix(in srgb, var(--token) N%, transparent)`. (styling.md.)
- **Patterns to Avoid:** `camelCase` identifiers, `PascalCase` filenames, and comments in new code. (`.agents/skills/standards/SKILL.md`; `.agents/skills/typescript/SKILL.md`.)
- **Historical Context:** ADR-261226-01 proposed the SvelteKit migration. Commit `e1dcda9`.
- **Historical Context:** Node 1 `tooling-substrate` brought `rsvelte` and `tsrs` to the workspace root. Merge `f12bafc`.
- **Historical Context:** Node 2 `ui-library` brought `@quantm.io/ui` at `libs/ui`: the `sv 1.12.1` library scaffold, the 561-line `theme.css`, the `Hello` export, the `nx.json` exclusion for `@nx/js/typescript`, and the website skill as in-place cargo. Merge `cde5dbc`, commit `72ecb4a`.
- **Historical Context:** [02-implementation-plan-plan.resolutions.md](02-implementation-plan-plan.resolutions.md) records eight rulings from the rubric commissions, node 2 re-dispatch among them. Commit `80f0a57`. This charter read only the brief, the plan, and the raise file; the bench reads the resolutions.

## File References

- `header.svelte`: `apps/www/src/components/header.svelte:1-124` (quantm/web) — imports SiDiscord, SiGithub, SiX on deep `@icons-pack/svelte-simple-icons/icons/*` paths, `Logo`, `SwitchTheme`, and `gtag` (lines 2-7). `social` (lines 9-13) fires the `social_click` event. Style: `@use mixins/mq` at line 66, four `mq.media('<=tablet')` includes.
- `footer.svelte`: `apps/www/src/components/footer.svelte:1-97` (quantm/web) — imports `Logo` and `JoinWaitlist` (line 4, render at line 22). Style block 38-97 with `&__intro`, `&__copyright`, `&__links`.
- `hero.svelte`: `apps/www/src/components/home/hero.svelte:1-148` (quantm/web) — imports `gtag` (line 2) and `Component`, `onMount` (line 3). Two `banner_click` functions (lines 15-22). `onMount` at line 29 holds `import.meta.glob('/src/svgs/*.svelte')` at line 30 with a cast. Markup: `{@html title}` line 39, `{@html content}` line 41, `href="#join-waitlist"` line 51. Style 65-148, `mq` and `flex` mixins.
- `feature.svelte`: `apps/www/src/components/home/feature/feature.svelte:1-64` (quantm/web) — imports `FeatureList` and `FeatureData` (lines 2-3). Props `dark`, `data`. Renders `<data.image />`. `.feature` background uses `var(--color-1)`. `mq` and `flex` mixins.
- `FeatureList.svelte`: `apps/www/src/components/home/feature/FeatureList.svelte:1-121` (quantm/web) — imports `FeatureListIcon` (line 2). Keyed each over `data.highlights` by `highlight.title`. Two-level `__` classes. Three `mq.media('<=tablet')` includes.
- `FeatureListIcon.svelte`: `apps/www/src/components/home/feature/FeatureListIcon.svelte:1-24` (quantm/web) — static SVG arrow. Path stroke `#32e6e2` is hardcoded. Props `width`, `height`.
- `types.ts`: `apps/www/src/components/home/feature/types.ts:22-42` (quantm/web) — `ImageComponent` import at line 22, `FeatureHighlightData` at 24, `FeatureDataWithDynamicImages` at 29, `FeatureData` at 36.
- `feature barrel`: `apps/www/src/components/home/feature/index.ts:1-28` (quantm/web) — exports `Feature`, `FeatureList`, `FeatureListIcon`, and both types (lines 22-25).
- `logo.svelte`: `packages/shared/components/svgs/logo.svelte:1-63` (quantm/web) — props `width`, `height`, `animate`. The `<animate>` opacity loop is bound to `animate`. Fill uses `currentColor`; one rect uses `#32e6e2`.
- `theme store`: `packages/shared/components/theme/store.ts:22-27` (quantm/web) — `persisted('qtm.theme', 'system')` from `svelte-persisted-store`. `Theme` type. `toggle` flips light and dark.
- `switch.svelte`: `packages/shared/components/theme/switch.svelte:1-85` (quantm/web) — imports `Moon` and `Sun` from `lucide-svelte/icons/*` (lines 2-3). `onMount` subscribes to the store and sets the `color-scheme` attribute on `document.documentElement`. Style is SCSS with `&.checked`.
- `illustrations`: `apps/www/src/svgs/` (quantm/web) — nine Svelte components, 5,642 lines: `HeroImage.svelte` (773) and `features/` (eight files, 4,869). Each file repeats the same `Props` script: `width`, `height`, both default `'100%'`.
- `page load`: `apps/www/src/routes/+page.ts:27-75` (quantm/web) — the `components` map at line 54 binds each key to its icon and image path strings. This map is the registry's direct precedent.
- `page markup`: `apps/www/src/routes/+page.svelte:32-36` (quantm/web) — `import.meta.glob('/src/svgs/features/*.svelte', { eager: true })` at line 32, `@ts-expect-error` at 34 and 36. The each block renders `Feature` with `dark={even(i)}`.
- `page data`: `apps/www/src/routes/data.json:1-84` (quantm/web) — hero copy (`title`, `content`; no image field) and four features, each with a `key`. Keys at lines 24, 43, 62, 81.
- `ImageComponent`: `apps/www/src/types/index.d.ts:22-24` (quantm/web) — `type ImageComponent = ComponentType<SvelteComponent<{ width?: string; height?: string }>>`. Legacy Svelte 4 form.
- `library entry`: `libs/ui/src/lib/index.ts:1-2` — star-exports the components barrel.
- `components barrel`: `libs/ui/src/lib/components/index.ts:1` — exports `Hello`.
- `theme tokens`: `libs/ui/src/lib/theme.css:1-159` — `@fontsource/lexend/latin.css` at line 1, the typography scale, the palette, the suffixed semantic primitives (`--text-1-dark` … `--surface-4-light`, lines 82-98), and the `color-mix` derivatives (lines 139-141).
- `theme mapping`: `libs/ui/src/lib/theme.css:160-561` — `:root` dark default (160-182), `@media (prefers-color-scheme: light)` (183-206), `[color-scheme]` attribute blocks (207 onward), and the element and class rules.
- `library manifest`: `libs/ui/package.json` — exports `.`, `./styles`, `./components` with `@quantm/source` first. Peer `svelte ^5.63.0`. Dependency `@fontsource/lexend ^5.3.1`. `#lib` import map.
- `library targets`: `libs/ui/project.json` — `build`, `serve`, `check`, `lint`, `format` as `nx:run-commands` with `cwd: {projectRoot}`. `check` is `svelte-kit sync && rsvelte typecheck`; `lint` is `rsvelte lint src`; `format` is `rsvelte format`.
- `runes forcing`: `libs/ui/vite.config.ts:9-11` — runes mode is forced for every file outside `node_modules`.
- `pattern exemplar`: `libs/ui/src/lib/components/hello.svelte:1-22` — the two-script pattern, `<style lang="postcss">`, flat CSS, token values.
- `rexun targets pattern`: `/Users/ysf/Work/rexun/apps/website/project.json` — `nx:run-commands` targets with `cwd: {projectRoot}`; `check` is `svelte-kit sync && rsvelte typecheck`; `lint` adds `rexun-freshness --check`.
- `rexun typecheck pattern`: `/Users/ysf/Work/rexun/rsvelte.config.json` — `typescript.check` reads `apps/website/tsconfig.json`. No root `rsvelte.config.json` exists in this workspace.
- `rexun conditions pattern`: `/Users/ysf/Work/rexun/apps/website/vite.config.ts:24-31` — the client and ssr condition arrays, restated, with the source condition appended. Phase 4 consumes this pattern.
- `rexun postcss pattern`: `/Users/ysf/Work/rexun/postcss.config.mjs` and `/Users/ysf/Work/rexun/apps/website/postcss.config.js` — plugin table `{ 'postcss-nested': {} }`, with `postcss-nested ^9.0.1` as a devDependency.

## Conventions & Capabilities

- `two-script pattern`: `.agents/skills/website/references/components.md` — `<script module lang="ts">` holds imports and the `Props` interface; `<script lang="ts">` holds logic and `$props()`. Imports never sit in the instance script.
- `file naming`: `.agents/skills/website/references/components.md` — kebab-case filenames, one word preferred. Component names in imports stay PascalCase.
- `BEM with &-`: `.agents/skills/website/references/styling.md` — `&-word` generates `.block-word`; one level deep; modifiers as `&.word`. The source's `__` classes do not follow this convention.
- `barrel exports`: `.agents/skills/website/references/components.md` — one re-export line per component in `src/lib/components/index.ts`; the root star-exports the barrel; exported types carry the component name prefix.
- `semantic tokens`: `.agents/skills/website/references/styling.md` — components use `--text-1/2`, `--surface-1..4`, `--background`, `--border`, `--brand`, the typography scale, the shadows, and the z-index scale. All other values resolve through tokens.
- `mq translation`: `packages/shared/styles/mixins/mq.scss` (quantm/web) — breakpoints: `phone 320px`, `tablet 768px`, `desktop 1024px`. `mq.media('<=tablet')` equals `@media (max-width: 768px)`.
- `flex mixin translation`: `packages/shared/styles/mixins/flex.scss` (quantm/web) — `flex.box()` is `display: flex`; `flex.direction(row)` is `flex-direction: row`; `flex.grow(1)` is `flex-grow: 1`. The mixin also emits `-webkit-box` and `-ms-flexbox` legacy prefixes.
- `plugin exclusion`: `nx.json` — `@nx/js/typescript` excludes `libs/ui/**/*`. Node 2 added it after `nx show project` showed the misfire.
- `source condition`: `tsconfig.base.json:19` — `customConditions: ["@quantm/source"]`.
- `dependency entry`: `pnpm-workspace.yaml` — packages `apps/*` and `libs/*`. New dependencies enter through `pnpm add --filter`.
- `workspace tooling`: root `package.json` — `@rsvelte/cli ^0.9.0`, `tsrs ^7.1.0`, `typescript ~6.0.3`, `pnpm 12.29.0`.

## Divergence & Observations

- `lucide-svelte` — `switch.svelte:2-3` imports `Moon` and `Sun`. The brief's import table does not list `lucide-svelte`; the plan rules it under Phase 5 blog pages. The raise's Move 2 stops on an import that is neither in Boundary nor declined. Ruling: none.
- `svelte-persisted-store` — `store.ts:22` imports `persisted`. The brief's import table does not list it; no plan row rules it. The raise's Move 2 stops on an import that is neither in Boundary nor declined. Ruling: none.
- `postcss-nested` — the brief quotes "plain CSS with `postcss-nested` instead of SCSS", and the styling skill requires `&-` BEM. The lockfile holds no `postcss-nested` and no `postcss.config` exists anywhere in the workspace. Node 2 wrote `theme.css` flat. Rexun wires the plugin with a config plus a devDependency. Ruling: none.
- Open-props tokens — the sections use `--size-2,3,4,6,7,8,12`, `--size-content-2,3`, and `--radius-2`. `theme.css` defines none of them. The old site resolved them through `open-props` imports in `routes/layout.scss`, which the plan lifts in Phase 5. The brief says "style with the Phase 2 tokens". Ruling: none.
- `--color-1` — `feature.svelte` sets `.feature` background to `var(--color-1)`. No file in quantm/web at `1196ea5` defines it. The rule resolves to nothing in the old site.
- Palette primitives — `hero.svelte` buttons use `var(--quantm-green)` and `var(--quantm-blue)`. Both are defined in `theme.css:78,94`. They sit outside the semantic set that styling.md lists for components.
- Class naming — the source uses `__` BEM, two levels deep in `FeatureList.svelte` (`feature__info__data`). The styling skill mandates `&-` BEM, one level. A port that follows the skill renames the classes; the fidelity criterion reads "one counterpart" per element, text, attribute, and rule. The two readings are stated, not reconciled.
- Source drift — the quantm/web working tree is dirty on exactly the lifted files: `header.svelte`, `footer.svelte`, `hero.svelte`, `FeatureList.svelte`, `FeatureListIcon.svelte`, `theme.scss`, and the routes. Read with `git show 1196ea5:<path>`. The tree is not the grounding.
- Footer copy — `1196ea5` carries "distributed system", "availibility", and "as we you help you". The dirty tree fixes all three. The grounding is the commit.
- Icons API — the source imports on deep paths (`@icons-pack/svelte-simple-icons/icons/SiDiscord`) and pins `5.0.0`. The 5.0.0 components use Svelte 4 `export let` syntax; the scaffold's runes exemption for `node_modules` covers them. Each icon renders a `<title>` by default. The workspace installs the latest version at install time; the raise's Move 3 records an API difference as a finding, not a wrapper.
- Svelte syntax — the seven source files, `logo.svelte`, and `switch.svelte` already use Svelte 5 runes (`$props`, `$state`, `onclick`, `class:`). The port crosses no Svelte major. `types.ts:22-24` keeps the legacy `ComponentType<SvelteComponent>` form; `hero.svelte:3` already imports the modern `Component` type.
- Registry binding — the keys `mergequeue`, `changesets`, `immutableinfra`, `progressiverollouts` bind to files `merge-queue--*`, `changeset--*` (singular), `immutable-infra--*`, `progressive-rollouts--*`. `+page.ts:54` holds the binding today; the registry takes it over.
- gtag handlers — `social` in `header.svelte` and `gtag__durable_delivery`, `gtag__join_waitlist` in `hero.svelte` exist only to fire `gtag`. The raise rules a clean seam: no prop placeholder, no callback stub. The `onclick` attributes that call them leave with the calls.
- Hero anchor — `hero.svelte:51` links to `#join-waitlist`. The waitlist form is "Not lifted". Phase 5 owns page assembly.
- License headers — every quantm/web source file carries a 20-line FSL-1.1-MIT header. Node 2's `theme.css` carries none. The node-2 port set the precedent.
