# Worked example — okf/compiler, priced as a prompt budget

The proposal applied end to end to one live workflow.
Read in this order:

| File                       | What it shows                                                                                                        |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `okf/compiler/charter.qtm` | The whole workflow in the proposed format: frame blocks, one `flow`, all nine step bodies in one file, probes inline |
| `renders/charter.md`       | What `leap({ name: 'okf', routine: 'compiler' })` returns — the compiled charter prompt                              |
| `renders/step-compile.md`  | What the `compile` step leap returns — the just-in-time payload, facts interpolated                                  |
| `renders/hover-compile.md` | What hovering `step compile` in the flow shows — the composed prompt, no other file opened                           |
| `testing.md`               | The probes render, how `core/eval` flies them, what a probe costs, and the loopback gate                             |

The probe requests in `charter.qtm` name illustrative record folder slugs; only `docs/261210-01-control-grammer` exists.
The source workflow has no probes today — the probes are the study's addition, demonstrating the testing story the prior studies never explored.
