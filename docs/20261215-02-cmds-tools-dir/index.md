# ADR-20261215-02: Cmds Tools Dir

Workflows resolve from installed homes only — the package becomes the install seed, materializing commands, probes, tools, and refine as owned, editable artifacts.
Stages: 01 Install First Design · 03 Cmds Tables Design

| Document                                                       | Summary                                                                                                                                                                                                       |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-install-first-design.md](01-install-first-design.md)       | Workflows resolve from installed homes only (stage 01) — `--install` materializes commands, probes, and `_cmds/` with tokens baked to absolute paths; unmatched tokens fail install loudly.                   |
| [02-install-first-changelog.md](02-install-first-changelog.md) | Stage 01 landed — `installed()` retires the seed from scan and the cmds/probes chains; `--install` copies the workflows tree as-is with skill-folder conflict rules; the dev sync materializes the repo copy. |
| [03-cmds-tables-design.md](03-cmds-tables-design.md)           | Stage 03 — step tables gain a table shape: `command`, `filename` (resolved to the real `_cmds/` path at read time), `args` as hints the flying LLM resolves; the resolver warns and never drops.              |
| [04-cmds-config-paths-design.md](04-cmds-config-paths-design.md) | Stage 03 post-landing amendment — the engine resolves `{okf}`/`{adrs}` in commands from the config paths it already passes to pages; `mechanical.py` takes `--wiki` and learns the `docs/` ADR-link shape.    |
| [05-cmds-tables-changelog.md](05-cmds-tables-changelog.md)     | Stages 03/04 landed — table-shaped cmds entries, engine-resolved `_cmds/` paths and config paths, args as hints; the mechanical lint ported and bound to `net-state`; loopback folds edits back to source.     |
| [06-dev-sync-retrospective.md](06-dev-sync-retrospective.md)   | Retrospective — the workflows down-sync landed despite the ask; skills render down, workflows ship up on command; two failures require investigation: `adrs/from-context` handoff fidelity, `lean/code` scope discipline. |
| [07-dev-sync-reversal-changelog.md](07-dev-sync-reversal-changelog.md) | The dev-sync reversal executed — `dx/opencode.ts` carries the rendered skills and the flywheel agent only; `loopback` is the sole writer of the installed workflows.                                                      |
