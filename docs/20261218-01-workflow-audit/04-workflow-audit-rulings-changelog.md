# Workflow audit rulings flight

Rec 4's rulings recorded and the surface aligned, scoped to `.agents/quantm/workflows/` — the src seed untouched.

## What changed

`okf/distill` is retired from the installed surface — its charter and seven step pages are deleted; the `okf` routine roster drops to `classify`, `compiler`, `concepts`, `domains`, `indexer`, `lint`, `specs`. The engine serves the retirement: `okf/concepts`, `okf/domains`, and `okf/compiler` load, and a `leap` of `okf/distill` returns not_found. No reference to the routine remains anywhere under `.agents/quantm/workflows/`.

The rulings land in the record as `03-workflow-audit-rulings.md` with a stages line and index row: no consolidation — `okf/concepts` and `okf/domains` stay as the two distill ways; `lab` internal-only, no control-grammar migration; `okf/lint` JIT by design, the latency finding closed.

## What it costs

Nothing on the product surface calls `okf/distill` and nothing did: the compiler's `compile` and `reroute` steps spawn `domains`/`concepts`, which ruling 1 sanctions. The seed, however, still carries the routine — see decisions.

## Decisions

- **The repair is the retirement, not an edit.** The audit's compiler mismatch (charter naming `distill`, steps calling `domains`/`concepts`) no longer exists as stated: the repair flight had already sealed `compile` as a just-in-time step and rewritten its spawn page onto `domains`/`concepts`. What remained of the mismatch was the surface itself — the un-chosen consolidation candidate still shipped. Ruling 1 picks `domains`/`concepts`, so the candidate retires; the compiler needed no edit.
- **No loopback, no seed deletion.** Mid-flight correction: the landing sequence dropped the seed fold. Loopback is upsert-only and cannot express deletions, so the fold is deferred whole: `apps/loop/src/prompts/workflows/okf/distill/` stays, a dev sync down from the seed can reinstall the routine into `.agents`, and the roster lines in `AGENTS.md` and `apps/loop/README.md` still name `distill`. All of it closes with the fold flight that removes the seed folder.
