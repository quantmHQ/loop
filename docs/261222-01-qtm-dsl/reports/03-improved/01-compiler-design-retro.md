---
title: 'qtm — compiler design retro'
description: 'My compiler design against the hand design: agreements, divergences, and the misses on both sides'
---

# Compiler design retro

## Setup

My design (`01-compiler-design.md`, `examples/01-compiler-design/`): the control grammar as target language, `.qtm` as source, five named stages — load, link, check, select, emit — one evaluation, blindness preserved by artifact separation. The worked example compiles the control grammar's unified example and claims a round-trip with three named deltas.

The hand design (`../01-design.md`): nine kinds — `mod`, `param`, `state`, `block`, `step`, `condition`, `cycle`, `spawn`, `workflow` — with attribute tables, failure-mode tables, static invariants, and two new-workflow examples including a compiled charter.

Calibration: my brief was the hand design's problem and scope with `state` anchors, kind-qualified symbols, and the marker-language phrasing elided. Two of my misses trace to that elision; the rest were judgment calls made with the same information. Both are marked below.

## Agreements

Reached independently, without seeing each other:

| decision              | shape                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| syntax                | HCL-inspired `kind "name" { }`, multi-line string bodies, `#` comments, list literals                                           |
| module model          | one `.qtm` file equals a directory of `*.qtm` files; slug from stem or directory name; multiple workflows per module            |
| declaration placement | control grammar constructs declared at module level, referenced from workflows                                                  |
| resolution classes    | import and block and param matching at compile time; `guard`, `until`, `each`, `carry`, `halt` at prompt time, emitted verbatim |
| match pruning         | only the matching branch emits; compile-time selection leaves no runtime trace                                                  |
| condition discipline  | forms never mixed; guards are never expressions; first match in declared order                                                  |
| order                 | generated from list position — the ordering-drift lever deleted, not checked                                                    |
| delivery              | `inline = false` emits a self-closing tag plus a JIT prompt; `true` embeds the body                                             |
| charter order         | persona, `<forbidden>`, objective, blocks with match conditions resolved in place, `<workflow>`                                 |
| placement rule        | blocks-producing conditions sit in `blocks`; flow-producing conditions sit in `flow`                                            |
| sidecars              | `cmds.toml`, `probes.yaml`, `_cmds/`, `_probes/` stay outside the compiler                                                      |
| boundary              | prompt compiler, not execution engine; `spawn` rendering is the interpreter's contract                                          |

The two designs agree on the architecture of the machine. The divergences are about construct granularity, not about how compilation works.

## Divergences

| point             | mine                                                             | hand                                                                    | verdict           |
| ----------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------- | ----------------- |
| shared vocabulary | none — `carry` stays prose                                       | `state` kind with typed anchors and `requires` closure                  | hand              |
| spawn             | step lever holding a string target, warn-checked                 | flow node: workflow reference, `agent`, `model`, validated `params`     | hand              |
| step instruction  | single `body`                                                    | `prompt` xor `blocks`, never both, never neither                        | hand              |
| charter slots     | persona, forbidden, objective as block references                | inline strings and string lists on the workflow                         | split — see below |
| references        | bare `name`, one namespace across kinds                          | `kind.name`, `(kind, name)` unique                                      | hand              |
| import            | `import "path" as alias` statement                               | `mod "name" { src }` block, root-bounded                                | hand              |
| match syntax      | `match = "param=value"` pair strings, two match forms            | `match = param.<name>` plus `when "<value>"`, one form                  | hand              |
| params            | workflow-nested, `type` of string or number or boolean, `values` | module-flat, `options`, `required`, exposed through `workflow.requires` | hand              |
| block wrapper     | fixed bare named tags                                            | `delimiter` attribute, `""` for raw text                                | hand              |
| cycle rules       | levers listed, requirement structure unstated                    | `each`-or-`until`, `limit` and `overflow` paired, as errors             | hand              |
| match default     | required always                                                  | optional, with coverage enforced for required params                    | hand              |

Three divergences deserve their own sections.

### Charter sections: inline versus shareable

The hand design makes `persona`, `forbidden`, and `objective` inline prose on the workflow. That is simpler for one-off content, and its compiled output reads well. But its own loop-writer example duplicates the same four `forbidden` lines verbatim across `create_loop` and `refine_loop`, and the same four-entry `blocks` list — exactly the copy-paste drift its step-level `blocks` composition exists to kill. My block-referenced slots fix that layer: one shared `block`, two references. The complete language wants both — block-composable step instructions below, block-referenced charter slots above.

### State: the construct to take wholesale

The hand design's `requires` closure is declared-before-use for prompt vocabulary: every `param.*` or `state.*` a node uses must appear in the enclosing `workflow.requires`, and `spawn.params` must match the target workflow's declared params — key set, option membership, required params supplied. That is the unsigned-boundary fix applied between workflows, not just at the `leap` boundary, and my design has nothing in its class. One trim: the type grammar — `object({...})`, `set(T)` — outruns a construct whose anchors are vocabulary for an LLM. The corpus uses `list(string)` and prose. Types through primitives and lists would carry the whole weight.

### Spawn: I under-built it

My `spawn` was the minimum the brief's prompt-time list demanded — a string on a step, warned when unresolvable. The hand design saw what the GUI goal implied: spawn is a control-graph node with a checkable edge to a workflow, plus agent, model, and params. The `workflow.<name>` inline versus `spawn.<name>` delegated distinction completes the launch-mode story at the flow level. One reservation: `workflow.<name>` in a `flow` list is specified but never exercised by the hand design's own examples — I would build spawn-as-node and leave workflow-in-flow out until a workflow needs it.

## What the hand design sees that I missed

| miss                                                                                   | severity | cost in my design                                                                        |
| -------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------- |
| `state` anchors with `requires` closure                                                | high     | carry, spawn arguments, and shared vocabulary are uncheckable prose; no boundary closure |
| spawn as a flow node with validated params                                             | high     | delegation is a warn-checked string, not a graph edge                                    |
| step instruction as composable `blocks`                                                | medium   | step variants duplicate whole bodies                                                     |
| `delimiter` on blocks                                                                  | medium   | cannot emit `<frame>` and `<preset>` from differently named symbols                      |
| cycle requirement invariants                                                           | medium   | unbounded cycles and unpaired limits compile clean                                       |
| param option coverage for required params                                              | medium   | an option with no branch falls through silently                                          |
| unreachable flow after an unconditional `halt`                                         | low      | dead steps compile silently                                                              |
| loop-key addressing — `<module>`, `<module>/<workflow>`, scan-time duplicate rejection | low      | my emission keys output folders but never states the addressing contract                 |
| `description` on param, state, and block for hover and launch metadata                 | low      | thinner metadata                                                                         |

Of these, `state` and kind-qualification trace to the elided brief. The rest were judgment misses made with the same sources: the cycle lifecycle rules are in the grammar I was given, `delimiter` was in my brief's own verb — "wraps block entries in delimiter tags" — and I fixed the tag instead of declaring it, and step-fragment sharing was available to me through the `block` construct I already had.

## What I found that the hand design missed

| finding                                                                                        | evidence                                                                                                                                                                                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| round-trip verification: compile the control grammar's own unified example and name the deltas | the hand design's examples are new workflows; the target's canonical example is never lowered, so nothing in the spec proves the grammar still compiles to itself                                                                                                                                                                                       |
| the sidecar boundary argued, not asserted                                                      | probes stay outside because flight-invisibility is enforced by extension — `scan()` indexes `.qtm` and `.md`, so absorbing probes would expose them to flights against the eval charter's forbidden; cmds stay outside because read-time resolution self-heals and baked compile-time paths go stale — the cmds design rejected baking for exactly this |
| `forbidden`-absent warning                                                                     | every corpus charter carries the anti-gaming rail; the hand design is silent when it is missing                                                                                                                                                                                                                                                         |
| unknown caller params rejected                                                                 | caller typos fail at compile time — the typed boundary with teeth                                                                                                                                                                                                                                                                                       |
| unreferenced-declaration warning                                                               | dead declarations surface before they rot                                                                                                                                                                                                                                                                                                               |
| JIT prompt layout: `steps/<name>.md` beside the charter                                        | the runtime's dynamic instruction loading by name works unchanged; the hand design says "separate prompts" without a layout                                                                                                                                                                                                                             |
| charter-section sharing                                                                        | `create_loop` and `refine_loop` duplicate forbidden and blocks lists — the drift the hand design fixes at the step layer, unresolved at the charter layer                                                                                                                                                                                               |
| self-closing rationale                                                                         | the grammar discards non-inline bodies at runtime, so emitting them is over-fetch; the hand design emits self-closing tags but never states the reason                                                                                                                                                                                                  |

The round-trip and the sidecar arguments are the two I would defend hardest. The first makes the control grammar a regression test instead of a prose promise — the compiler-design discipline that a construct is only proven when the canonical example lowers to it. The second is the difference between a boundary that is stated and one that is understood: the hand design's one line — sidecars "are ignored by the prompt compiler" — gives a reader no reason against absorption, and absorption is exactly the mistake a future contributor would make.

## Verdict

The shipped language should be the hand design's construct set — `state` with a trimmed type grammar, spawn as a node, `prompt`-xor-`blocks` steps, `delimiter`, `mod`, module-flat params with `requires`, the cycle invariants, and the single match form — plus my report's discipline around it:

- the control grammar's unified example as a permanent compilation test, with the three deltas as the contract
- the sidecar rationale recorded where the sidecar rule is stated
- `forbidden`-absent, unknown-caller-param, and unreferenced-declaration as warning and error
- charter sections shareable through block references, so the hand design's own loop-writer example stops duplicating forbidden

Boundary: the hand design is the better language; my report is the better compiler contract around it. The two compose, and neither substitutes for the other.

## References

- my report: `01-compiler-design.md`
- my worked example: `examples/01-compiler-design/`
- the hand design: `../01-design.md`
- the control grammar: `../../261210-01-control-grammer/01-spec.md`
- the cmds side: `../../261215-02-cmds-tools-dir/`
- the probes side: `../../261214-02-loop-eval/`
