# Workflow Audit: Rulings Changelog

The rulings applied to the installed workflows, scoped to `.agents/quantm/workflows/` — the src seed untouched.

## What changed

- `okf/distill` is the one distill way: lens-guarded charter, steps `read`, `draft`, `filter`, `write`, `lint`, `audit`, `output`, both Index Delta shapes, loaded by `lens: domain` or `lens: concept`.
- `okf/concepts` and `okf/domains` are retired from the installed surface.
- `okf/compiler` spawns `distill` with the lens in `compile` and `reroute`; no spawn site names the retired routines.
- The `okf` roster drops to `classify`, `compiler`, `distill`, `indexer`, `lint`, `specs`.
- The rulings and their reading land in `03-workflow-audit-rulings.md`, with the record index updated.

## What it costs

The seed carries all three routines: folding is a release decision that rests with the product owner, and until it lands a dev sync down from the seed can reinstall `okf/concepts` and `okf/domains` into `.agents`. The rosters in `AGENTS.md` and `apps/loop/README.md` predate the rulings and close with that release.

## Decisions

- One distill workflow with lens params replaces the two routines: they repeated `read`, `draft`, `filter`, `write`, and the domain audit, minus `lint`.
- `okf/lint` keeps its eight just-in-time checks per ruling 3; the lens form reaches lint in a future lint flight.
- `lab` keeps its plain-prose charter per ruling 2.
- Workflows change at repo local only: the engine serves the installed surface, so changed workflows mock run during testing and their behavior can later run through the eval workflow — which is not `lean/code`'s job.
- The seed is a release decision and rests with the product owner.
