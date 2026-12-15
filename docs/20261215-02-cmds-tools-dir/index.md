# ADR-20261215-02: Cmds Tools Dir

Workflows resolve from installed homes only — the package becomes the install seed, materializing commands, probes, tools, and refine as owned, editable artifacts.
Stages: 01 Install First Design

| Document                                                 | Summary                                                                                                                                                                                     |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-install-first-design.md](01-install-first-design.md) | Workflows resolve from installed homes only (stage 01) — `--install` materializes commands, probes, and `_cmds/` with tokens baked to absolute paths; unmatched tokens fail install loudly. |
