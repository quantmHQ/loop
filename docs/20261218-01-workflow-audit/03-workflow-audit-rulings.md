# Workflow audit rulings applied

Rec 4's three product decisions, ruled and closed. The rulings, verbatim:

1. `okf/concepts` and `okf/domains` are two different things — no consolidation. Both stay; each is a distill way (the lens form).
2. `lab` is just a quick tester to play with the engine — internal-only, no control-grammar migration.
3. `okf/lint` is fine as-is — JIT is the required form; the latency finding closes as by-design.

## What changed

`okf/distill` — the consolidation candidate ruling 1 rejects — is retired from the installed surface: its charter and seven step pages are deleted. The lens form lives on as the two distill ways the ruling keeps: `okf/domains` (domain lens), `okf/concepts` (concept lens). Nothing called the routine: `okf/compiler`'s `compile` and `reroute` steps spawn `domains`/`concepts`, which ruling 1 sanctions, and no other workflow, cmds, or probes file referenced it.

Rulings 2 and 3 change no files: `lab` stays a plain-prose internal loop, and `okf/lint` keeps its eight JIT checks — the audit's latency finding for that loop was already declined in the repair flight and now closes as by-design.

Engine check after the change: `okf/concepts`, `okf/domains`, and `okf/compiler` load through the engine; a `leap` of `okf/distill` returns not_found.

## What it costs

The src seed still carries `okf/distill`: loopback is upsert-only — it cannot express deletions — and no fold ran this flight. Until a fold removes the folder there, a dev sync down from the seed can reinstall the routine into `.agents`. The routine rosters in `AGENTS.md` and `apps/loop/README.md` still name `distill`; they close with that same fold.
