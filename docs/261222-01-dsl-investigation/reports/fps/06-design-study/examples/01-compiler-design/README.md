# Worked Example: okf/compiler in the Proposed Format

The workflow as it exists today — `charter.njk` plus six `steps/*.njk` files — compiled into the single-file `.qtm` grammar proposed by [01-compiler-design.md](../../01-compiler-design.md). The renders are what the engine would deliver; the eval flight is how the workflow is tested.

## Files

| File                      | What it is                                                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------------- |
| `compiler.qtm`            | the whole workflow: frame, params, flow, probes — one file, was seven                          |
| `renders/charter-gate.md` | the engine-generated missing-param failure on a paramless entry                                |
| `renders/charter.md`      | the charter render: frame, generated params table, generated flow map — no step bodies         |
| `renders/step-compile.md` | a step render at the top level, frame re-delivered, `{{ folder }}` and `{{ okf }}` substituted |
| `renders/step-route.md`   | a step render inside the settle cycle, cycle contract re-delivered                             |
| `renders/probes.md`       | the probe manifest for the eval harness                                                        |
| `eval-flight.md`          | how `core/eval` flies the four probes and judges the expects                                   |

## Reading order

`compiler.qtm` first — the author's view. Then `renders/` in leap order: gate, charter, a step, a cycle step. Then `eval-flight.md`.

## Deltas from the current source

The port is faithful; four authored deltas exist, and they are the grammar's additions:

- `param folder … required` — formalizes what the charter carried as prose ("The work item is the record folder path"); produces the generated gate and the params table.
- `brief` on every step — new authoring duty; generates the flow map and the per-step search entries.
- `condition guard` / `condition select` replace the shape-only distinction between the two condition forms.
- The four `probe` blocks are new — the workflow had no probes; the branches they cover (clean path, removed routing, settle overflow, the quiet no-ADR path) come from the existing step bodies.

Mechanical deltas: `<folder>` placeholders became `{{ folder }}` where they denote the declared work item; `order` and `inline` levers are gone (source position is the order; every body renders on its step leap); the frame is source blocks rather than hand-authored XML markers.

## What the example demonstrates

- One file to reason with: the flow, the frame, the params, the tests, and every step body in one place; making sense of a step is reading three lines away, not opening another file.
- Just-in-time delivery preserved and strengthened: the charter render ships no bodies — stricter than today, where inline bodies ride the charter.
- The binding-time split: `condition guard` statements are judged by the agent mid-flight; `{{ folder }}` and `{{ okf }}` are substituted by the engine at render; `<page path>` placeholders stay prose because they are runtime state.
- The testing story: probes beside the flow, `core/eval` as the harness, expects as judged statements against the flight record.

The renders bind a hypothetical record folder (`docs/261206-02-graphql-gateway`) and the session's engine facts; facts and params resolve per session at render time.
