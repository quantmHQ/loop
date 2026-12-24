---
title: 'review.qtm — the budget ledger'
description: 'The worked example priced: every construct's destination, the charter rent decomposed, and flight walkthroughs against counterfactuals'
---

# review.qtm — the budget ledger

The worked example is the control grammar's unified example (`docs/261210-01-control-grammer/01-spec.md` §Unified Example), translated with nothing added to the flow. Token estimates use ~4 chars per token for mixed prose and XML; all counts below are `wc -c` measurements of the compiled files.

## Translation notes

The translation is mechanical except where the DSL requires what the grammar's XML does not carry:

| Addition                                                | Why                                                                                                                                           |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Condition names `diff-shape`, `unreadable`, `remediate` | The DSL requires named declarations for the flat symbol table; the grammar's delivered form carries no condition names, so these compile away |
| `description` on the workflow                           | Required metadata for the launch surface; derived from the example's own behavior, not invented content                                       |
| Provenance `#` comments in the source                   | Comments never compile — zero delivery cost                                                                                                   |
| `launch` omitted                                        | Defaults to `inline`; the example is flown in-session                                                                                         |

Line items deleted in translation: the grammar's twelve `order="N"` attributes — position is order, numbering is synthesized at emission. The grammar's XML teaching comments (`<!-- ... -->`) are dropped: they annotate the vocabulary, not the flow, and comments never deliver.

## The ledger

| Artifact        | File                                  | Chars | Est. tokens | Cost profile                                            |
| --------------- | ------------------------------------- | ----- | ----------- | ------------------------------------------------------- |
| Charter         | `compiled/charter.md`                 | 1464  | ~366        | Rent — present from message 1, every turn, every flight |
| JIT page        | `compiled/steps/ingest.md`            | 51    | ~13         | Once — at the ingest turn, code-mode paths only         |
| JIT page        | `compiled/steps/index-targets.md`     | 55    | ~14         | Once — default branch only                              |
| JIT page        | `compiled/steps/inspect-file.md`      | 61    | ~15         | Once — per audit round                                  |
| JIT page        | `compiled/steps/draft-remediation.md` | 67    | ~17         | Once — findings-exist branch only                       |
| Launch metadata | `compiled/leap.json`                  | 223   | ~56         | Free — never enters a flight context                    |
| Source          | `review.qtm`                          | 2041  | —           | Authoring cost only; not delivered                      |

Total unique delivery for a full code-mode flight: ~425 tokens, of which ~86% is charter rent. The budget law polices charter prose hardest because rent dominates every flight's budget.

## Charter rent, decomposed

| Rent item                                                                      | Est. tokens | Note                                        |
| ------------------------------------------------------------------------------ | ----------- | ------------------------------------------- |
| Map skeleton: tags, names, synthesized orders, structure                       | ~200        | The routing table — irreducible             |
| Cycle vocabulary: `each`, `until`, `carry`, `overflow`, `limit`                | ~50         | Checkable statements, delivered verbatim    |
| Inline bodies: `lint-docs`, `escalate-unreadable`, `record-finding`, `publish` | ~60         | Sealed as rent by the `inline` flag         |
| `halt` reasons ×2                                                              | ~29         | Terminal declarations                       |
| Guards ×2, cycle-nested guard ×1                                               | ~22         | Prompt-time branching                       |
| Title `# review`                                                               | ~3          | Self-identification in exported transcripts |

Dead prose emitted: zero. The grammar's own example carries the four non-inline bodies in the charter XML, where the runtime discards them by rule (~240 chars, ~60 tokens of dead rent). This compilation omits them — the discard rule taken seriously.

## Flight walkthroughs

A docs-only diff halts at `lint-docs`:

| Budget       | Spent                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------ |
| Rent         | ~366 (charter, message 1 onward)                                                                 |
| Once         | 0 — `lint-docs` is inline; the default branch, the cycle, and remediation pages are never loaded |
| Total unique | ~366                                                                                             |

A code diff with 5 files and confirmed findings:

| Budget       | Spent                             |
| ------------ | --------------------------------- |
| Rent         | ~366                              |
| Once         | ~13 + ~14 + (5 × ~15) + ~17 ≈ 119 |
| Total unique | ~485                              |

Pages load only on paths that reach them — a flight that halts never pays for the steps it will not fly. Rent is the only budget paid unconditionally, which is the economic content of the budget law.

## The example's own `inline` choices, priced

The grammar's example already prices coherently; the ledger makes it explicit:

| Step                                                           | Mode   | Why the price is right                                                  |
| -------------------------------------------------------------- | ------ | ----------------------------------------------------------------------- |
| `lint-docs`, `escalate-unreadable`, `publish`                  | inline | Terminal one-liners — a page fetch costs more than ~15 tokens of rent   |
| `record-finding`                                               | inline | Runs every cycle round — a non-inline page would re-load up to 20 times |
| `ingest`, `index-targets`, `inspect-file`, `draft-remediation` | JIT    | Substantive work — rent would charge every turn for prose used once     |

## Counterfactuals

All-inline (every body sealed into the charter): the four JIT bodies (~59 tokens) move from once to rent. Across a 40-message flight, ~59 × 40 ≈ 2.4k additional token-reads, plus attention dilution — for prose a docs-mode flight never uses.

Grammar-faithful XML charter (bodies included, runtime discards): the charter carries ~60 tokens of dead rent and the source carries four bodies written twice — once for the flight that never reads them, once for the page it does.

Mode duplication does not appear here: the example declares no params, so one compilation exists. Had the review flow existed in docs and code modes under the one-charter-per-folder constraint, the spine would be authored twice; with `match`, the second mode is one condition away and dead branches cost nothing.

## Module equivalence

`review.qtm` as a single file is the module. Moving it to `review/index.qtm` — with `cmds.toml`, `_cmds/`, or `_probes/` siblings — produces the identical module, per the install-first rule that siblings ship beside and copy as-is. Nothing in the compiled output changes.

## What the compiler checks on this example

Passes: all names unique; the selecting condition carries `default`; the guarding conditions carry no `when`/`default`; no cycle nests under the cycle; `overflow` is paired with `limit`; every element resolves. No warnings fire: no `inline` body exceeds a paragraph; the cycle names both `each` and `until`.
