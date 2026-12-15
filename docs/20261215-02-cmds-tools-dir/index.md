# ADR-20261215-02: Cmds Tools Dir

Workflows resolve from installed homes only — the package becomes the install seed, materializing commands, probes, tools, and refine as owned, editable artifacts.
Stages: 01 Install First Design

| Document                                                       | Summary                                                                                                                                                                                                       |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-install-first-design.md](01-install-first-design.md)       | Workflows resolve from installed homes only (stage 01) — `--install` materializes commands, probes, and `_cmds/` with tokens baked to absolute paths; unmatched tokens fail install loudly.                   |
| [02-install-first-changelog.md](02-install-first-changelog.md) | Stage 01 landed — `installed()` retires the seed from scan and the cmds/probes chains; `--install` copies the workflows tree as-is with skill-folder conflict rules; the dev sync materializes the repo copy. |
