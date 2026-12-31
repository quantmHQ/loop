# Flight record page

- Tier: code
- Domain: marketing website (`07-flight-record.md`); no knowledge-graph page claims it
- Dependency: none
- Governing Plan: [08-website-home-flight-record-plan.md](08-website-home-flight-record-plan.md)

## Problem

The site has no page that shows a complete Quantm run as evidence. `07-flight-record.md` supplies the full article. The site needs a Flight record page that carries it.

## Appetite

One phase, one page, one surface. The phase creates its material; there are no existing anchors in this repository.

## Rulings

- `Boundary:` copy is verbatim from `/Users/ysf/Work/quantm/quantm/docs/261228-01-website-content-strategy/07-flight-record.md`. Nothing is rewritten, summarized, or reordered.
- `Choice:` the three `[TK: …]` brackets are removed. They sit in the "The fleet" paragraph and in the two `Planning, live` rows of the steering table. The sentence or row around each bracket publishes as written.
- `Boundary:` the four mermaid blocks publish exactly as written. The phase does not add rendering support for them.
- `Boundary:` every number and figure publishes as written. The phase does not recompute or verify any figure.
- `Choice:` the `## References` section publishes as plain text lines. The relative `.md` links are author sources and are not published as links to other www pages.
- `Boundary:` `[home-page]` owns the homepage. This phase does not edit it.

## Solution

`Approach:` one new page at the site's article route, titled from the proposal's first heading, with the lede and every section from `## Result` through `## References` in proposal order.

### Scope

| Proposal section                                                | Published as                                                                                                                             |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Title and the three lede paragraphs                             | Page title and lede                                                                                                                      |
| `## Result`                                                     | Section with four bullets                                                                                                                |
| `## The run at a glance`                                        | Gantt mermaid block and the four-row summary table                                                                                       |
| `## The fleet`                                                  | Fleet paragraph, state-diagram mermaid block, role table, dispatch paragraph                                                             |
| `## What ran it: grammar and three primitives`                  | Paragraph, three grammar bullets, primitives paragraph, lever table                                                                      |
| `## Three state machines`                                       | Orchestrator, Builder (with state-diagram block), Reviewer                                                                               |
| `## The scrutiny, shown`                                        | Quoted finding, mechanics paragraph, sequence mermaid block, round table, criteria paragraph, three investigation bullets                |
| `## Steering: automated via OKF, zero human stops in execution` | Lead paragraph, steering table, closing paragraph                                                                                        |
| `## The economics`                                              | Lead line, token table, `### List-price cost equivalents` with its paragraph and cost table, two reading paragraphs, wall-time paragraph |
| `## What held; what one run cannot prove`                       | Held list, caveats list                                                                                                                  |
| `## References`                                                 | Plain text lines                                                                                                                         |

Done when: the page builds, every proposal section is present in proposal order, the three `[TK]` brackets are absent, and the full site builds and passes.

### Rabbit holes

- Converting the mermaid blocks to images or another format.
- Replacing the relative references with real www URLs.
- Copy-editing the article.

### No-gos

- No homepage edits. `[home-page]` owns that page.
- No diagram rendering work.
- No other www page changes.
- No e2e tests.
