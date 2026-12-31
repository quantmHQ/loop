# Home page

- Tier: code
- Domain: marketing website (`06-home.md`); no knowledge-graph page claims it
- Dependency: `flight-record-page`
- Governing Plan: [08-website-home-flight-record-plan.md](08-website-home-flight-record-plan.md)

## Problem

The `quantm.io` homepage does not position Quantm as a context engineering framework for long-running agents. `06-home.md` supplies the copy for each block of the existing rhythm. The homepage needs to carry it and link to the new Flight record page.

## Appetite

One phase, one page, one surface. The phase creates its material; there are no existing anchors in this repository.

## Rulings

- `Boundary:` copy is verbatim from `/Users/ysf/Work/quantm/quantm/docs/261228-01-website-content-strategy/06-home.md`. Nothing is rewritten, summarized, or reordered.
- `Boundary:` the page keeps the existing site rhythm. The proposal supplies the content of each block, not a new layout: header, two-line hero, stats strip, seven three-highlight blocks, footer CTA.
- `Boundary:` the four stats-strip figures publish as written. The phase does not source or verify them.
- `Choice:` `Explore Workflows` and `See all workflows` keep the targets the existing site already uses for those labels.
- `Choice:` both `Flight record` entries (header and footer link rows) resolve to the page `flight-record-page` landed.
- `Boundary:` `flight-record-page` owns the Flight record page. This phase does not edit it.

## Solution

`Approach:` replace the content of each existing homepage block with the matching proposal section. The structure of the page is unchanged.

### Scope

| Proposal section      | Published as                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `## Header`           | Navigation with the eight listed entries                                                                              |
| `## Hero`             | Two-line hero, paragraph, install command with `Copy` and `Explore Workflows`, harness sub-caption                    |
| `## Stats strip`      | Four metrics with their labels                                                                                        |
| `## Framework blocks` | Seven blocks, each with its title, subtitle, and three highlights; the `See all workflows` link in Batteries Included |
| `## Footer`           | Brand line, closing line, install command, seven-link row                                                             |

Done when: the page builds, both `Flight record` links resolve, all seven blocks are present in proposal order, and the full site builds and passes.

### Rabbit holes

- Adding a layout or design change beyond the existing rhythm.
- Sourcing stats-strip figures from `03-numbers.md`.
- Copy-editing the proposal.

### No-gos

- No Flight record page edits. `flight-record-page` owns that page.
- No changes to How it works, Workflows, Docs, GitHub, Discord, or X targets.
- No other www page changes.
- No e2e tests.
