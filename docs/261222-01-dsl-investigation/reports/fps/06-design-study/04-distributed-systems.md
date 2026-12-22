---
title: DSL Design Study — Distributed Systems Lens
description: The .qtm format reconstructed as a control-plane storage protocol; one file per workflow, parse-time integrity, a named flow construct, and a first-class testing story.
---

# DSL Design Study — Distributed Systems Lens

## The Lens

Quantm is a distributed system. The MCP server is the control plane; the flywheel agent is a stateless worker between leaps; the harness holds the flight record; the human is the escalation endpoint. The product's five target failures — cold starts, lossy compaction, context rot, context gravity, prompt gaming — are partition failures of a prompt system: bootstrapping, truncating logs, stale caches, hot partitions, and misbehaving clients.

Read through that lens, the `.qtm` format is not a templating convenience. It is the control plane's storage protocol. Three consequences follow, and they shape every decision in this study:

- Every file boundary is a protocol. The current corpus speaks seven of them at once: path conventions (`steps/<name>.njk`), frontmatter, XML markers, markdown headings, TOML tables, YAML maps, and Nunjucks logic. Each one is a place where two halves of a truth can disagree.
- Convenience that hides a round-trip is a lie. A charter that names a step whose body lives elsewhere is a promise the storage cannot check. A template variable that renders empty when undefined is a silent partition. The design must make every round-trip explicit and every miss loud.
- Just-in-time delivery is the USP. The format exists to feed one step at a time to a context that must not see ahead. Any grammar that cannot split cheaply and unambiguously into per-step delivery units is disqualified, however pleasant it is to author.

## First Principles: Three Artifacts, One Source

The system needs three artifacts per workflow, and today it produces them by hand, scattered across files:

| Artifact                                             | Consumer                     | Today                                 |
| ---------------------------------------------------- | ---------------------------- | ------------------------------------- |
| The charter view (identity, sections, flow skeleton) | The agent, once at entry     | `charter.njk` or `charter.md`         |
| The step view (one step's full instruction)          | The agent, once per step     | `steps/<name>.njk`, fetched by `leap` |
| The probes view (the workflow's tests)               | `core/eval`, the test runner | `probes.yaml`                         |

Boundary: these are projections of one definition, not independent documents. The DSL's core move is to make that literal — one `.qtm` file per workflow, parsed once into an IR, rendered per artifact on demand. The physical file layout stops mirroring the delivery protocol; the logical structure carries it.

This is the same shape as a database serving materialized views: the `.qtm` is the source of truth, the charter and step views are projections, and JIT delivery reads the projections. Nunjucks inheritance was solving this problem with template mechanics; the DSL solves it with structure.

## The Corpus as Evidence

What the live workflows actually do, from the sources in this study:

- `okf/compiler` is spread over seven files: one charter, six step bodies. The charter's `<workflow>` element references steps by name; the bodies live behind path convention. Nothing checks the two halves agree. A renamed step is a mid-flight `not_found`.
- `core/eval` mixes conventions inside one file: markdown headings for `identity`/`forbidden`/`mission`, then XML for `<workflow>`. The marker sets are arbitrary — evidence the grammar should treat sections as free-named blocks, not fixed keywords.
- The HCL exploration (`02-step-n-lookup/examples/01-compiler-design/compiler.qtm`) duplicates every step body from `steps/*.njk` into the flow file for readability. That duplication is the DX complaint speaking with its actions: the author wants the body next to the flow. It is also a single-source violation — the exact failure the engine exists to prevent.
- Template logic is real but narrow: `{{ okf }}`/`{{ adrs }}` facts everywhere; `{{ lens }}` params with `{% if %}`/`{% else %}` branches in `okf/distill`; `{% include %}` for a shared runtime fragment in `core/workflow`; a dynamic include (`presets/<lens>.njk`) in `lean/handoff`. Full inheritance (`extends`) is used nowhere in live workflows.
- Probes are a bare map (`lean/code/probes.yaml`: `hello-world: write a hello world program`). No expectations, no budgets, no path contracts. The runner (`core/eval`) flies them blind and measures after the fact.
- `leap` accepts optional `params`, and the cockpit teaches the agent to pass them — but nothing declares what params a workflow takes. The engine is blind to its own contract surface.

Choice: keep the HCL-style block direction the verdict endorsed, and fix its shortcomings structurally rather than syntactically. The shortcomings addressed below: the obsolete `inline` flag, positional guards, no params, no probes, no interpolation story, no parse story.

## The Grammar

Proposed grammar, in full. Blocks are brace-delimited; a block's attributes are known-key lines at the head of the block; everything after is raw prose until a `}` alone at column zero. Code fences inside prose are safe because block closers are always alone on their line.

```text
workflow <slug> {
  description "..."
  kind inline | agent                      # default agent

  param <slug> { ask "..." optional }      # one block per param

  <section-slug> { prose }                 # identity, forbidden, mission, any custom name

  plan {
    step <slug> { order N, halt "...", prose }   # definition (has prose)
    step <slug> { order N }                      # reference (no prose)
    cycle <slug> { order N, each "...", until "...", carry "...",
                   resume "at <slug> — ...", limit N, overflow "...",
                   children }
    condition <slug>? { order N, guard "...", children }              # guarding form
    condition <slug>? { order N, when "..." { children },
                        default { children } }                        # selecting form
  }

  probes {
    probe <slug> {
      request "..."
      expect { path [...], never [...], rounds { <cycle> min..max },
               halt "...", overflow <cycle>, budget { tokens N } }
    }
  }
}
```

### Block Classes

| Class           | Members                                              | Body                           | Parsed                   |
| --------------- | ---------------------------------------------------- | ------------------------------ | ------------------------ |
| Workflow header | `workflow`                                           | attributes only                | fully                    |
| Sections        | any slug: `identity`, `forbidden`, `mission`, custom | raw prose                      | opaque, plus `use` lines |
| Plan constructs | `step`, `cycle`, `condition`                         | attributes + prose or children | fully                    |
| Declarations    | `param`, `probes`/`probe`                            | attributes and data fields     | fully                    |

Two directives are recognized inside prose bodies, and nothing else: `variant <slug> { prose }` selects prose by param value, and `use <path>` inlines a shared fragment. Everything else in a body is opaque prose — the grammar does not parse prompt-internal markers (`<objective>`, `<checklist>`); those are prompt formatting, carried verbatim.

Rule: unknown plan constructs are hard parse errors; unknown section names pass through. A future `call`/`spawn` construct can therefore be introduced with a vocabulary version bump — old engines fail loudly, never silently drop flow. Custom sections (`context`, `tools`, anything) never require an engine release. That is the extensibility runway for hooks.

### Definitions and References

A step is a named resource; the plan references it. `step fly { order 1, prose }` defines; `step fly { order 1 }` references. Exactly one definition per slug, references resolve at parse, orders unique per container. This makes explicit what the filesystem implied — `steps/` files were definitions, charter elements were references — and closes the gap where the two stores disagreed.

### The `inline` Lever Is Removed

The XML grammar's `inline="true"` sealed a body into the charter because the charter was the only delivery vehicle. With bodies served per step by `leap`, the lever is dead weight: the failure it guarded (charter bloat) is now guarded structurally, because step bodies never render into the charter view. One delivery path, one rule. The cockpit's `inline` bullet is deleted; nothing else in it changes.

Choice: all steps are served dynamically. Even one-line steps cost one `leap` rather than permanent charter residence — transient beats resident in token economics.

## The Render Projections

Authors write HCL-style blocks; agents receive XML-marked markdown. The compiler translates between audiences. Render rules:

- Every section block renders as `<slug>…</slug>`. One rule, no exceptions, any section name.
- The `plan` block renders as a `<workflow>` skeleton — step/cycle/condition elements with attributes, no bodies. The marker stays `workflow` for corpus continuity; agents and the cockpit already fly it.
- `param` declarations render into the charter as a `<params>` section with the ask text, so the param surface is machine-visible at entry.
- The step view renders the definition's prose, prefixed by a load frame, plus the enclosing cycle's contract when the step sits inside a cycle.
- The probes view renders name, request, and expectations as text lines, served to `core/eval` by the existing `probes` leap mode.

For `okf/compiler`, the rendered charter keeps the `<forbidden>`, `<mission>`, and `<workflow>` blocks exactly as today; the deltas are the `<identity>` markers wrapping the opening paragraph and the new `<params>` section. The skeleton is unchanged, and the cockpit is untouched except for the deleted `inline` rule.

### The Step View Frame

Every step delivery carries a frame:

```xml
<load step="compile" loop="okf/compiler" order="2" of="9">
One step of the compiler loop: Deliver one record folder into the wiki. Every
changed page must be settled or halted with its findings verbatim.
Deliver this step completely before loading anything further. Loaded
standalone: run it, report, stop.
</load>
```

The frame restates the one-step protocol on every delivery — lease semantics against drift. The engine is stateless per `leap`, so it cannot know the round or the flight position; the frame carries only static facts (loop, position, mission line). Round state stays where it lives today: the flight's session.

A step inside a cycle additionally receives the cycle frame, restating `until`, `carry`, `resume`, `limit`, `overflow`:

```xml
<cycle name="settle" limit="3">
until: every changed page passes lint with empty findings — the linter owns closure
carry: per changed page: its lint session, standing findings, owning distiller session, and Index Delta
resume: at route — process only pages with standing findings; recheck resumes their existing lint sessions
overflow: mark any remaining failing page halted, carry its standing findings verbatim for the report, exclude it from aggregation, and proceed with settled pages
</cycle>
```

Long cycles are where drift bites — the agent that entered round 1 has compacted by round 3. Restating the cycle contract on every step inside it is the lease renewal.

## Step Addressing: The Lookup Fix

Today a step cannot be found or run outside a workflow; the only support is a discipline document (`step.md`: leap the charter, leap the step, run one, stop). The design makes steps first-class addressable entities:

- The parser builds a step index across all workflows: `workflow/step` addresses with the existing leap form `{name, routine, step}`.
- `loops` indexes step definitions (slug, body text) alongside workflow charters, so "how do I route removed slugs" lands on `okf/compiler/compile`.
- The step view is self-sufficient — frame carries identity and mission, body carries the work — so a standalone `leap` renders a runnable prompt without the charter.
- The frame's standalone line ("run it, report, stop") replaces the `step.md` discipline with engine-served behavior: the failure mode (continuing the plan unprompted) is prevented by the delivered prompt, not by the agent's memory.
- Misses keep the existing `not_found` + did-you-mean behavior; the Levenshtein `nearest` extends to step slugs.

The `at`-form addresses for steps (`workflows/okf/compiler/steps/compile`) disappear with the directory; the `{name, routine, step}` leap form is the stable contract and does not change.

## Params: The Blindness Fix

`param <slug> { ask "..." }` declarations give the engine its contract surface:

- The charter view renders the `<params>` section with the ask text; the cockpit's existing param discipline ("pass them under the names the charter asks for") now has names to pass.
- `leap` validates params when given: unknown names are errors. Required-by-default, `optional` opts out.
- Interpolation stays opt-in: `{{ folder }}` in a body renders strictly — a declared, bound variable, or a hard error. Nunjucks's silent undefined-as-empty is the exact silent partition this replaces; the parse checks every interpolated variable against declared params ∪ engine facts (`okf`, `adrs`).
- Facts are per-connection environment, not workflow declarations; bodies reference them freely and the parser validates against the connection's fact set at serve time.

Hypothesis: declaring `param folder` on `okf/compiler` (whose body today speaks the prose slot `<folder>`) is enough to fix the blindness without forcing every body to interpolate. Prose slots stay prose; interpolation is for the cases like `distill`'s `lens` where the render must branch.

### Variants Replace Template Logic

`okf/distill` renders two different charters from one file keyed on `lens`. In the DSL that is a structural variant, not template code:

```text
mission {
  variant domain { You are the okf domain distiller. … }
  variant concept { You are the okf concept distiller. … }
}
```

The selector references a declared param; every variant is parsed and checked (all branches must exist and resolve their variables), the render picks by param value, and a missing param is a `leap` error naming it — replacing the corpus's prose check ("This charter requires a lens. Reload…") with engine behavior. The `lean/handoff` dynamic include (`presets/<lens>.njk`) is the same construct: a lookup table of variant bodies, checked.

Shared runtime fragments (`{% include '_os/interpreter.njk' %}` in `core/workflow`) become `use _os/interpreter` — resolved and validated at parse, inlined at render. The one real include in the corpus stays single-sourced and stops failing only at render time.

## The Testing Story

The studies never covered probes or the runner; this design treats them as first-class. Two tiers, both colocated in the `.qtm` file — Rust's split: compile errors at build, `#[test]` at run.

### Tier One: Parse-Time Checks

Deterministic, at serve and at authoring (LSP). Each rule maps to a failure mode the control grammar spec already names:

| Check                                                                | Failure mode prevented                  |
| -------------------------------------------------------------------- | --------------------------------------- |
| unique step slugs; references resolve                                | lookup mismatch, mid-flight `not_found` |
| unique `order` per container                                         | ordering drift                          |
| no `cycle` inside `cycle`                                            | the spec's MUST NOT, shipped broken     |
| condition forms not mixed; selecting requires `default` + one `when` | form confusion, silent fallthrough      |
| `cycle` without `each` requires `until`                              | spin                                    |
| `resume` names a child of its cycle                                  | blind redo into a wrong entry point     |
| interpolated variables resolve                                       | silent undefined render                 |
| variant selectors reference declared params                          | undecidable render                      |
| `expect.path`/`expect.rounds` reference real steps/cycles            | tests that cannot fail honestly         |
| probes carry a request                                               | `no_probes` silently                    |

The charter-and-store disagreement — today's two-phase commit where the XML says a step exists and the filesystem may disagree — becomes a parse error at authoring time. Malformed control flow becomes unshippable rather than discovered mid-flight.

### Tier Two: Probes with Expectations

`probes.yaml` becomes a `probes` block with named requests and pinned expectations. The vocabulary is deliberately the failure-mode table of the control grammar spec — every field asserts one named failure:

| Field                       | Asserts                             | Failure mode                    |
| --------------------------- | ----------------------------------- | ------------------------------- |
| `path [steps…]`             | steps fly, in this relative order   | wrong route flown, skipped work |
| `never [steps…]`            | steps must not fly                  | improvised branching            |
| `rounds { cycle min..max }` | cycle rounds within range           | spin, runaway, limit ignored    |
| `overflow <cycle>`          | the cycle's overflow fired          | silent limit breach             |
| `halt "…"`                  | flight halted, reason contains text | post-abort fallthrough          |
| `budget { tokens N }`       | ceiling on total burn               | token economics                 |

Boundary: the engine owns the definition; the harness owns the record; `core/eval` owns the judgment. Probes assert protocol conformance (what flew), not quality (was the work good) — quality stays with the evaluator and the human, per the eval charter's own forbidden list ("Never judge a flight"). The expectations are served to the evaluator through the existing `probes` leap mode and checked against the harness's session export.

The runner needs no protocol change. `core/eval` already iterates "every saved probe of the loop under evaluation" via its `each` cycle; the probes leap response is enriched from name: request lines to name: request + expect lines. The flight still launches "with the loop name and the request unchanged".

Gap, stated honestly: expectation checking is model-read today, because the flight record (session export) is not structured. The grammar is ready for a deterministic checker — the expectations are machine-shaped — the record format is the blocker, and it is outside this study's scope.

## Commands Stay a Layer, Not a File

`cmds.toml` does not move into the `.qtm`. The file's own header states why: commands belong to the repo that declares them; another harness overrides at machine or project level. Commands are environment bindings — service discovery, not workflow definition. Folding them into the workflow file would force a project overriding one command to fork the whole workflow.

The round-trip is still collapsed: `leap(step)` appends the step's resolved commands to the step view, so the agent fetches body and commands in one call instead of two. The corpus's `<commands>` marker inside `evaluate.md`'s body ("leap({ cmds … }) — the step's commands") becomes unnecessary; the engine appends the resolved lines. The separate `cmds` leap mode remains for explicit fetches. First-root-wins override semantics are untouched.

## The Flow Construct Is Named `plan`

The construct holding `step`, `cycle`, `condition` needs a name. Decision: `plan`.

| Candidate             | Rejected because                                                                                |
| --------------------- | ----------------------------------------------------------------------------------------------- |
| `route`               | collides with the corpus — `okf/classify` has a `route` step; `settle`'s resume says "at route" |
| `flow`                | reads as a synonym of `workflow`; indistinguishable pair for LLM authors                        |
| `flight`              | already means one execution instance — eval flies flights; definition/instance collision        |
| `graph`               | implies edges and a DAG; the plan is a tree with declared order                                 |
| `script`, `program`   | programming register; the audience is a plumber automating work, not a coder                    |
| `course`, `itinerary` | aviation-adjacent but soft; no crisp short form                                                 |

`plan` wins on the corpus's own vocabulary: the loop is the definition, the flight is the run, and the flight plan is the route filed before flying — the static schedule a drifting worker executes. It also names the designer's artifact: a visual workflow designer edits a plan.

Departure from the user's sketch: the sketch references a named control from the workflow (`control = ${name}`). This design embeds the plan. Reasons: a referenced plan is a second entity to resolve — one more dangling-reference failure mode; no corpus need exists for shared plans (the shared `lean/handoff` is a sub-workflow commission, not a shared plan); and the plan is the workflow's identity — referencing it out is a class referencing its own method table. When reuse is real, a `use`-style reference can be added with a vocabulary bump.

## Language Server and Visual Designer

The grammar is line-oriented and block-scoped, which is what tooling needs:

- One parser, three consumers: the MCP server renders views, the language server answers hover and diagnostics, the CLI formats. The compiler is a pure function — text to IR; render is IR plus context to text; no I/O on the parse path except `use` references, resolved and checked at serve.
- Hover-render: hovering `step compile` in the plan runs the render with stub params and shows the exact prompt the step delivers. The DX complaint — "making sense of a step means opening another file" — is answered by the projection, not by duplication. No `brief` summaries are added; the hover renders the real prompt, and a summary of a summary is noise.
- Diagnostics: the parse-time checks, live while authoring.
- Canonical formatting: one way to lay out a file (indent, attribute order as authored, orders normalized sequential), so a visual designer that round-trips tree → diagram → `.qtm` and a human hand-edit converge without merge conflicts. This is `gofmt` discipline for workflows, and it is the piece that makes the designer and the text coexist.

Tree-sitter feasibility holds because block closers are alone at column zero and prose is raw; the grammar distinguishes structural lines from prose lines by shape, with the two prose directives (`variant`, `use`) as the only recognized forms inside bodies.

## Remote Agents and Hooks

The corpus already speaks RPC in prose: `okf/distill on <folder> lens: domain`, fan-out with "parallel across distinct parents; sequential within a shared parent". The design formalizes the preconditions for remote execution without moving the commissions into syntax:

- Self-sufficient step views with frames are hand-off payloads — a remote agent receives the same artifact a local one does.
- Declared params are the payload contract; strict interpolation means no silent empty fields cross the wire.
- The payload projection (which slice of the classification a specialist sees) stays prose — that is where the intelligence lives, and syntax would strangle it.

When commissions become structural, they arrive as new plan constructs under the versioned vocabulary: `call`, `spawn`, with old engines failing loudly. Hooks arrive the same way, or as custom sections (pass-through today, interpreted later) when they are prompt-level rather than flow-level.

## Migration

| Today                                       | Becomes                        | Notes                                               |
| ------------------------------------------- | ------------------------------ | --------------------------------------------------- |
| `workflows/<group>/<name>/charter.njk`      | `workflows/<group>/<name>.qtm` | sections + plan                                     |
| `workflows/<group>/<name>/steps/<step>.njk` | step blocks in the same `.qtm` | definitions; bodies verbatim                        |
| `probes.yaml`                               | `probes` block                 | plus expectations                                   |
| `cmds.toml`                                 | unchanged                      | environment layer, appended to step views at render |
| `{% if lens %}` branches                    | `variant` blocks               | all branches parsed                                 |
| `{% include %}` fragments                   | `use` references               | checked at parse                                    |
| `_`-prefixed helper templates               | variants, or inline bodies     | the loader cases collapse                           |

The `leap` surface does not change: `workflows/okf/compiler.qtm` resolves through the existing path inversion to `{name: 'okf', routine: 'compiler'}`; step leaps resolve from the parsed IR instead of the `steps/` directory. `loops` gains step entries; frontmatter-bearing workflow entries keep their ranker feed from block attributes. Rendered charters gain the `<identity>` marker and `<params>` section; the skeleton is unchanged. The cockpit loses the `inline` rule and gains nothing else.

Rollout is per-workflow: the engine learns both forms — the parser reads `.qtm`, the renderer reads `charter.njk`/`steps/*.njk` — and `seek` learns to try the `.qtm` file before the legacy charter path. A workflow migrates by landing its `.qtm` and deleting the directory; until then the legacy path resolves as today. No flag day, and the `leap` surface never changes for callers.

## Design-Level Failure Modes

| Failure mode                                                | Lever in this design                                           |
| ----------------------------------------------------------- | -------------------------------------------------------------- |
| charter/store disagreement (plan names a step with no body) | definition/reference integrity at parse                        |
| silent undefined render                                     | strict interpolation over declared params and facts            |
| authoring duplication for readability                       | one file, two projections; hover renders the real prompt       |
| malformed control flow shipped                              | parse-time structural checks                                   |
| steps unaddressable outside a flight                        | step index; `loops` on step bodies; self-sufficient step views |
| single-step discipline in agent memory                      | run-one-step frame on every delivery                           |
| params invisible to the engine                              | `param` declarations, rendered and validated                   |
| two round-trips for a step's commands                       | commands appended to the step view                             |
| include misses discovered mid-flight                        | `use` checked at parse                                         |
| dynamic include by param string                             | variants, all branches parsed                                  |
| probes without contracts                                    | `expect` vocabulary pinned per failure mode                    |
| JIT leak (bodies in the charter)                            | bodies never render into the charter view — structural         |
| drift across long cycles                                    | cycle frame restated per delivery inside the cycle             |
| engine/workflow version skew                                | unknown plan construct is a hard error                         |
| harness coupling on commands                                | commands stay a per-root override layer                        |

## Gaps

- The expectation checker is model-read until the flight record is structured; the grammar is machine-ready, the record is not.
- `variant` covers one real corpus pattern (keyed prose). Multi-param combinations are unmodeled; the corpus has none, so nothing speculative is built for them.
- Prose-slot conventions (`<folder>`, `<page path>`) and strict interpolation coexist; a lint could flag slots that shadow declared params. Not designed here.
- Authoring tooling (fmt, LSP) is specified by contract — pure parse, canonical layout — but not implemented in this study, per its scope.
- The visual designer's tree-to-diagram mapping is direct from the IR; the diagram-to-tree write path depends on the canonical formatter landing first.

## The Worked Example

`examples/04-distributed-systems/` carries the full proposal against `okf/compiler` and its runner:

| File                            | Demonstrates                                                                                                                  |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `compiler.qtm`                  | the seven-file workflow as one file: sections, `param`, plan with definitions, probes with expectations                       |
| `eval.qtm`                      | the runner in the same format: `kind inline`, selecting condition, `each` cycle, step definition referenced from two branches |
| `render/charter-compiler.md`    | what `leap({name: 'okf', routine: 'compiler'})` serves                                                                        |
| `render/step-compile-single.md` | the standalone step leap — the lookup fix                                                                                     |
| `render/step-recheck.md`        | a step inside the settle cycle — the lease frame                                                                              |
| `render/step-evaluate.md`       | commands appended from the override layer                                                                                     |
| `render/probes-compiler.md`     | what the runner's `probes` leap serves                                                                                        |

References: `docs/261210-01-control-grammer/01-spec.md`; `apps/loop/src/tools/loop/` (leap, loops, schemas, entries, kind); `apps/loop/src/core/` (markdown, ranker, datafile, renderer, prompts); `.agents/quantm/workflows/okf/compiler/**`; `.agents/quantm/workflows/core/eval/**`; `.agents/quantm/workflows/lean/code/probes.yaml`; `.agents/skills/qtm/references/inline.md`; `.agents/skills/qtm/references/step.md`; `reports/fps/02-step-n-lookup/examples/01-compiler-design/compiler.qtm`.
