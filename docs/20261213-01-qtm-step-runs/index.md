# ADR-20261213-01: Qtm Step Runs

qtm lands every request on an address and runs it with its engine context — step requests load charter-then-step, loop requests fly inline or dispatch flywheel by `kind` — with `bootstrap` at `core/workflow` as an engine-silent path move.
Stages: skill lane routing → core/workflow path move

| Document                         | Summary                                                                                                                                                                             |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-proposal.md](01-proposal.md) | qtm step requests load charter-then-step — a step never loads alone; loop requests fly `inline` or dispatch flywheel by `kind`; `bootstrap` moves to `core/workflow` engine-silent. |
