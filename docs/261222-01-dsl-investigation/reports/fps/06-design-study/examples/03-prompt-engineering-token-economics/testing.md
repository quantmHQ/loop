# How `okf/compiler` is tested

The testing story has three parts: the probes live in `charter.qtm` beside the flow they test, `core/eval` flies them, and the `expect` lines turn each flight from a benchmark into a test.
Today the corpus splits this across `probes.yaml` (transport) and nothing else — `okf/compiler` has no probes at all; only `lean/code` carries two.
The worked example adds the three probes shown in `charter.qtm`; their record folder slugs are illustrative, not committed fixtures.

## The probes render

`leap({ probes: { name: 'okf', routine: 'compiler' } })` returns the probe list in the existing `name: request` line format, with each `expect` on its own indented line:

```text
single-root: compile the record folder docs/261210-01-control-grammer
  expect: one root domain page created or updated, one log entry, index refreshed, zero halted pages
nested-domains: compile the record folder docs/261211-04-cache-eviction
  expect: one page per leaf path, hubs link <slug>/index.md, subsystems link <slug>.md, zero unresolved flags
removed-routing: compile the record folder docs/261214-02-deprecate-flags
  expect: removed.md drained and deleted, every slug re-routed, each flag landed or reported unresolved
```

The flight itself never sees this list.
`core/eval` is forbidden from letting a flight see its probes or its record; the probe list is the parent's instrument, not the flight's input.

## The flight harness

`core/eval` (kind `inline`) flies the loop named in the request, one flight per probe:

1. `validate` — confirms the loop exists and, with no request given, fetches the probe list via the probes render above; `no_probes` stops the run.
2. `fly` — launches `flywheel` with the loop name and the request unchanged, keeping the session it returns. The flight is a fresh paid session: cockpit reference, charter render, then just-in-time steps. That is the bill the charter itself already states.
3. `evaluate` — reads the harness record for the flight: time, tokens, tool calls, per-step breakdown. The `expect` lines are the checkable statements here; each item either holds in the record or it does not, so quality judgment stops being improvised.
4. `report` — the per-step metrics table, the flags beside the steps they apply to, and a baseline note when no earlier record exists for this loop, harness, and model combination.

The `evaluate` step's commands ride the same one-file locality in the proposed format — inside the step, not in a sibling `cmds.toml`:

```qtm
step evaluate {
  cmds {
    ledger = "opencode session export <session>"
    jq = "jq <args>"
  }

  ...body...
}
```

Script-backed commands keep the engine's existing wiring: the script stays a file in `_cmds/`, the block points at it, and engine facts interpolate the same way. `okf/lint`'s mechanical linter in the proposed format:

```qtm
step net-state {
  cmds {
    lint = { command = "python3", script = "_cmds/mechanical.py", args = ["--wiki", "{{ okf }}", "--changed"] }
  }
}
```

## What a probe costs

Each probe is one full flight: a fresh agent session carrying the fixed budget (cockpit reference, tool descriptions), the charter render, and only the steps the request actually flies.
Three probes ≈ three sessions; the `expect` lines are what make those sessions a regression gate rather than a cost report.
Price discipline follows: few probes, each flying a representative path through the flow — one per distinct control shape (linear, cycle-bounded, condition-branched), not one per step.

## The loopback gate

The repository's working agreement already requires it: loopback never runs before an eval, and an eval is sanctioned by a human.
In-file probes make that gate cheap to state and cheap to check:

- promotion of a live workflow to the seed requires a probe flight record for the changed workflow;
- the probe set lives beside the flow, so a flow edit that invalidates a probe is a same-file review, not a cross-file archaeology dig;
- the eval report's baseline note gives promotion a before/after comparison anchored in tokens and time.

## What this study does not claim

The `expect` lines are prose checkable by the evaluating agent, not assertions executed by the engine.
That is the honest scope for a system whose subjects are agent sessions; machine-checkable assertions would need the eval harness to parse artifacts, which is a different study.
