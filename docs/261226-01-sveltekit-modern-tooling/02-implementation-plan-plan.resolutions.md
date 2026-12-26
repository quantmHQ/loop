# Resolutions: implementation plan for SvelteKit modern tooling

Governing plan: [02-implementation-plan-plan.md](02-implementation-plan-plan.md). Date: 2026-12-26.

Each entry is feedback a `rubric` commission returned while raising a brief, and the planner's ruling on it. A ruling that changes the brief or the plan names the section it lives in. The commission then aligned its raised file.

## R1: where a brief's boundary lives

- Returned by: every commission, first raise. Each restated the brief's boundary and reported that the `verify` step wants it verbatim, while the brief format has no Boundary heading.
- Ruling: a brief's boundary is every bullet under its `## Rabbit holes` and `## No-gos` headings. The raised file carries each bullet under `## Boundary`, character for character, in the brief's order.
- Result: all six raised files amended. Confirmed by a line match against each brief.

## R2: element and class rules in `theme.scss`

- Returned by: the Phase 2 commission, first raise. `packages/shared/styles/theme.scss` at `1196ea5` holds semantic names, token groups and element and class rules (`html`, `body`, headings, links, buttons, form controls, `.surface-1` to `.surface-4`) that the brief did not list. Its census would have stopped on them.
- Ruling: the whole file is lifted in Phase 2, as the library's base stylesheet in plain CSS. They are part of the file whose "token structure is kept".
- Recorded in: plan, Rulings, "Lifted items bring their imports"; brief 02, "Port the theme tokens".

## R3: too many rungs in raised 02

- Returned by: the planner's script in `verify`. Raised 02 carried five rungs against the format's one to three.
- Ruling: step the ladder down to three. Every criterion and Judge line is kept.
- Result: raised 02 amended to three rungs, six criteria.

## R4: Phase 6 made to depend on Phase 5

- Returned by: the Phase 6 commission. Raised 05 said Phase 6 "adds analytics to the same pages and must not lose the head".
- Ruling: the plan stands. Phase 5 and Phase 6 are independent. Phase 6 mounts on the root layout that Phase 4 provides. Phase 5 leaves that root layout in place and does not check Phase 6's work.
- Result: raised 05 amended. One Lifetime line corrected, one Boundary sentence added.

## R5: wording added in raised 06

- Returned by: the Phase 6 commission. It added a fourth visitor state, accepted then refused with the refusal surviving reload, and a standard that no banner shows when `PUBLIC_GA_ID` is unset.
- Ruling: both hold. They follow from "An unset ID turns every analytics path into a no-op" and "gtag.js injected only after the visitor accepts".

## R6: the library's `build` and `check` targets

- Returned by: the Phase 2 commission, second raise. The brief left open what `build` means for a library with no build step, and which tsconfig `check` reads.
- Ruling: `build` is declared because the source lists it and produces no output. `check` reads the tsconfig that `sv create` writes in each project, after `svelte-kit sync`.

## R7: one bullet not carried in raised 04

- Returned by: the planner's script in `verify`, second pass. The last No-go of brief 04 was absent.
- Result: raised 04 amended. The second script pass reports every bullet of every brief present.

## R8: node 2 held dark

- Returned by: the foreman flying this plan (`lean / foreman`). A foreign builder session outside its tree had touched node 2, Phase 2 `ui-library`; the foreman could not query, resume or cancel it and held node 2 until ruled.
- Settled facts: the foreign builder loaded the `lean/builder` charter and its `bootstrap` step and stopped. It edited no files, ran no commands and changed no git or install state in `/Users/ysf/Work/quantm/quantm.ui-library`, then exited. The foreman's own halted builder touched nothing. The worktree is clean.
- Ruling: node 2 has no live writer and no partial write. It is unowned. Phase 2 is re-dispatched on its brief as written; the plan, the brief and the raised file are unchanged. The foreman resolves the base for that dispatch by its own process, on the checkout as it stands.

## R9: `lucide-svelte` in Phase 3

- Returned by: the builder on node 3, `ui-sections`, halted at `settle`. `switch.svelte` at `1196ea5` imports `Moon` and `Sun` from `lucide-svelte`. The plan lists `lucide-svelte` under Phase 5 (blog pages) and rules nothing for Phase 3. `SwitchTheme` does not compile without it.
- Ruling: `SwitchTheme` is lifted into the library in Phase 3, and a lifted item brings its imports (plan, Rulings). `lucide-svelte` enters `@quantm.io/ui` as a dependency in Phase 3, through pnpm. Phase 5 adds it to the app when its blog pages need it. The plan's Phase 5 row covers the blog's use; it does not exclude the library's.

## R10: `svelte-persisted-store` in Phase 3

- Returned by: the same builder. `store.ts` at `1196ea5` imports `persisted` from `svelte-persisted-store`. No plan row names it. The theme store does not compile without it.
- Ruling: the same rule. The theme store is lifted with `SwitchTheme` in Phase 3; `svelte-persisted-store` enters `@quantm.io/ui` as a dependency in Phase 3, through pnpm.

## R11: open-props tokens in the section styles

- Returned by: the same builder. The four sections' styles reference 11 tokens that the Phase 2 theme does not define: `--size-2` to `--size-12`, `--size-content-2`, `--size-content-3`, `--radius-2`. The old site resolved them through open-props imports in `layout.scss`, which the plan assigns to Phase 5.
- First ruling, withdrawn: add `open-props` to the library and import the groups that define those tokens. Withdrawn by the human: "we follow rexun's pattern .. not open-props".
- Rexun's pattern, grounded: rexun has no open-props. Its design package declares its own scale in `libs/design/src/styles/_tokens.css` under `:root`, `--size-1` to `--size-16` (`--size-2: 0.25rem`, `--size-12: 1.75rem`), `styles.css` imports the partials, and the only PostCSS plugin is `postcss-nested`. It declares no `--radius-*` and no `--size-content-*`.
- Ruling: no open-props dependency enters either project. The library owns the scale, as rexun's design package does.
  - Keep the 11 references as written.
  - The library declares those 11 names itself, as custom properties in its own token stylesheet, with the values open-props gives them. Read the values from the open-props package installed in `quantm/web` at `1196ea5`, the version its lockfile pins.
  - The existing token names and values of the Phase 2 theme are not changed. Adding names the old site resolved from a package is the library completing its own scale, in rexun's pattern; it is not a change to the theme's token structure.
  - Plain CSS with `postcss-nested`. No SCSS, no literals in place of the references.
- Superseded for execution: every plan and brief row that lifts open-props (the blog pages and `routes/layout.scss` in Phase 5). Those styles take their values from the library's tokens too. The plan and briefs are finalized and stay as written; this entry rules.

## R12: facts returned from node 3, no ruling

- `quantm/web` has a dirty working tree on exactly the lifted files. Every read of that repository uses `git show 1196ea5:<path>`. A plain file read is not the source.
- `@sveltejs/package@4.0.1` wants Node `^24.22.0 || >=26.9.0`; the machine runs 24.16.0. Install and `worktree:ready` stayed green. Recorded for the foreman; it changes no brief.
- Recon artifact from the node: `02-implementation-plan-plan.03.dump.md` in the worktree `quantm.ui-library`.

## Standing directive from the human

For every ruling above and after: "rulings goes to planner .. and travel back to builder. never block . the references i.e. rexun and ../web have everything. ours is a postcss world not scss". A blocked referent is ruled here from those references and the ruling travels back to the builder; it is not held.

## R13: node 3 steered down to illustrations and registry

- Returned by: the foreman for the builder on node 3, `ui-sections`, after a mid-implementation steer from the human: "not all ui components will be translated here .. lib/components are the one which are building blocks .. see rexun's structure .. lib/ui in rexun are basic building blocks .. for now .. leave the component translation .. a theming system will be done later".
- Ruling: the steer supersedes the appetite of brief 03. Node 3 is judged against raised 03 as narrowed here.
  - In scope: the nine illustration components under `libs/ui/src/lib/illustrations/`, and the typed registry `libs/ui/src/lib/illustrations.ts`, exported through the library's root entry. A missing registry entry fails `check` by construction.
  - Deferred, out of every phase of this plan: the header, footer, hero and feature sections, `Logo`, `SwitchTheme` and its store, their styles, and every token declaration. They return with the theming system, which is later work and not in this plan.
  - No dependency enters `@quantm.io/ui` in node 3. `theme.css` stays as Phase 2 landed it.
- Disposition of earlier entries:
  - R9 (`lucide-svelte`) and R10 (`svelte-persisted-store`): moot. Both existed for `SwitchTheme` and its store, which are deferred.
  - R11 (the 11 open-props tokens): moot. Deferred with the theming system. The open-props withdrawal stands: no open-props dependency enters either project, in any phase.
  - R12 stands.
- Consequences for later nodes, ruled now so none blocks:
  - Phase 4, `www-skeleton`: unchanged. The gate "renders a component from `@quantm.io/ui`" is met with an illustration component.
  - Phase 5, `www-pages`: no section assembly. The index route is not composed from header, footer, hero or feature sections in this plan. Its `load` still returns `title` and `description`, the root layout still writes them, and the blog is lifted as briefed. The open-props rows stay superseded (R11); with no `layout.scss` sections to port, the app adds no open-props import.
  - Phase 6, `analytics-consent`: the consent banner, the GA integration and `PUBLIC_GA_ID` stand as briefed. `social_click` and `banner_click` are not restored in this plan: their call sites were the header and the hero, which are deferred. The Phase 6 done-when lines that name the two events are superseded by this entry.
- Placement, per the steer and rexun: basic building blocks live under `libs/ui/src/lib/`, as rexun keeps them under `lib/ui`. That is where the illustrations and the registry sit.
- The plan and the briefs are finalized and stay as written. This entry is the record the bench and the later nodes judge against.

## R14: TS2882 on `@quantm.io/ui/styles`

- Returned by: the bench on node 5, `www-pages`. `import '@quantm.io/ui/styles'` fails typecheck. The `./styles` entry of `libs/ui`'s exports map points `types` at `dist/types/style.d.ts`, which does not exist: the library has no build step. Vite resolves the entry; `tsc` does not.
- Cause: a `types` condition aimed at build output in a source-mode workspace. It contradicts "The library has no build step".
- Rexun's pattern, grounded: `@rexun/design`'s `./styles` entry puts `types` at source (`./src/style.d.ts`). No entry points at a missing file.
- Ruling: amend the exports map of `libs/ui`, not the app.
  - The `types` condition of `./styles` resolves to a source file, as rexun's does. Check the root entry `.` for the same defect and amend it the same way if it has one.
  - No app-side ambient declaration. It would duplicate the library's types and hide the wrong map.
- Fence: `libs/ui` belongs to Phases 2 and 3. This amendment is a correction to the Phase 2 export map, which the source sanctions as hand-written ("`@quantm.io/ui`'s `package.json` exports its `src/index.ts` under the `quantm/source` condition"). It is sanctioned against the fence. The foreman applies it on the library's lineage: a re-run of the Phase 2 node, or a change to the library that the Phase 2 owner's bench judges. Node 5 does not edit `libs/ui`; it proceeds once the amendment lands.

## R15: the unresolved custom properties at node 5

- Returned by: the bench on node 5. The lifted app styles reference 11 custom properties no stylesheet defines: `--size-1` to `--size-12`, `--size-content-2`, `--size-content-3`, `--radius-2`. `--color-1` is also referenced and known inert.
- Why R13 does not answer it: R13 deferred the token declarations with the sections, which left node 3. The blog and page styles in node 5 are app content, not library components, and they are lifted as briefed. An undefined custom property makes its declaration invalid at computed-value time, so leaving them is a rendering defect, not a deferral.
- Ruling: the values land now, in the library, in rexun's pattern. The library owns the scale (`libs/design/src/styles/_tokens.css` under `:root` in rexun).
  - The library's token stylesheet declares every name the node 5 styles reference: the 11 above and `--color-1`.
  - The values are the ones open-props gives those names, read from the open-props package installed in `quantm/web` at `1196ea5`: `open-props@1.7.13`, the version its lockfile pins. They are open-props' values; rexun's scale is the pattern for where they live, not their source. The package is read, never added: no open-props dependency enters either project.
  - The existing names and values of the Phase 2 theme are not changed. Plain CSS with `postcss-nested`. No literals in the app styles in place of the references; the references stay as written.
- Fence: the same sanction as R14. This is a addition to the Phase 2 token stylesheet, applied on the library's lineage and judged by the Phase 2 owner's bench. Node 5 does not edit `libs/ui`.
- For the theming system: these names and values are a floor it may re-map. Declaring them now does not design that system.
- Disposition of R11: its open-props withdrawal stands. Its deferral is lifted for exactly the names node 5 references.
