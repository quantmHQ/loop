# ADR-261214-02: Loop Eval

Evaluates loops end to end: flight-invisible probe suites, deterministic flight measurement with per-step ledgers, judgment by comparison — never thresholds — landed as the core/eval loop and the leap({probes}) resolver with lean/code's probe seed.
Stages: Design Run 1 → Design Run 2 → Design Run 3 → Core Eval (executed 04) → Probes (executed 05)

| Document                                         | Summary                                                                                                                                                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [01-design-run-1.md](01-design-run-1.md)         | Flight-invisible `_probes/` with declarative oracles beside the charter, a deterministic runner plus an evaluator, and baseline-delta comparison instead of thresholds.                          |
| [02-design-run-2.md](02-design-run-2.md)         | Probes invisible by extension, worktree isolation at pinned refs, leap segments with context slope, comparability keys, and n≥3 deltas (n=1 smoke).                                              |
| [03-design-run-3.md](03-design-run-3.md)         | Rubric pages and fixtures in `_probes/`, a per-step ledger from leap traces, judge scores backed by quoted evidence, and a noise floor per key.                                                  |
| [04-eval-changelog.md](04-eval-changelog.md)     | `core/eval` lands as a loop — subagent flights, `cmds.toml` measurement commands, checklist evaluation; lean/code gains a grounded verify exit and a plan-time test guard.                       |
| [05-probes-changelog.md](05-probes-changelog.md) | The `leap({probes})` resolver and lean/code's probes.yaml seed land; probes stay flight-invisible by extension, toml outranks yaml, and the saved-probe eval cycle has not flown yet.            |
