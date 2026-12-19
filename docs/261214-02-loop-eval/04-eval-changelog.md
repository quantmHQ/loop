---
title: 'core/eval changelog'
description: 'core/eval lands as a loop — subagent flights, declared measurement commands, checklist evaluation; lean/code exits only on grounded claims'
---

# core/eval changelog

## Summary

`core/eval` lands as a loop: it flies a named workflow once on a request and reports what the flight cost. The flight is a subagent — the loop under evaluation runs in its own context inside the current harness, entered with the request verbatim, whatever its `kind`. Measurement commands live in `cmds.toml` beside the eval charter; evaluation reads the harness's own session record against a checklist floor with an open ceiling. `lean/code` gains a grounded early exit for already-satisfied requests and a test guard decidable at plan time. First flight: a hello-world shakedown produced the per-step ledger and both corrections below.

## The loop

```xml
<workflow>
  <step name="validate" order="1"/>
  <condition order="2">
    <when guard="a request is given">
      <step name="fly" order="1"/>
    </when>
    <default>
      <cycle
        name="probes"
        order="1"
        each="every saved probe of the loop under evaluation"
        carry="the ledgers collected so far"
      >
        <step name="fly" order="1"/>
      </cycle>
    </default>
  </condition>
  <step name="evaluate" order="3"/>
  <step name="report" order="4"/>
</workflow>
```

Charter forbidden: never work the loop's steps here; never alter a request; never judge a flight; never let a flight see its probes or its record; never launch a flight before the bill is stated; never answer from outside the record.

## The flight

`fly.md`: launch `flywheel` with the loop name and the request unchanged; keep the session it returns. The flight is a subagent whether the target loop is `inline` or `agent`.

## The measurement

`cmds.toml` beside the eval charter carries two primitives:

```toml
[evaluate]
ledger = "opencode session export <session>"
jq = "jq <args>"
```

`evaluate.md` is a checklist — floor on every flight: user request as written, the initial prompt the flight started with, provider + model + effort, time taken, total token consumption with breakdown; per step: time taken, prompt breakdown, tool calls. Ceiling open: "anything else that helps evaluate and improve the instructions." `report.md` states the numbers beside the loop's own step names; no earlier record for the loop, harness, and model closes with "baseline recorded".

## Pages

| Page                          | Content                                                        |
| ----------------------------- | -------------------------------------------------------------- |
| `core/eval/charter.md`        | identity, forbidden, mission, workflow block                   |
| `core/eval/steps/validate.md` | loop confirmed, request in hand or probes carried, bill stated |
| `core/eval/steps/fly.md`      | subagent launch, session kept                                  |
| `core/eval/steps/evaluate.md` | checklist floor, method: gather → check → more                 |
| `core/eval/steps/report.md`   | answers beside step names, baseline close                      |
| `core/eval/cmds.toml`         | `[evaluate]` `ledger`, `jq`                                    |

## lean/code refine

```xml
<condition guard="the plan keeps what the codebase already has and that satisfies the request" order="5">
  <step name="verify" order="1" inline="true" halt="the request is already satisfied">Verify it the way its user would — run it, read it. Report what was already true and how it verified.</step>
</condition>
```

The exit stands on grounding: the branch flies after the ground cycle, and the guard is a grounded claim, not a survey's guess. The test guard reads "…or a whole new file — an empty diff needs no test", decidable at plan time. Subsequent orders renumbered around both.

## First flight

`lean/code` on "write a hello world program": 92 s, 8 steps flown, per-step ledger with agonizing flags, two soft failures. Both fed the refine above: the full chain flew on an already-satisfied request, and ~2,100 reasoning tokens went to resolving the test guard's two readings. The flight measured a zero diff — the `write` baseline is still unrecorded; the next flight runs against a clean ref.

## Open

- The probes resolver: `leap({ probes: { name, routine? } })` — validate calls it; the engine schema doesn't carry it yet.
- `lean/code`'s `probes.toml` seed — saved requests, same ship/modify contract as cmds.
- Rebuild and harness restart before the next flight; the served bundle predates this landing.
