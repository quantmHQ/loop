# Get started page

- Tier: code
- Domain: marketing website (`09-get-started.md`); no knowledge-graph page claims it
- Dependency: none
- Governing Plan: [08-website-home-flight-record-plan.md](08-website-home-flight-record-plan.md)

## Problem

The site has no page that takes a new user from install to a first workflow. `09-get-started.md` supplies the copy. The site needs a Get started page that carries it.

## Appetite

One phase, one page, one surface. The phase creates its material; there are no existing anchors in this repository.

## Rulings

- `Boundary:` copy is verbatim from `/Users/ysf/Work/quantm/quantm/docs/261228-01-website-content-strategy/09-get-started.md`. Nothing is rewritten, summarized, or reordered.
- `Boundary:` every code block publishes exactly as written: one `sh` block, four `text` blocks, two `json` blocks. The phase does not execute or validate their contents.
- `Choice:` the `## References` section publishes as plain text lines. The repository paths are author sources and are not published as links.
- `Boundary:` `flight-record-page` and `home-page` own their pages. This phase does not edit them.

## Solution

`Approach:` one new page at the site's article route, titled from the proposal's first heading, with the lede and every section in proposal order.

### Scope

| Proposal section                        | Published as                                                                        |
| --------------------------------------- | ----------------------------------------------------------------------------------- |
| Title, lede, harness line               | Page title and lede                                                                 |
| `## Install`                            | Paragraph, `sh` block, two paragraphs, `/qtm setup` paragraph with its `text` block |
| `## Launch a workflow`                  | Paragraph, `text` block, three example bullets, closing paragraph                   |
| `## Create a new workflow`              | Paragraph, `text` block, three numbered steps                                       |
| `## Refine an existing workflow`        | Paragraph, `text` block, paragraph                                                  |
| `## Learn workflows from your sessions` | Paragraph, `text` block, three numbered steps                                       |
| `## Manual MCP configuration`           | Paragraph, `### OpenCode` block, `### Claude Code and Cursor` block                 |
| `## References`                         | Plain text lines                                                                    |

Done when: the page builds, every proposal section is present in proposal order, and the full site builds and passes.

### Rabbit holes

- Executing or verifying the install and `/qtm` commands.
- Converting the JSON config blocks into a tabbed or toggled UI.
- Copy-editing the proposal.

### No-gos

- No Flight record or homepage edits. `flight-record-page` and `home-page` own those pages.
- No other www page changes.
- No e2e tests.
