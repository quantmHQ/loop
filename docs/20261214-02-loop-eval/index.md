# ADR-20261214-02: Loop Eval

Evaluates loops end to end: flight-invisible probe suites, deterministic flight measurement with per-step ledgers, judgment by comparison — never thresholds — landed as the core/eval loop and the leap({probes}) resolver with lean/code's probe seed.
Stages: Design Run 1 → Design Run 2 → Design Run 3 → Core Eval (executed 04) → Probes (executed 05)

| Document                                         | Summary                                                                                                                                                                                                    |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-design-run-1.md](01-design-run-1.md)         | Design Run 1 — flight-invisible `_probes/` with declarative oracles beside the charter; deterministic runner plus evaluator; no thresholds — baseline recorded, deltas paired.                             |
| [02-design-run-2.md](02-design-run-2.md)         | Design Run 2 — probes.json invisible by extension, worktree isolation at pinned refs, leap segments with context slope, comparability keys, n≥3 deltas (n=1 smoke).                                        |
| [03-design-run-3.md](03-design-run-3.md)         | Design Run 3 — `_probes/` rubric pages and fixtures, step ledger from leap traces (frontier flags read-ahead and skipped), judge scores with quoted evidence, noise floor per key.                         |
| [04-eval-changelog.md](04-eval-changelog.md)     | Executed 04 — `core/eval` lands as a loop: subagent flights, cmds.toml measurement commands, checklist evaluation; lean/code gains a grounded verify exit and plan-time test guard; first flight recorded. |
| [05-probes-changelog.md](05-probes-changelog.md) | Executed 05 — `leap({probes})` resolver and lean/code probes.yaml seed land; probes flight-invisible by extension (no `_` prefix); toml outranks yaml; saved-probe eval cycle not yet flown.               |
