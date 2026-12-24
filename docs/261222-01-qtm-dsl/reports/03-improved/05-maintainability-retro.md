# Maintainability retro — my design against the hand design

Verdict up front: the hand design (`01-design.md`) and mine agree on the load-bearing decisions — the source/artifact split, the one-way valve, the flat kind-qualified symbol table, position-derived order, and the compile/prompt time line. The hand design is the more complete language: it names and solves two problems I left as prose (`state`, `step.blocks`), and its `spawn` is a better construct than mine. My design is the sharper boundary critique: it extends the fix to the sidecar joins the hand design leaves standing — `cmds.toml`'s `[step.alias]` keys and the probes' order-address `covers`.

## Agreements

Both designs fixed the four structural flaws the same way, and both honor the blindness boundary.

| Decision                       | Both designs                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------ |
| source separated from artifact | `.qtm` module compiles into charter prompt, JIT step prompts, launch metadata; runtime unchanged |
| the one-way valve              | compile-time constructs resolve away before emission; agents see one variant, never alternatives |
| blindness preserved            | `inline = false` withholds step instructions from the charter; instruction arrives just in time  |
| HCL register                   | `kind "name" { ... }`, flat namespace, one module per directory, multiple workflows per module   |
| kind-qualified symbols         | `(kind, name)` unique per module; references carry their kind                                    |
| order generated                | `order` derives from list position; manual renumbering cannot drift                              |
| the two times                  | `mod`/`block`/`match` compile; `guard`/`until`/`each`/`carry`/`halt`/`spawn` emit verbatim       |
| typed boundary                 | exact-match params with closed options, `kind` and `description` in launch metadata              |
| grammar carried over           | condition form discipline, mandatory `default`, cycle nesting ban, checkable-statement guards    |
| refusals                       | no expression evaluator, no template injection into prompt strings, no runtime semantics         |

One agreement worth naming separately: both delete the discarded charter body. Non-inline steps emit a self-closing map element plus a JIT prompt; the grammar's body-that-rots ceases to exist as a language concept. The two texts that could drift today become one text with two emissions.

## Divergences

| Divergence         | Mine                                                             | Hand                                                                         | Assessment                                                                                                                                                                                          |
| ------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| reference carrier  | reference statements in body order (`step ingest`)               | dotted refs in list attributes (`flow = [step.draft]`)                       | same table, different syntax; hand's `flow`/`blocks` split keeps prose and control in separate lists, which renders better in a GUI                                                                 |
| compile-time match | standalone `match` statement                                     | third form of `condition` (`match = param.lens`)                             | hand follows the problem statement's own phrase (`condition.match`) and adds the sharper rule: every branch produces one kind, all `blocks` or all `flow`, so `<workflow>` holds only control nodes |
| charter frame      | reserved `persona`/`forbidden`/`objective` blocks, referenced    | workflow attributes — `persona` string, `forbidden` list, `objective` string | hand is simpler and `forbidden` as a list is the right shape; mine adds cross-workflow sharing the sources never clearly demand                                                                     |
| param placement    | nested in `workflow`                                             | module-level, exposed via `workflow.requires`                                | hand's `requires` machinery costs six invariants; it buys shared params and a boundary contract that closes over every reachable node                                                               |
| spawn              | `spawn = <workflow>` attribute on a step                         | named first-class flow node with `agent`, `model`, `params`, `requires`      | hand's is better — a flow position, a graph node, and spawn params statically validated against the target workflow's declarations                                                                  |
| sidecars           | `cmd` absorbed into steps; probe `covers` checked by symbol name | sidecars remain outside `.qtm` and are ignored by the compiler               | mine extends the compilation model by one output; hand keeps the boundary clean. The maintainability cost of ignoring the joins is the retro's sharpest disagreement, below                         |

## What the hand design sees that I missed

- `state` — the shared vocabulary anchor. Carried state was prose in my design, per the grammar's charter-language strings. The hand design declares it once, types it, hovers it, checks `state.default` against `state.type`, and closes every `requires` over the workflow boundary. The two-years-late reader gets "what does `cycle.carry` mean" as a hover, not an archaeology dig. This is the single biggest thing I missed. Reservation, stated once: `type` expressions — `list(T)`, `map(T)`, `object({...})` — are the most complex syntax in the language, and their only compile-time consumer is `default` checking; `any` and `object` sit at the doorstep of the expression evaluator both designs refuse.
- `step.blocks` — instruction composition. A step's instruction is `prompt` or an ordered list of `block` refs (`validate_create` composes `confirm_create` + `confirm_gate`). I missed step-level prose reuse entirely; my only reuse mechanism was workflow-level `match`. The `prompt` XOR `blocks` invariant keeps it unambiguous.
- `block.delimiter` — the emission collision problem. Two blocks emitting the same tag (`lens_changelog`, `lens_diagnosis` → both `<preset>`) needs decoupled symbol names from tag names, plus `delimiter = ""` for raw text. My design said "sections" and stopped; the hand design specified the wrapper.
- Params have a second consumer. I argued params must be enums because exact-match selection is their only consumer. The hand design disproves the premise: `param.*` and `state.*` in `requires`, `cycle.carry`, and `spawn.params` render as markers the LLM substitutes — a channel to prompts that is structural, compiler-rendered, and consistent with the no-template-injection non-goal. I over-tightened on an incomplete consumer analysis.
- Two diagnostics I lacked: flow items trailing an unconditional `halt` step (warning), and option coverage — every option of a matched param has a `when` branch (error).
- Module topology precision: subdirectories are separate modules; `<name>.qtm` beside `<name>/` is a compile error; module slug to loop-key resolution (`<module>` or `<module>/<workflow>`, duplicates rejected at scan). My design left launch addressing as a file-naming convention.

## What I found that the hand design missed

- The probe `covers` join. The eval extension is one of the three sources, and its sharpest fragility is `covers: 3` — an order address into the `<workflow>` block. Inserting a step renumbers the block and silently mis-aims every probe; the eval's ground truth breaks on the most routine edit. The hand design ignores sidecars, so the join stands. My fix keeps probes as sibling markdown — flight-invisibility by `_` prefix untouched — and addresses them by symbol name with dotted sub-paths (`lint-docs.halt`, `audit-files.overflow`), lint-checked against the symbol table. Insertion stops renumbering the eval.
- The `cmds.toml` `[step.alias]` join. The same class: a step rename silently orphans the command binding. My design absorbs `cmd` into the step declaration and emits `cmds.toml` as a fourth output, carrying over the extension's contract (read-time `filename` resolution, `{okf}`/`{adrs}`, warn-never-drop). The hand design's boundary is cleaner; mine fixes a join the maintainability lens cannot leave alone.
- The unreferenced-declaration warning. Dead declarations are the DSL's dead code; the hand design has no rule for them.
- Round-trip validation. My worked example compiles the control grammar's unified example back into its own XML — emission rules checked against the runtime format's source of truth. The hand design's examples (`handoff`, loop writer) are strong illustrations but compositions of new content; neither validates emission against the grammar's example.

## What I would take, what I would argue

Take without argument: `state` (with a reduced type surface — `string`, `number`, `bool`, `list(T)`), `step.blocks`, `spawn` as a flow node, the `delimiter` attribute, the module topology rules, the two missing diagnostics, and `condition.match` as the third form — the problem statement's own notation, and the branch-kind rule that keeps `<workflow>` pure control.

Argue: sidecars. The hand design's compiler stops at the prompt boundary, which is defensible scope discipline. But the maintainability lens counts every stringly-typed join the late reader cannot check, and the two extensions are named sources. A compiler that resolves symbols and checks invariants is the one tool already positioned to check those joins; deferring leaves the most fragile join in the system — probe `covers` — silent. Minimum viable version of my position: keep the formats, check the references. That is one lint pass, not a fourth output.

Argue, less confidently: charter frame. The hand design's attribute-based `persona`/`forbidden`/`objective` is simpler and fits the common case. My reserved-blocks version buys sharing across workflows in a module — real for the loop-writer shape, where `create_loop` and `refine_loop` share tone, engine, pages, and interpreter blocks by reference. If `state` and `step.blocks` exist, sharing prose is already in the language's grain; the frame should probably follow.

## What the retro changes in the report

Nothing in the problem analysis or the four-flaw mapping. The language section now reads as the smaller core of a language the hand design completed: same stance, same valve, same table — missing `state`, `step.blocks`, and first-class `spawn`, all of which the maintainability lens should have demanded, because each one converts a prose convention into a hoverable, checkable symbol. That was the lens's own thesis, and I stopped short of applying it to vocabulary, instruction fragments, and delegation.

References: `01-design.md` (hand design), `05-maintainability.md` (my design), `examples/05-maintainability/` (worked example).
