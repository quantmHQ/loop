---
title: Worked Example — okf/compiler in the Page Contract
description: File-for-file translation of the live okf/compiler workflow into the authoring format proposed by report 03.
---

# Worked Example — okf/compiler in the Page Contract

## What This Is

A file-for-file translation of `.agents/quantm/workflows/okf/compiler/` into the authoring format proposed by `../../03-prompt-engineering-token-economics.md`. Nothing here runs — the engine does not read this tree; the files exist so the format is seen in practice. Every body is carried verbatim from the live corpus. Every change is a header.

## The Translation Delta

| Live file           | Translated                       | Delta                                                              |
| ------------------- | -------------------------------- | ------------------------------------------------------------------ |
| `charter.njk`       | `okf/compiler/charter.qtm`       | extension only — body verbatim                                     |
| `steps/compile.njk` | `okf/compiler/steps/compile.qtm` | header: `description`, `context: charter`, `facts: [okf]`          |
| `steps/reroute.njk` | `okf/compiler/steps/reroute.qtm` | same three fields                                                  |
| `steps/index.njk`   | `okf/compiler/steps/index.qtm`   | same three fields                                                  |
| `steps/curator.njk` | `okf/compiler/steps/curator.qtm` | same three fields                                                  |
| `steps/log.njk`     | `okf/compiler/steps/log.qtm`     | header with `context: none` — the in-page contract is complete     |
| `steps/report.njk`  | `okf/compiler/steps/report.qtm`  | header with `context: none`, no `facts` — the body references none |

The charter gains nothing but the extension: it declares no params, no facts, no composition. A workflow with no parametric surface translates at the minimal end of the design — the delivery plane is untouched.

## What the Header Declares

| Field                                     | Role here                                                                                                           | Delivery cost                   |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `description`                             | one-line index payload — the step becomes findable by `loops` (report F5)                                           | zero — stripped before delivery |
| `context`                                 | replaces `step.md`'s blanket two-leap rule: `charter` fetches the charter first, `none` runs standalone (report F6) | zero                            |
| `facts`                                   | the engine inputs the body references — `{{ okf }}` becomes a checkable reference, not a silent interpolation       | zero                            |
| `params`, `variants`, `include`/`extends` | unused — this workflow has no parametric surface and no composition                                                 | —                               |

For `params` and `variants` in use, see the `one-test` sketch in the report's "The page contract" section.

## What a Leap Returns

Delivery is unchanged from today. The header is stripped; the body arrives verbatim — the model reads exactly what `leap` returns for the live corpus today, with `{{ okf }}` resolved per connection. What is new is the contract's guarantee, not its text: the fact exists, the reference resolves, the page is the whole delivery unit.

## What the Boundary Returns

The shapes the report proposes, shown as text — not current engine output. A leap on `compile` from a connection with no OKF store:

```text
not_found: facts.okf
this connection provides: adrs
```

A `loops` query for "index merge deltas":

```text
matches:
- leap: {name: okf, routine: compiler, step: index}
  about: Merge the stitched tree, concept deltas, and spec results into the wiki index.
  kind: step
```

Step pages return as `leap` calls with a `kind: step` discriminator — the addressability the live corpus lacks (report F5). The failed-fact leap never delivers a page whose paths point nowhere (report I3: every failure carries its remedy).

## Choices Worth Naming

- The objective line is authored twice: once in the header (index plane), once as the body's opening (delivery plane). Zero delivery tokens; header/body agreement is a lint rule, not a hope.
- `context` values are an author's judgment, not a derivation. `log` and `report` carry complete in-page contracts, so they skip the charter fetch; the four specialist-facing pages assume the loop's forbidden and delegation discipline, so they declare `charter`.
- `.qtm` takes the resolution slot the engine already reserves above `.md` and `.njk` (report F10). The extension finally tells the truth: a `.qtm` page carries a declared header and checkable references (report F1).
- `{{ okf }}` stays in the body as a reference. Interpolation is not logic; what the header adds is the check — a missing fact fails at the boundary with its remedy attached.

## What This Workflow Does Not Exercise

- `params` / `variants` — no parametric surface exists in `okf/compiler`.
- `include` / `extends` — no shared fragments; the charter's commissions (`okf/distill`, `okf/lint`, `okf/specs`) are agent commissions in prose, not engine composition.
- `cmds` / `probes` sidecars — none exist in the live workflow; the sidecar boundary is unchanged by the design.

## References

- `../../03-prompt-engineering-token-economics.md` — the report this example demonstrates.
- `.agents/quantm/workflows/okf/compiler/` — the live source, translated file-for-file.
