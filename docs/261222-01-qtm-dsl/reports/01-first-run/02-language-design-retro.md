---
title: 'qtm language design — retro'
description: 'The hand-authored 01-design.md against this report's 02-language-design.md — where the two designs agree, where they diverge, and what each got wrong'
---

# The retro: two designs of the .qtm language

## The two designs

`01-design.md` (hand-authored): fully flat. Every declaration is top-level, references are kind-prefixed lists (`flow = [step.draft, condition.preset]`), one module holds many workflows, `state` and `spawn` are constructs, prose is triple-quoted, and the charter's fixed parts are typed workflow arguments.

`02-language-design.md` (this report, written before reading `01`): nested. The map is prose-shaped inside `workflow { flow { } }`, composition is nesting plus bare references, one workflow per module with the label pinned to the module name, `carry` stays a charter-language statement, `spawn` is a deferring argument slot, prose is quoted or heredoc, and the charter's fixed parts are name-conventional blocks.

## The shared spine

Both designs read the direction the same way, and the agreements are load-bearing — they are the parts of either design I would defend unchanged:

- HCL-shaped declarations with quoted labels; a directory of `*.qtm` files is the same module as one file; splitting is for size, not structure.
- Three condition forms — guarding, selecting, matching — with strict form purity, `default` on selecting and matching, and compile-time pruning of non-matched branches.
- `condition.match` as exact string equality against declared params; no operators, no arithmetic, no expression evaluator.
- Position is order; the compiler synthesizes `order` attributes in the compiled `<workflow>` map, keeping the probes' `covers` addresses working.
- Step prose is raw multi-line text with no interpolation; `{% include %}` dies as `block` declarations and references.
- `inline = false` withholds step prose from the charter and emits a jit prompt keyed by name; `inline = true` seals the prose into the map. The compiled charter carries the map, never a jit prompt.
- Static invariants: acyclic imports, no cycle nesting directly or transitively, non-empty step content, param option coverage in matching conditions.
- `kind` and `description` required on the workflow, compiled to launch metadata.

## Divergences

| Topic                  | 01-design                                               | 02-design                                     | Call                                               |
| ---------------------- | ------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------- |
| Flow composition       | reference lists: `flow = [step.a, cycle.b]`             | nested bodies plus bare references            | 02 for local shape, tie for shared shape           |
| References             | kind-prefixed: `step.draft`, `spawn.lint`               | bare: `escalate`, `shared.escalate`           | tie: theirs self-describing, ours terse            |
| Namespaces             | unique per `(kind, name)`                               | unique globally                               | 01: renames cannot cross-collide                   |
| Workflows per module   | many, sharing declarations                              | one, label pinned to module name              | 01: the repo's real shape is multi-workflow        |
| Charter fixed parts    | typed arguments (`persona`, `forbidden`, `objective`)   | name-conventional blocks                      | 01: typed slots beat name magic                    |
| Block emission         | author-set `delimiter`, `""` = raw                      | compiler's choice, conventional slots         | 01: compiled tags must be author-named             |
| Prose syntax           | `"""..."""`                                             | heredoc or quoted string                      | 01: one fewer lexical rule                         |
| Param                  | `options`, `required` bool, module scope                | `values`, default-as-optional, workflow scope | 01 on explicitness, tie on scope                   |
| Missing required param | routes to the `default` branch                          | compile error                                 | 02: fail loudly, grounded in the repo's precedents |
| `state`                | typed construct (`list(string)`), `carry = state.x`     | `carry` is a charter-language statement       | 02: state typing edges the runtime boundary        |
| `spawn`                | construct: `workflow`, `agent`, `model` refs            | argument slot on `step`, semantics deferred   | 01 answers the direction; 02 punted                |
| Condition content      | `when` branches may hold `blocks` emitted into the map  | conditions gate flow elements only            | contested: capability vs contract                  |
| `when` labels          | name (selecting) or value (matching)                    | unlabeled; `guard`/`match` arguments          | 02: one slot, one meaning                          |
| Cycle levers           | `carry`, `limit`, `overflow` required                   | optional, `overflow` requires `limit`         | 01 on bounded repetition; the grammar is ambiguous |
| In-map content         | matching conditions emit `<preset>` inside `<workflow>` | map holds only grammar elements               | 01 is the fuller include-replacement               |
| Diagnostics            | nine invariant rules                                    | ~22 error and 3 warning messages with texts   | 02: the messages are the product                   |
| Sibling data           | silent on `cmds.toml`, probes                           | boundary stated with resolvers named          | 02: grounded in the given sources                  |

## The four that matter

### Nesting versus flat lists

Their flow lists are the compiled map made visible: `flow = [step.validate_create, step.spec, step.skill, step.charter, cycle.write_steps, spawn.lint]` reads like the `<workflow>` element sequence it becomes. The cost is that a nested arc — the unified example's cycle holding three children and a guarding condition — is spread across the cycle's `flow` list, the condition's declaration, and the steps' declarations. Three reads for one arc.

Nesting keeps local shape contiguous: the cycle's children sit inside it, as the grammar's XML does. The cost is breadth: `create_loop` and `refine_loop` sharing eighty percent of their steps become two nested flows referencing the same top-level declarations — the same hopping their flat form pays everywhere, paid only when sharing actually exists.

The honest reading: mine hops less in the local case and identically in the shared case. Theirs is uniform, and uniformity is a real value in a language read a hundred times more than written. I still take nesting — the unified example is the median workflow, and its arc should be one read — but the margin is thinner than I assumed while designing.

### `state`: the boundary risk

Their `state` construct gives `carry` a typed referent (`carry = state.pages_written`, `type = list(string)`, `default = []`). The types are compile-checked documentation; the failure-mode table is real. But their compile-time table says `state` is "rendered where referenced" by the agent at prompt time — and an agent cannot render a typed value. If the engine renders it, the engine holds runtime state, which is the deterministic execution the boundary excludes. The design never says who renders, and that fuzziness sits exactly on the load-bearing boundary.

Mine keeps `carry` as the grammar's charter-language statement — `carry = "accumulated findings across files"` — prose the flight reads, nobody renders, and no type grammar exists for. Weaker checking, cleaner boundary. Given "the LLM is itself a state machine — out of scope," the boundary wins: `state` is the one construct in either design that can grow into a runtime.

### `spawn`: deferred versus designed

The design direction names `spawn` among prompt-time instructions. Their design answers it: a declaration with `workflow`, `agent`, and `model`, placed in a flow, delegating to a fresh agent context. The lint example — create and refine both ending in `spawn.lint` — is the exact use the repo has, and it is compelling.

Mine reduced `spawn` to a verbatim argument slot and deferred placement. That honored the non-goal — the interpreter's rendering stays undefined — but so does theirs: they declare the target and attributes, not the rendering. Deferral was the safer move; their move is the more useful one, and the non-goal did not require my caution. This is the clearest single loss in my design.

### One workflow versus many

Their module holds `lint`, `create_loop`, and `refine_loop` — three launchables sharing blocks, steps, and cycles. That is the repo's actual shape today: `core/workflow` is create and refine; `lean/code` is modes. My one-workflow rule, justified by match-pruning making duplication unnecessary, forces that world into three modules bound by imports. The sharing still works; the module count and import noise do not survive contact with the real layout.

Their cost is unspecified launch addressing — how a leap names a workflow inside a module is never stated. Mine kept addressing trivial (`module path = the launchable`) by paying the expressiveness cost. Both designs left an open question here; theirs left the smaller one.

## Where 01 is stronger

- Typed charter arguments (`persona`, `forbidden`, `objective`) replace my name conventions — a block happening to be named "persona" is magic; an argument is a slot.
- `delimiter` on blocks: compiled tags like `<frame>` and `<preset>` must be named by someone, and the author is the right someone.
- The explicit `required` flag beats my derived requiredness (default absent and matched ⇒ required) — declared facts read better than inferred ones.
- `state` typing and type expressions, if the boundary question is ever answered — it is more checking than mine does anywhere.
- The compiled-output example for `handoff` makes the emission contract concrete; my report describes the contract in prose only.
- `limit` and `overflow` required on every cycle: bounded repetition by construction. The grammar text is ambiguous — it marks `each`, `until`, `resume` optional and leaves `carry`/`limit`/`overflow` unmarked — and their stricter reading is the defensible one.

## Where 02 is stronger

- The diagnostics catalog. Their invariants are rules; mine are messages — `condition 'route': mode='api' matches no when and there is no default — add a when, add a default, or declare an empty default to skip deliberately` is the product my lens demands. The empty-default escape hatch it teaches is a semantics their design has but never states.
- Missing required params fail the compile rather than routing to `default`. Their `lens_missing` branch is a designed fallback, not an accident — but it conflates "caller omitted the param" with a prompt path, and the repo's precedents (missing instructions fail loudly, unmatched tokens fail install loudly) all fail at the earliest boundary. The compile is earlier than the flight.
- The ecosystem boundary: `cmds.toml` read-time resolution, probes flight-invisible by extension, `_cmds/` ownership — stated with the resolvers named. Their design never mentions the sibling data, which the problem's sources spend three documents defining.
- `when` carries its discriminator as an argument, so the slot means one thing in every form. Their labels mean "branch name" in selecting and "match value" in matching — the same syntactic slot with form-dependent semantics, which is the ambiguity a language should not ship.
- Staying inside the grammar's map content model. Their matching conditions emit `<preset>` inside `<workflow>` — real capability, and the fuller replacement for `'presets/' + name + '.njk'` — but it extends the map's contract beyond `step`, `condition`, `cycle`, and every consumer of the map (the runtime, the probes' `covers` inventory) inherits that extension silently. Mine is the weaker capability and the safer contract; the extension should be a decision, not a side effect.

## What I would build

Taking the best of both, the language I would ship:

- 01's flat module: many workflows, kind-prefixed references, typed charter arguments, `delimiter` on blocks, explicit `required` on params, the `spawn` construct.
- 02's condition interior: `when { guard = ... }` and `when { match = ... }` with `param = "mode"` on the matching condition — one slot, one meaning — over labeled whens.
- 02's failure discipline: required params and closed-set violations fail the compile; diagnostics are written as messages from the start, with the nearest-match and fix-suggesting forms.
- 02's ecosystem boundary, verbatim: cmds and probes stay sibling data with their own resolvers.
- The `state` construct only after the rendering question is answered in writing; until then, `carry` is a statement.
- Nested flow bodies where the module has one workflow, reference lists where it has several — the hybrid both designs half-discovered. That is more grammar than either spec'd, and it should be resisted until a real module demands it.

## References

- `docs/261222-01-qtm-dsl/01-design.md` — the hand-authored design, read after this report and its example were written
- `docs/261222-01-qtm-dsl/reports/02-language-design.md` — this report's design
- `docs/261222-01-qtm-dsl/reports/02-language-design-example/review.qtm` — the unified example as a `.qtm` module
