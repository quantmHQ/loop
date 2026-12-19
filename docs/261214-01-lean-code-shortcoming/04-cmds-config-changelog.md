---
title: Lean Code Shortcoming Changelog
description: The test gate classifies deterministic and eval flights; step commands live in cmds.toml and resolve across roots
---

# Lean Code Shortcoming Changelog

## Summary

`lean/code` closes its test-gate gap and gains a command surface. The charter's test guard now fires on a whole new script or app, a `classify` step routes one-test by kind, and the one-test page carries three branches — eval flight, deterministic commands, and the original text as default. Step commands moved out of pages into `cmds.toml` files resolved across roots; lean/code ships a default and adopting repos override it. Shipped in `@quantm.io/loop@0.0.14` (refine) and `@quantm.io/loop@0.0.15` (cmds).

## Test gate

```xml
<condition guard="the change adds new logic with a branch, a loop, a parser, money, or security, or a whole new script or app — a trivial change needs no test" order="6">
  <step name="classify" order="1" inline="true">Classify the change: a deterministic system or an eval flight. Load one-test with `params: { kind: 'deterministic' | 'eval' }`.</step>
  <step name="one-test" order="2"/>
</condition>
```

Forbidden reads "Never close a change that adds non-trivial logic without its kind of test." `stop-skip` stays a halt.

## Pages

| Page                | Change                                                                                                                                       |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `charter.md`        | Test guard widened; `classify` inline step precedes `one-test` with `params.kind`; forbidden reads "its kind of test".                       |
| `steps/ladder.md`   | Rung 1: "A vague request: the smallest version that does the core job."                                                                      |
| `steps/one-test.md` | Jinja on `kind` — eval: the flight is the test; deterministic: commands via cmds; else: the original text, unchanged.                        |
| `steps/write.md`    | Shortcut step carries the form: `shortcut: <limit>, <when to upgrade>`.                                                                      |
| `steps/report.md`   | The last line names what was built and left; a smaller or fuller build existed, what it would have contained; what was skipped and the risk. |

## cmds

`leap({ cmds: { name, routine?, step } })` returns one step's commands — `project[step] ?? machine[step] ?? bundled[step] ?? []`; the first root declaring the step wins, no merge. The return is flattened `command-name: command` lines, only the requested step's table. Absence returns `no_commands` — success, no `isError`. A malformed root warns and is skipped. The resolver carries no purpose vocabulary.

lean/code ships its default beside the charter:

```toml
[one-test]
pass = "pnpm exec nx test loop"
typecheck = "pnpm exec nx run-many -t build"
```

An adopting repo overrides it at `.agents/quantm/workflows/lean/code/cmds.toml` — the next flight runs theirs; no page is edited. `_os/weapons.njk` carries one line: `cmds` — "The step's power-ups — commands. The step tells you when it needs them." No call syntax ships in the OS; the MCP schema's `.describe()` fields carry the form.
