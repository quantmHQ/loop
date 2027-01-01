# Website: home, flight record, and get started

## Problem

The `quantm.io` homepage does not position Quantm as a context engineering framework for long-running agents. The site has no page that shows a complete run as evidence, and no page that takes a new user from install to a first workflow. Three proposals supply the copy: `06-home.md`, `07-flight-record.md`, and `09-get-started.md`. The site must carry that copy on its existing rhythm and link the homepage to the Flight record page.

## Rulings

- `Boundary:` all three proposals are copy, not structure. The homepage follows the existing rhythm: header, two-line hero, stats strip, seven three-highlight blocks, footer CTA.
- `Boundary:` all numbers and figures come from the proposals as written. No phase invents, recomputes, or scans a number.
- `Choice:` the three `[TK: …]` brackets in `07-flight-record.md` (the fleet sentence and two steering rows) are authoring notes, not copy. The copy is the sentence with the bracket removed. Risk: the facts behind those brackets are unconfirmed by this plan.
- `Choice:` the relative `.md` references at the end of all three proposals are author sources, not published links. The only new cross-page link is the homepage's `Flight record` entries.
- `Boundary:` the code blocks in `09-get-started.md` publish as written. No phase executes or validates their contents.
- `Boundary:` the mermaid blocks in `07-flight-record.md` publish as written. Diagram rendering support on the site is an existing-site property, not new scope.
- `Domain:` no knowledge-graph page claims website work; every page disowns it. The phases cite the marketing website named in the proposals as their domain owner.
- `Stale:` none. No knowledge-graph page makes a claim about this work.

## Solution

Three content phases, one page each, same tier and skill. Each phase is the sole writer of its page and carries the cross-links that belong to that page. Flight record lands first so the homepage never links to a missing page.

`Approach:` publish the proposal copy verbatim into the page's existing section structure. Copy is selected from the proposal, never rewritten.

### Phases

| Phase                | Tier | Domain                                    | Goal                                                                                                                                                                                               | Depends on           |
| -------------------- | ---- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `flight-record-page` | code | marketing website (`07-flight-record.md`) | A new Flight record page carries the full article: lede, result, run at a glance, fleet, grammar and primitives, three state machines, scrutiny, steering, economics, held and caveats, references | none                 |
| `home-page`          | code | marketing website (`06-home.md`)          | The homepage carries the new header, hero, stats strip, seven framework blocks, and footer CTA, with `Flight record` in the header and footer link rows                                            | `flight-record-page` |
| `get-started-page`   | code | marketing website (`09-get-started.md`)   | A Get started page carries install, workflow launch, creation, refinement, session learning, and manual MCP configuration                                                                          | none                 |

Size: each phase creates its material and has no existing anchors in this repository. The contract each phase introduces is its surface: one page.

#### `flight-record-page`

Scope is every section of `07-flight-record.md` under `## Result` through `## References`, plus the title and lede. The four mermaid blocks and the nine tables publish with their companion sections. The three `[TK: …]` brackets are removed per the ruling above.

Done when: the page builds on its own, every section of the proposal is present in proposal order, and the full site builds and passes.

#### `home-page`

Scope is every section of `06-home.md`: Header, Hero, Stats strip, Framework blocks (all seven), Footer. The `Explore Workflows` action and the `See all workflows` link keep the targets the existing site already uses for those labels. The two `Flight record` link entries resolve to the page the first phase landed.

Done when: the page builds, both `Flight record` links resolve, and the full site builds and passes.

#### `get-started-page`

Scope is every section of `09-get-started.md`: lede and harness line, Install, Launch a workflow, Create a new workflow, Refine an existing workflow, Learn workflows from your sessions, Manual MCP configuration (both harness blocks), References. Code blocks publish as written.

Done when: the page builds, every proposal section is present in proposal order, and the full site builds and passes.

### Dependency graph

```text
flight-record-page --> home-page
get-started-page
```

### Rabbit holes

- Rewriting proposal copy to fit the page. Copy is verbatim; the ruling on `[TK]` brackets is the only edit.
- Resourcing the figures in the stats strip from `03-numbers.md`. The strip publishes the four figures as written.
- Adding diagram rendering to the site if mermaid does not render. That is a separate proposal.

### No-gos

- No changes to any other www page.
- No new routes beyond the Flight record and Get started pages.
- No e2e tests.
