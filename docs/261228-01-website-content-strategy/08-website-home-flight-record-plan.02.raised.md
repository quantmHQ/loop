# Home page — raised

## Boundary

- `Boundary:` copy is verbatim from `/Users/ysf/Work/quantm/quantm/docs/261228-01-website-content-strategy/06-home.md`. Nothing is rewritten, summarized, or reordered.
- `Boundary:` the page keeps the existing site rhythm. The proposal supplies the content of each block, not a new layout: header, two-line hero, stats strip, seven three-highlight blocks, footer CTA.
- `Boundary:` the four stats-strip figures publish as written. The phase does not source or verify them.
- `Choice:` `Explore Workflows` and `See all workflows` keep the targets the existing site already uses for those labels.
- `Choice:` both `Flight record` entries (header and footer link rows) resolve to the page `flight-record-page` landed.
- `Boundary:` `flight-record-page` owns the Flight record page. This phase does not edit it.

The raise adds audits of the built page. It adds no copy, no layout, and no second deliverable.

## Goal

Get a visitor to read the homepage as a context engineering framework for long-running agents, and to reach the Flight record page from either link row.

## Success

The page builds, both `Flight record` links resolve, all seven blocks are present in proposal order, and the full site builds and passes. A `hallmark` audit and an `impeccable` audit each run on the built page and report no finding that is fixable inside the boundary.

## Ladder

### Rung 1 — Publish verbatim

Done-better means the built page is the proposal: each block carries its section's copy unchanged, in proposal order, and the page is one build of the full site. The raw material is `06-home.md` beside the built page. The load-bearing assumption is that the existing rhythm holds the new copy without a layout change; the full-site build and the block count prove or break it.

#### Verbatim publication

The mandate of the content publisher: the built page matches the proposal section by section.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

Each proposal section of `06-home.md` against the corresponding block of the built page: copy, order, and count. Both `Flight record` entries against the page `flight-record-page` landed. `Explore Workflows` and `See all workflows` against the targets the existing site already uses.

##### Green

All seven blocks are present in proposal order with unchanged copy. Both `Flight record` links resolve to the Flight record page. The two kept targets are unchanged. The full site builds and passes.

##### Red

Any block missing, reordered, summarized, or copy-edited. Either `Flight record` link unresolved or pointing elsewhere. A changed target for a kept label. A full-site build or pass that fails.

##### Judge

Content publisher. One judge, reading `06-home.md` and the built page only.

### Rung 2 — Audit the built page

Done-better means the page is judged as a visitor receives it, not as the brief describes it. The raw material is the built page in its running site; the markdown proposal is never an audit subject. The unreasonable target treated as reasonable: a page whose only defects are ones the verbatim-copy ruling forbids fixing. The load-bearing assumption is that verbatim copy inside the existing rhythm reads as designed; the two audits prove or break it. The new signal is the list of findings that survive the boundary, handed to the governing plan as evidence for a later proposal.

#### `hallmark` audit

The mandate of the `hallmark` design critic: does the built page look designed, not generated.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

A `hallmark` audit run on the built homepage in its running site, across the header, hero, stats strip, seven framework blocks, and footer CTA. Each finding is marked as inside the boundary (fixable without copy or layout change) or outside it.

##### Green

The audit ran on the built page and reports no finding inside the boundary. Findings outside the boundary are listed with the block they concern.

##### Red

The audit did not run, ran on the markdown brief or the proposal instead of the built page, or reports any finding inside the boundary that remains unfixed.

##### Judge

`hallmark`. One judge, reading the built page only; it writes no copy and changes no file.

#### `impeccable` audit

The mandate of the `impeccable` design critic: does the built page hold up on hierarchy, typography, responsive behavior, motion, accessibility, and edge cases.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

An `impeccable` audit run on the built homepage in its running site, at the viewport widths the existing site already serves, with the real proposal copy as its content. Each finding is marked as inside the boundary or outside it.

##### Green

The audit ran on the built page and reports no finding inside the boundary. Findings outside the boundary are listed with the block they concern.

##### Red

The audit did not run, ran on the markdown brief or the proposal instead of the built page, or reports any finding inside the boundary that remains unfixed.

##### Judge

`impeccable`. One judge, reading the built page only; it writes no copy and changes no file.

## Order

### Move 1 — Confirm the dependency

The page `flight-record-page` landed. Stop if it did not (Verbatim publication, Red).

### Move 2 — Publish the copy

Each existing block receives its proposal section. A block that does not hold its copy without a layout change stops the phase; the conflict goes to the human.

### Move 3 — Build and judge Rung 1

The page and the full site are built. The content publisher judges Verbatim publication. Any Red stops here.

### Move 4 — Run the `hallmark` audit

The built page is audited. A finding inside the boundary returns to Move 2 for that block; a finding outside the boundary is recorded.

### Move 5 — Run the `impeccable` audit

The built page is audited after the `hallmark` findings are settled. The same return rule applies.

### Move 6 — Hand off

The outside-boundary findings from both audits are reported to the human as input to the governing plan. The phase ends.

## Crew

### Content publisher

Question: is the published page the proposal? Evidence: the section-by-section comparison of `06-home.md` and the built page. It owns Verbatim publication.

### `hallmark`

Question: does the built page look designed, not generated? Evidence: the audit findings on the built page, split by boundary. Conflict: a finding that asks for a copy edit opposes the verbatim ruling; the ruling wins and the finding is recorded as outside the boundary. It owns the `hallmark` audit.

### `impeccable`

Question: does the built page hold up on hierarchy, typography, responsive behavior, motion, accessibility, and edge cases? Evidence: the audit findings on the built page, split by boundary. Conflict: same resolution as `hallmark`; the verbatim and no-layout-change rulings win. It owns the `impeccable` audit.
