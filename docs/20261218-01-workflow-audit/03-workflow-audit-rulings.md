# Workflow audit rulings applied

Rec 4's three product decisions, ruled and closed. The rulings, verbatim:

1. `okf/concepts` and `okf/domains` are two different things — no consolidation. Both stay; each is a distill way (the lens form).
2. `lab` is just a quick tester to play with the engine — internal-only, no control-grammar migration.
3. `okf/lint` is fine as-is — JIT is the required form; the latency finding closes as by-design.

## What the rulings mean

Ruling 1 speaks of the wiki's two page kinds, not of routines: concept pages and domain pages are two different things, and neither absorbs the other — both stay. Each kind is a distill way through the lens form: the one `okf/distill` workflow, whose charter, forbidden rules, and Index Delta contract load by `lens: domain` or `lens: concept`. One workflow that branches on params is the form; two near-duplicate routines that repeat the steps are the regression.

Rulings 2 and 3 change no files: `lab` stays a plain-prose internal loop, and `okf/lint` keeps its eight JIT checks — the audit's latency finding for that loop was already declined in the repair flight and now closes as by-design. The lens form is the pattern for page-kind-specific work; lint takes lens params when lint work next opens.

## What changed

The near-duplicate routines retire from the installed surface: `okf/concepts` (charter plus four step pages) and `okf/domains` (charter plus three step pages) are deleted — they repeated distill's read, draft, filter, and write steps and the domain audit, minus lint. `okf/distill` stays, whole: lens-guarded charter, seven steps, both contract shapes.

The compiler spawns the lens form: `compile` fans out `distill on <folder> lens: domain` per leaf path and `distill on <folder> lens: concept` per concept; `reroute` spawns the distill workflow with the lens the target's index section names. No spawn site names the retired routines.

Engine check after the change: `okf/distill` loads with a lens param and bounces a lensless leap to the reload instruction; both lenses serve; `okf/compiler` loads; `okf/concepts` and `okf/domains` return not_found.

## What it costs

The src seed still carries all three routines: loopback is upsert-only — it cannot express deletions — and no fold ran this flight. Until a fold removes the retired folders there, a dev sync down from the seed can reinstall `okf/concepts` and `okf/domains` into `.agents`. The routine rosters in `AGENTS.md` and `apps/loop/README.md` still name the pre-ruling shape; they close with that same fold.
