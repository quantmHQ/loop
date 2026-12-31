# Flight record page — raised

## Boundary

- Tier: code. Domain: marketing website (`07-flight-record.md`); no knowledge-graph page claims it. Dependency: none.
- Governing plan: [08-website-home-flight-record-plan.md](08-website-home-flight-record-plan.md). The plan's rulings bind this phase unchanged.
- `Boundary:` copy is verbatim from `/Users/ysf/Work/quantm/quantm/docs/261228-01-website-content-strategy/07-flight-record.md`. Nothing is rewritten, summarized, or reordered.
- `Choice:` the three `[TK: …]` brackets are removed. They sit in the "The fleet" paragraph and in the two `Planning, live` rows of the steering table. The sentence or row around each bracket publishes as written.
- `Boundary:` the four mermaid blocks publish exactly as written. The phase does not add rendering support for them.
- `Boundary:` every number and figure publishes as written. The phase does not recompute or verify any figure.
- `Choice:` the `## References` section publishes as plain text lines. The relative `.md` links are author sources and are not published as links to other www pages.
- `Boundary:` `[home-page]` owns the homepage. This phase does not edit it.
- No other www page changes. No e2e tests.
- Audit findings are fixed only inside the page's own markup and layout. A finding that needs a copy change, diagram rendering, or another page is recorded and escalated, never fixed here.

## Goal

Get a visitor who doubts that agents can run long without drift to read one complete run as evidence, on a page the homepage can send them to.

## Success

- Every section from the title through `## References` is present in proposal order, and the published text differs from `07-flight-record.md` only by the three removed brackets.
- The `hallmark` audit and the `impeccable` audit each return no in-boundary finding on the built page.
- The page loads at its article route, and the route is handed to `[home-page]`.
- The full site builds and passes.

## Ladder

### Rung 1 — Carry the article without loss

The page is a carrier, not an author. The standard is a published text that a reader can check line by line against the proposal and find only the three bracket removals. The raw material is `07-flight-record.md` itself and the built page's text, compared section by section. The load-bearing assumption is that the site's article structure can hold every proposal section, including the three-level `### List-price cost equivalents` heading, without reordering. The signal is the first difference between source and page.

#### Verbatim copy

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

Compare the built page's text with `07-flight-record.md`, from the title through `## References`. List every difference.

##### Green

The differences are exactly the three `[TK: …]` bracket removals, in the fleet sentence and the two `Planning, live` steering rows. No other wording, figure, list item, or table cell differs.

##### Red

Any other textual difference, including a copy edit, a summarized sentence, a recomputed figure, or a `.md` reference published as a link.

##### Judge

Copy editor. One reading pass over the source and the built page text, after Move 3 and not before.

#### Section order

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

List the headings of the built page in document order and set them against the eleven scope rows of the Solution table.

##### Green

Every scope row has its heading and its listed parts, in proposal order, with nothing inserted between proposal sections.

##### Red

A missing section, a missing part of a section, or a reordered section.

##### Judge

Copy editor. One pass, after the verbatim check.

#### Bracket removal

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

Search the built page for `[TK` and for an empty sentence or table cell at each of the three bracket positions.

##### Green

No `[TK` remains. The fleet sentence and both steering rows read as complete text.

##### Red

A bracket remains, or its removal left an empty row, a dangling sentence, or a missing cell.

##### Judge

Copy editor. One pass, with the verbatim check.

### Rung 2 — Read as designed, judged on the built page

A verbatim carrier can still publish as an unreadable page: clipped tables, a lede pushed below the fold, a heading hierarchy that skips levels. The standard is a page that passes two independent design audits on what a visitor actually loads. The raw material is the built page as rendered, not the proposal and not this document. The load-bearing assumption is that the existing article rhythm holds a document of this length and density, with nine tables and four code blocks, without a new layout. The signal is each audit's finding list.

#### Hallmark audit

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

Run the `hallmark` design audit against the built Flight record page as a visitor loads it at the article route. The audit reads the rendered page only. Do not run it on the proposal, the brief, or any markdown source.

##### Green

The audit reports no finding on this page's own surface: hierarchy, spacing, typography, rhythm across eleven sections, and the treatment of tables and code blocks.

##### Red

The audit reports a finding on this page's own surface that stops a visitor from reading a section. Record a finding that needs a copy change, diagram rendering, or another page as out of boundary; it is not Red.

##### Judge

Web designer, reading through the `hallmark` discipline. One full pass over the built page after Move 3, and one repeat pass after a fix.

#### Impeccable audit

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

Run the `impeccable` interface audit against the built Flight record page as a visitor loads it at the article route. The audit reads the rendered page only. Do not run it on the proposal, the brief, or any markdown source.

##### Green

The audit reports no finding on this page's own surface: layout at the site's supported widths, text readability and contrast, table and code-block overflow, and heading structure.

##### Red

The audit reports a finding on this page's own surface that stops a visitor from reading a section. Record a finding that needs a copy change, diagram rendering, or another page as out of boundary; it is not Red.

##### Judge

UI engineer, reading through the `impeccable` discipline. One full pass over the built page after the `hallmark` audit, and one repeat pass after a fix.

### Rung 3 — Land the seam the homepage will link to

`[home-page]` depends on this phase only for one fact: the route that resolves. The standard is a route that is observed loading before any sibling phase uses it. The raw material is the built site. The signal is a loaded page at the route.

#### Route resolves

##### Owner

`agent`

##### Lifetime

`durable`

##### Check

Load the built Flight record page by its route, with the site's header and footer present.

##### Green

The page loads at the article route and shows the title and the lede.

##### Red

The route does not load, or it loads a different page.

##### Judge

Site operator. One observation on the built site, after both audits are Green.

## Order

### Move 1 — Gate the source

Confirm `07-flight-record.md` exists and carries every section in the Solution scope table. Stop if a section is missing or the plan's rulings have changed. This carries Verbatim copy Red.

### Move 2 — Build the page

Create the page at the article route with the title, the lede, and every section through `## References`, with the three brackets removed. The worker chooses the method.

### Move 3 — Verify the carrier

Run the Verbatim copy, Bracket removal, and Section order checks on the built page. Stop on any Red and correct the page before an audit runs.

### Move 4 — Audit the built page

Serve the built site. Run the `hallmark` audit on the built page, then the `impeccable` audit on the built page. Sort each finding list into in-boundary and out-of-boundary. Stop on any in-boundary finding; this carries Hallmark audit Red or Impeccable audit Red.

### Move 5 — Fix inside the boundary

Correct each in-boundary finding in the page's own markup and layout. Repeat the audit that raised it once. Stop and escalate if the same finding returns; this carries that audit's Red. Carry the out-of-boundary findings to the report unchanged.

### Move 6 — Hand over the route

Observe the route resolve on the full built site. Confirm the full site builds and passes. Pass the route and the out-of-boundary findings to `[home-page]`.

## Crew

### Copy editor

Answered whether the page carries the article without loss. Contributed the line-by-line comparison and the scope-table mapping. Owns Verbatim copy, Bracket removal, and Section order. No conflict.

### Web designer

Answered whether the page reads as designed. Contributed the `hallmark` audit, judged on the built page. Owns Hallmark audit. Conflict with the plan's mermaid ruling: an unrendered mermaid block harms the reading, and the fix is outside this phase. Recorded as out of boundary, not averaged into Green.

### UI engineer

Answered whether the page holds up as an interface. Contributed the `impeccable` audit, judged on the built page. Owns Impeccable audit. No conflict.

### Site operator

Answered whether the homepage's dependency is satisfied. Contributed the one route observation. Owns Route resolves. No conflict.
