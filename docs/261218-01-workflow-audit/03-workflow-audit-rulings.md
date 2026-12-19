# Workflow Audit: Rulings

Rec 4's product decisions, ruled. The rulings, verbatim:

1. `okf/concepts` and `okf/domains` are two different things — no consolidation. Both stay; each is a distill way (the lens form).
2. `lab` is just a quick tester to play with the engine — internal-only, no control-grammar migration.
3. `okf/lint` is fine as-is — JIT is the required form; the latency finding closes as by-design.
4. The seed is a release decision and rests with the product owner.

## Reading

Ruling 1 speaks of the wiki's page kinds, not of routines. Concept pages and domain pages are distinct artifacts; neither absorbs the other. Each kind is produced by a distill way: the lens form of `okf/distill`, one workflow whose charter, forbidden rules, and Index Delta contract load by the `lens` param — `domain` or `concept`.

Ruling 2 keeps `lab` internal-only: a quick tester for the engine, in plain prose, with no control-grammar migration.

Ruling 3 keeps `okf/lint` just-in-time: each checklist loads per check, and the audit's latency finding closes as by-design. The lens form reaches lint when lint work next opens.

Ruling 4 keeps seed changes out of workflow flights: folding the seed is a release decision and rests with the product owner.

## Workflow changes are repo-local

Workflows change at repo local — the installed surface under `.agents/quantm/workflows/` — never in the seed. The engine serves repo local, so a changed workflow mock runs during testing, and its behavior can later run through the eval workflow. Running the eval workflow is not `lean/code`'s job; its verification stops at the engine load check. Loopback is never run by agents.

## Surface

| Routine                       | State                                                                                                                                                           |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `okf/distill`                 | The one distill way — lens-guarded charter, steps `read`, `draft`, `filter`, `write`, `lint`, `audit`, `output`, both Index Delta shapes                        |
| `okf/concepts`, `okf/domains` | Retired — they repeated distill's steps minus `lint`                                                                                                            |
| `okf/compiler`                | `compile` fans out `distill on <folder> lens: domain` per leaf path and `lens: concept` per concept; `reroute` spawns the lens the target's index section names |
| `okf/lint`, `lab`             | Unchanged                                                                                                                                                       |

Engine state: `okf/distill` serves both lenses and bounces a lensless leap to the reload instruction; `okf/concepts` and `okf/domains` return not_found. The `okf` roster: `classify`, `compiler`, `distill`, `indexer`, `lint`, `specs`.

## Seed

The src seed still carries `okf/distill`, `okf/concepts`, and `okf/domains`. Loopback is never run by agents; folding the seed is a release decision and rests with the product owner.
