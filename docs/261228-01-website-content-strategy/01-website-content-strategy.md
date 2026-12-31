# website content strategy: sell the failure, then the mechanism

## Context

Quantm needs site copy. Six inspirations are named — heybrain.io, okf-memory.dev, quantm.io (the previous site), pi.dev, integry.ai, noodleseed.com — under a hard constraint: none of them were read. Boundary: the sites stay unread; the owner supplies what to take from each, on request.

The web-search provider was out of credits on 2026-12-28, so every term-ownership claim below is unverified until audited.

## Rulings

The owner ruled three questions on 2026-12-28:

| Question           | Ruling                                                                          |
| ------------------ | ------------------------------------------------------------------------------- |
| Primary conversion | Activated installs: a visitor copies the install command and flies a first loop |
| Voice              | Dry, mechanism-first prose plus bold coined vocabulary                          |
| First audience     | Agent power users running long sessions in agent harnesses                      |

The conversion ruling sets the CTA ladder on every page: copy install → quickstart → glossary. Any section that does not move a reader toward running a loop is cut.

## Positioning

"Workflow engine" is a category nobody shops for. The felt failure is specific: a careful plan, obeyed for ten steps, then freestyling. Copy leads with that failure, then the mechanism.

The precise enemy is re-ranking, not forgetting: the agent re-sorts instructions and the last thing said wins. Recency bias is the wedge term.

- Choice: every page's first sentence names the mechanism.
- Boundary: no "AI-powered", no feature lists; mechanisms and evidence persuade.

## Form is proof

Choice: the homepage reveals itself the way Quantm feeds a workflow — scroll feeds steps, later steps stay hidden until earlier ones pass, and each section re-states the goal in one line. A visitor who finishes the page has experienced progressive disclosure.

Hypothesis: this form converts better than a static page and is hard to copy without looking derivative. Not validated; treat as an experiment with a static fallback.

## Voice

The test: a sentence survives if an engineer would say it at a whiteboard; it is cut if it sounds like a landing page.

| Rule                        | Content                                                    |
| --------------------------- | ---------------------------------------------------------- |
| Mechanism first             | First sentence of every page names the mechanism           |
| Definitions over adjectives | Every coined term gets one set-off definition line         |
| Traces over illustrations   | Claims are backed by transcripts a reader could diff       |
| Banned                      | supercharge, seamlessly, unlock, powerful, next-generation |

## Message hierarchy

Proposed H1: "The last thing you said is the first thing it obeys."

Subhead: "Quantm hides the rest of the workflow and feeds one step at a time — every transition re-anchors the goal, re-filters context, and re-teaches constraints before drift gets a running start."

Proof blocks, in order: the loop diagram, the five failure modes, dogfood proof. No logos or testimonials exist; the proof is diffable — the public repo, manifest stamps, `sync-status` output. One real three-line transcript where an agent ignores a step beats any illustration.

## Site structure

| Page          | Single job                                                  | CTA                  |
| ------------- | ----------------------------------------------------------- | -------------------- |
| Home          | Feel the failure in five seconds                            | Copy install command |
| How it works  | Trust the mechanism                                         | Read a workflow spec |
| Workflows     | Recipes, not features: `lean`, `core`, `okf`, `adrs`, `lab` | Open docs            |
| Failure modes | Glossary: get found, get quoted                             | To the mechanism     |
| Alternatives  | Displace the default fixes                                  | To the mechanism     |
| Build log     | Dogfood proof                                               | GitHub               |

Alternatives pages are written against the default fixes — better prompts, memory tools, longer context — never against competitors.

## Vocabulary plan

Vocabulary fed all at once gets re-ranked into noise; the product's own lesson applies to the site's terms. One new term every six weeks, each with an artifact behind it.

| Term                                       | Status                                  | Vehicle                                                           |
| ------------------------------------------ | --------------------------------------- | ----------------------------------------------------------------- |
| recency bias                               | Wedge, now                              | Pillar essay; anchored to existing discourse (Lost in the Middle) |
| context gravity                            | Flagship coinage, after the essay lands | Pending ownership audit; fallback: prompt gaming                  |
| cold starts, lossy compaction, context rot | Docs only until each has a teardown     | Glossary pages                                                    |

"context rot" has circulating industry usage — cite it, never claim it. "context engineering" is industry currency, not a coinage.

Each failure-mode page follows one shape: symptom → why the common fix fails (longer prompt, bigger context, memory tool) → the mechanism that addresses it.

## Content engine

Weekly loop, one artifact at a time:

- Pillar essay: "Why your agent ignores your instructions" — recency bias explained with a real trace; the Show HN and X anchor.
- Teardown series: with/without sessions, real numbers from real logs.
- Glossary: the five pages, two per week.
- Changelog as marketing: each entry names the change and the failure mode it fights.

Distribution: essay → Show HN / one X thread per failure mode → glossary → install. Newsletters are pitched only after a teardown with numbers exists.

## Measurement

| Metric          | Definition                                                     |
| --------------- | -------------------------------------------------------------- |
| North star      | Weekly activated installs: first loop flown, not merely copied |
| Proxy           | Share of home visitors reaching the mechanism section          |
| Proxy           | Install-copy clicks                                            |
| Proxy           | Glossary → quickstart path conversion                          |
| Positioning KPI | Strangers using the coined terms unprompted                    |

## Sequence

| Days  | Delivered                                                           |
| ----- | ------------------------------------------------------------------- |
| 0–14  | Voice guide, home copy, glossary skeletons                          |
| 15–45 | Five failure-mode pages, pillar essay, first teardown               |
| 46–90 | Alternatives pages, changelog rhythm, second essay, first benchmark |

## Open

- [TK: is "context gravity" owned?] Search credits were unavailable on 2026-12-28. Fallback if taken: promote prompt gaming.
- [TK: pricing and CTA end-state?] The ladder assumes self-serve install; a sales motion changes the rungs.
- [TK: domain?] quantm.io is the previous site; staying or moving changes brand naming in copy.
- [TK: which inspiration contributes what?] The sites are unread; the owner assigns each a role.

## Out of scope

Visual design, framework, and hosting are separate decisions; this record governs copy and content strategy only. The inspiration sites stay unread by instruction.

## References

- `AGENTS.md`, repository root — product description, failure modes, development workflows
- Liu et al., "Lost in the Middle: How Language Models Use Long Contexts" (arXiv 2307.03172) — recency-bias anchor
- Owner rulings, 2026-12-28 — conversion, voice, audience
