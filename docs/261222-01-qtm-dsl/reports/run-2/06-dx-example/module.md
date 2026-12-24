# the module in the installed tree

A module resolves from the installed homes, project winning: `{project}/.agents/quantm/workflows` then `~/.agents/quantm/workflows`. The module's path is its launch identity — `workflows/review.qtm` and `workflows/review/*.qtm` both answer to `review`.

```text
.agents/quantm/workflows/review/
├── review.qtm          the module — or flow.qtm, base.qtm, triage.qtm, audit.qtm, the directory form
├── cmds.toml           optional — step command aliases; [{step}.{alias}] keys resolve against the symbol table
├── probes.yaml         optional — saved probe requests; engine-invisible by extension
├── config.toml         optional — module config
├── _cmds/              optional — owned scripts; filenames resolve read-time, absolute
└── _probes/            optional — eval suite and fixtures; invisible by prefix
```

Rules that carry over unchanged from the sources:

- Siblings stay engine-invisible: `walk()` indexes `.qtm`, `.md`, `.njk`; `probes.yaml`, `cmds.toml`, `config.toml` are no entry — not scanned, not ranked, not at-leapable. The `_` prefix keeps `_probes/` and `_cmds/` out the same way.
- `cmds.toml` step keys are diagnostics input, not a second grammar: `qtm check` resolves `[{step}.{alias}]` keys against the flat symbol table and warns on steps that do not exist (QTM405). Renames do not edit the file; the warning is the contract.
- Probe coverage addresses symbols, not orders: `covers: [cycle.audit-files, condition.unreadable]` survives reorderings that would rot order-based addresses.
- Compilation happens at read time — the cmds resolution pattern. No compiled charter is committed; git is the only undo.
- The `review.qtm` and `review/` forms in this example directory are alternatives, not a real tree: one module, one form. Shown side by side only to demonstrate the identity.
