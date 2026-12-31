# Get started page — raised

## Boundary

Measured against the governing plan's `get-started-page` phase: one new page, tier `code`, no dependency, no other www page changed, no new route beyond the Get started page, no e2e tests.

- `Boundary:` copy is verbatim from `/Users/ysf/Work/quantm/quantm/docs/261228-01-website-content-strategy/09-get-started.md`. Nothing is rewritten, summarized, or reordered.
- `Boundary:` every code block publishes exactly as written: one `sh` block, four `text` blocks, two `json` blocks. The phase does not execute or validate their contents.
- `Choice:` the `## References` section publishes as plain text lines. The repository paths are author sources and are not published as links.
- `Boundary:` `flight-record-page` and `home-page` own their pages. This phase does not edit them.

## Goal

Get a new user from install to a first workflow launched from one page they can read and act on without leaving the site.

## Success

- The built page carries every proposal section in proposal order, with the copy verbatim and the seven code blocks as written (Rung 1, all criteria).
- The built page passes a hallmark audit and an impeccable audit, each judged on the built page, not on the brief (Rung 2, both criteria).
- The page builds and the full site builds and passes (standing bench `quality`, Move 3).
- No file of `flight-record-page`, `home-page`, or any other www page changes (Move 6).

## Ladder

### Rung 1 — Carry the proposal without loss

The page is a faithful carrier: a reader who compares the built page against the proposal finds no wording, order, or block difference. The raw material is `09-get-started.md` in full and the built page's rendered text. The load-bearing assumption is that the proposal fits the site's article structure without a single edit; the material must prove it. A mismatch is never resolved by editing the proposal.

#### Verbatim copy and block inventory

The mandate of the proofreader: every published sentence is the proposal's sentence, and every code block is the proposal's block.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

The text of the built page read against the proposal, sentence by sentence. The code blocks on the built page counted and compared by language and content: one `sh`, four `text`, two `json`.

##### Green

Zero wording differences. Seven code blocks, each matching its proposal block in language and content. The `## References` section renders as plain text lines with no link.

##### Red

Any reworded, summarized, missing, or added sentence. Any block whose count, language, or content differs. Any repository path published as a link.

##### Judge

Content fidelity — the proofreader. Reads the proposal and the built page only.

#### Proposal order and section completeness

The mandate of the proofreader: the page's outline is the proposal's outline.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

The sequence of headings on the built page compared against the proposal's section sequence from the Scope table: title, lede, Install, Launch a workflow, Create a new workflow, Refine an existing workflow, Learn workflows from your sessions, Manual MCP configuration with both harness blocks, References.

##### Green

Every section is present, once, in proposal order. `### OpenCode` and `### Claude Code and Cursor` both sit under `## Manual MCP configuration`.

##### Red

A missing, duplicated, reordered, or merged section, or a missing harness block.

##### Judge

Content fidelity — the proofreader. Reads the proposal and the built page only.

### Rung 2 — Read as the site's own page

A first-time user lands on the page and recognizes it as the site, finds the first command in seconds, and can tell a `text` block from a `json` block. The raw material is the built page as rendered, next to one existing page of the same site. The unreasonable target treated as reasonable: a reader cannot tell this page was added last. The load-bearing assumption is that the site's existing article rhythm absorbs a long technical page without new components; the audits must prove it or name what is missing.

#### Hallmark audit

The mandate of the visual design reviewer, applied with the hallmark discipline: the built page looks designed, not generated, and belongs to the site.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

A hallmark audit run on the built page, beside one existing page of the same site for comparison. Scope of the audit: composition, hierarchy, spacing rhythm, and whether the page reads as one with its neighbors.

##### Green

The audit returns no finding that this phase may fix. Findings outside the boundary — proposal wording, other pages, new routes — are listed for the author and do not block.

##### Red

The audit returns a finding within the boundary that stays unfixed, or the audit was run on the brief instead of the built page.

##### Judge

Visual design — the hallmark reviewer. Judges the built page only; the brief is not an input.

#### Impeccable audit

The mandate of the interface reviewer, applied with the impeccable discipline: the built page is usable and polished for a first-time reader.

##### Owner

`agent`

##### Lifetime

`ephemeral`

##### Check

An impeccable audit run on the built page. Scope of the audit: reading hierarchy across seven sections, code block legibility and copy affordance, distinction between block languages, responsive behavior, and accessibility of the rendered page.

##### Green

The audit returns no finding that this phase may fix. Findings outside the boundary — proposal wording, other pages, new routes, executing commands — are listed for the author and do not block.

##### Red

The audit returns a finding within the boundary that stays unfixed, or the audit was run on the brief instead of the built page.

##### Judge

Interface craft — the impeccable reviewer. Judges the built page only; the brief is not an input.

## Order

### Move 1 — Fetch the material

State first: the proposal and the site are readable. Gather `09-get-started.md`, the site's article route, and one existing article page's structure. Stop if the site has no article route: a new route is outside the boundary and goes to the author.

### Move 2 — Create the page

State first: the material from Move 1 is in hand. Create the page with the copy verbatim and the seven blocks as written. Stop when the block inventory differs from the proposal; carry Verbatim copy and block inventory Red.

### Move 3 — Build

State first: the page exists. Build the page, then the full site. Stop when either fails; fix the page until both pass.

### Move 4 — Hallmark audit

State first: the full site builds. Run the hallmark audit on the built page. Stop on Hallmark audit Red.

### Move 5 — Impeccable audit

State first: the hallmark audit is green. Run the impeccable audit on the built page. Stop on Impeccable audit Red. A finding that needs a proposal edit goes to the author; the copy does not change.

### Move 6 — Confirm the boundary

State first: both audits are green. Confirm no file of `flight-record-page`, `home-page`, or any other www page changed. Stop and revert when one did.

## Crew

### Content fidelity

Answered whether the built page is the proposal. Contributed the sentence comparison and the block inventory. Owns Verbatim copy and block inventory and Proposal order and section completeness; it is the judge for each.

### Visual design

Answered whether the page reads as the site's own. Contributed the hallmark audit, held beside an existing page as the benchmark. Conflict with content fidelity: a design finding may call for a copy change; the copy wins and the finding is recorded. Owns Hallmark audit; it is the judge.

### Interface craft

Answered whether a first-time user can act on the page. Contributed the impeccable audit. Conflict with content fidelity: same resolution as Visual design. Owns Impeccable audit; it is the judge.
