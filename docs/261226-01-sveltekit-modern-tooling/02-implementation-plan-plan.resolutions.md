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
