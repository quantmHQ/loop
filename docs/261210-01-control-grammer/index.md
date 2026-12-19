# ADR-261210-01: Control Grammer

Delivers the initial draft of Control Grammer — the flywheel's step, cycle, and condition vocabulary with fixed lever semantics and nesting bounds.
Stages: spec

| Document                 | Summary                                                                                                                                                                                                                 |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-spec.md](01-spec.md) | The flywheel's control grammar — `step` loads its named instruction and discards its body, `cycle` repeats under `each`/`until` and never nests in a cycle, `condition` guards or selects by checkable statement.       |
