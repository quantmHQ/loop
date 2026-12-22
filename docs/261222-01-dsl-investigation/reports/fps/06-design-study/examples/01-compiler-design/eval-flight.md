# How okf/compiler Is Tested

The workflow's tests are the four `probe` blocks in `compiler.qtm`. The harness that flies them is `core/eval` — unchanged in shape, richer in inputs. This file walks one evaluation run.

## The harness enters

`core/eval` is requested with the loop under evaluation: "evaluate okf/compiler". Its own flow runs:

```text
validate → (a request given? fly it once : cycle over every saved probe, fly each) → evaluate → report
```

- `validate` — confirms the loop resolves and states the bill first: four probes means four fresh paid sessions. No probe launches before the bill is stated.
- `fly` — launches one fresh `flywheel` session per probe with the request verbatim, keeping the session each returns. The flight never sees its probes; the probe's request is the only thing that crosses the boundary.
- `evaluate` — reads what the harness kept for each flight, walks its checklist, and judges each probe's expects against the record.
- `report` — the verdict.

## The evaluate step, in the proposed format

`core/eval`'s commands are step-scoped today (`cmds.toml` with an `[evaluate]` table). In the proposed format they live inside the step that uses them — `leap {cmds}` resolves from the same file, and the step render carries them without a second round trip:

```text
step evaluate {
  cmds {
    ledger = "opencode session export <session>"
    jq = "jq <args>"
  }

  <frame>
  The run has completed, and the report is ready for your review. Your job is to help us improve the next run.
  </frame>

  <commands>
  Below — the step's commands, rendered into the step render by the engine.
  </commands>

  <checklist>
  - [ ] Workflow: the request as written; the initial prompt; provider, model, effort; time; total tokens with breakdown
  - [ ] Steps: time, prompt breakdown, tool calls
  - [ ] Probe expects: one verdict per statement, judged from the record
  - [ ] Anything else the session shows that helps evaluate the instructions
  </checklist>
  ...
}
```

The `<commands>` marker the agent discipline needed — "leap({cmds: …}) for the step's commands" — disappears: the engine knows the step declares commands and appends them. One leap per step, body and power-ups together.

## Judging a probe

Expects are checkable statements, not expressions — the same invariant the flow grammar holds. The judge reads the flight's record: the session ledger (via the `ledger` and `jq` commands), the artifacts the flight wrote, and the final report it emitted. For `clean-folder`:

| Expect                                                                  | Ground truth the judge reads              |
| ----------------------------------------------------------------------- | ----------------------------------------- |
| the report's outcome names the folder as compiled                       | the flight's emitted report, verbatim     |
| halted pages is none                                                    | the report's halted-pages line            |
| the compilation log carries one new entry for the folder                | `.okfs/log.md` before vs after the flight |
| the wiki index keeps every untouched node and applies this run's deltas | `.okfs/index.md` before vs after          |

A cost checklist without an oracle measures whether the flight was cheap; an oracle without the checklist measures whether it was lucky. The harness keeps both.

## One report, excerpted

```markdown
## okf/compiler — 4 flights

### clean-folder — pass

- time: 14m 02s · tokens: 412k (input 388k / output 24k) · cost: $2.41
- steps: classify 40s · compile 5m 11s · reroute 1m 22s · settle 3 rounds 4m 10s
  · aggregate 55s · index 48s · curator 31s · log 12s · report 1m 23s
- agonized: compile — 3 re-reads of the classification contract before the fan-out
- expects: 4/4 — log verified by diff; index verified by diff
- baseline: prior run at 15m 30s / 430k tokens

### halted-page — pass

- settle overflow fired at limit 3 as designed; the page carries its findings verbatim
- expects: 3/3

### removed-routing — fail

- expect failed: "removed.md is deleted by the end of the run"
- the flight routed both headings but never deleted the file — step `compile`'s
  ledger-drain instruction lost against the fan-out's length
- expects: 2/3

### no-adr — pass

- the quiet path: nothing written, report states it plainly
- expects: 2/2

## Observations

- compile's fan-out is the cost center and the drift center — the removed.md miss
  and the 388k input tokens share a cause: the step carries four concerns
  (flatten, spawn, removed, discovery) in one body.
```

The failing expect is the design's payoff: a statement the compiler cannot check — a behavior, not a structure — caught by a paid flight instead of a production run. `removed-routing` costs one session; the same miss in production costs a stale `removed.md` that silently reroutes the next compile.

## The loop this closes

- Workflow and tests version together in one file — the manifest cannot describe a workflow that no longer exists.
- The eval is the migration gate: porting a routine to `.qtm` is sanctioned by flying its probes, the same discipline loopback already demands.
- The bill is stated before anything launches, because the manifest leads with the count.
