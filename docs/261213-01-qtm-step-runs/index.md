# ADR-261213-01: Qtm Step Runs

qtm lands every request on an address and runs it with its engine context — step requests load charter-then-step, loop requests fly inline or dispatch flywheel by `kind` — with `bootstrap` at `core/workflow` as an engine-silent path move.
Stages: skill lane routing → core/workflow path move

| Document                         | Summary                                                                                                                                                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-proposal.md](01-proposal.md) | A `qtm` step request loads charter-then-step, never the step alone; a loop request flies inline or dispatches flywheel by `kind`; `bootstrap` moves to `core/workflow` without touching the engine.           |
