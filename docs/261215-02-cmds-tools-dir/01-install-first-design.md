---
title: '`_cmds` and installed workflows'
description: 'Workflows resolve from installed homes only; --install copies them there; cmds ship with the workflows that need them'
---

# `_cmds` and installed workflows

Workflows resolve from two roots only: `{project}/.agents/quantm/workflows` and `~/.agents/quantm/workflows`, project winning. The workflows shipped in the package are the install source, never a runtime root: until `--install {harness}` runs, there are no workflows. Install copies the tree as-is, so `cmds.toml`, `probes.yaml`, and `_cmds/` ship beside the pages that need them.

## Problems

### Tools have no home

A workflow that needs a real script points out-of-band or the flight improvises. Paths promised, never materialized.

### The packaged runtime home is hostile

Pages served from an npm cache carry hashed absolute paths, sandbox distrust, and no permission story. Install-only ends it: packaged paths are read by the installer, never resolved at runtime.

### Shipped content is release-gated

Commands, probes, and pages ship inside the package; nothing materializes them for editing.

## The design

`--install {harness}` copies the package's workflows to the installed root, as-is: global (`~/.agents/quantm/`) by default, `--project` for the project root (`.agents/quantm/`).

## Settled

- Workflow lookup is only `~/.agents/quantm/workflows` or `{project}/.agents/quantm/workflows`.
- Bundled workflows install via `--install {harness}`, copied as-is.
- `cmds.toml`, `probes.yaml`, and `_cmds/` ship beside the workflows that need them.
- Updates are re-install. The package is 0.0.x and the shipped workflows are alpha; overriding or updating installed workflows is out of scope and a separate track.
- A marketplace of workflows is feedback for later; install-as-delivery is the start.
