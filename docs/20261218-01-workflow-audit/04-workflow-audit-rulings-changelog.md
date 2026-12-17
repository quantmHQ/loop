# Workflow audit rulings flight

Rec 4's rulings recorded and the surface aligned, scoped to `.agents/quantm/workflows/` — the src seed untouched.

## What changed

`okf/distill` is the one distill way, whole: lens-guarded charter, seven steps — read, draft, filter, write, lint, audit, output — and both Index Delta contract shapes, loaded by `lens: domain` or `lens: concept`. The near-duplicate routines `okf/concepts` and `okf/domains` retire from the installed surface; they repeated the distill steps minus lint. The compiler's `compile` and `reroute` pages spawn `distill` with the lens; no spawn site names the retired routines. The `okf` roster drops to `classify`, `compiler`, `distill`, `indexer`, `lint`, `specs`.

The rulings land in the record as `03-workflow-audit-rulings.md` with a stages line and index row: no consolidation of the two page kinds — concepts and domains stay; each is a distill way through the lens form; `lab` internal-only, no control-grammar migration; `okf/lint` JIT by design, the latency finding closed.

Engine check: `okf/distill` loads with the lens param, bounces a lensless leap, and both lenses serve; `okf/compiler` loads; `okf/concepts` and `okf/domains` return not_found.

## What it costs

Nothing on the product surface spawns the retired routines and nothing needed to: distill's lens form covers both page kinds with one workflow, and lint — which the separate routines lacked — stays in the loop. The seed still carries all three routines; see decisions.

## Decisions

- **The lens form is the repair, not the retirement of distill.** The first pass read ruling 1 as retiring `okf/distill` and keeping the two routines. The correction: the ruling's "concepts and domains" are the wiki's two page kinds, and "each is a distill way (the lens form)" names the param-loaded branches of the one workflow. The compiler's audit-time charter — `spawn distill with lens: domain`, `lens: concept` — was the working process; the split into two near-duplicate routines was the regression. Fixed by restoring distill whole, retargeting the compiler's spawn pages, and retiring the duplicates.
- **Lint follows the lens form, not this flight.** The correction names the pattern's reach — lint with lens params should also lint. Restructuring `okf/lint` is its own flight: ruling 3 closed it as fine as-is for JIT form, and this flight changes no lint files.
- **No loopback, no seed deletion.** Mid-flight correction: the landing sequence dropped the seed fold. Loopback is upsert-only and cannot express deletions, so the fold is deferred whole: the seed keeps `distill`, `concepts`, and `domains`, a dev sync down from the seed can reinstall the retired routines into `.agents`, and the roster lines in `AGENTS.md` and `apps/loop/README.md` stay pre-ruling. All of it closes with the fold flight that removes the retired seed folders.
