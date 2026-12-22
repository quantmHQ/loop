# Language Design — the workflow source language (revision run)

Lens: language design, applied to the Quantm workflow corpus.

Sources read for this report: `docs/261210-01-control-grammer/01-spec.md`, the live workflows under `.agents/quantm/workflows/`, the engine surface under `apps/loop/src/tools/loop/`, the core under `apps/loop/src/core/`, `apps/loop/src/prompts/skills/qtm/references/step.md`, and `.agents/skills/qtm/references/inline.md`. No code outside that set was read. No other agents were consulted.

## The assignment

The control grammar — `step`, `cycle`, `condition` — was designed from the use case and holds. The template engine was chosen for its inheritance and proven grammar, and it served the corpus well past its design load. Probes, step-scoped commands, and param-driven variants accreted around it in whatever notation was nearest: TOML for commands, YAML for probes, Nunjucks conditionals for flow variants. Maintenance is now a multi-file, multi-format archaeology exercise.

This report breaks the language problem down from first principles and reconstructs a source language for the corpus. The constraints that govern the reconstruction, from the revision brief:

- The consumer — the flying agent — reads rendered prompts; as long as the DSL outputs a prompt, its source form is free to choose.
- Most workflows will be designed by LLMs themselves; a human "plumber" is the other author.
- Just-in-time delivery is the engine's USP and must survive.
- The current DX is broken: making sense of a step means opening another file; hover-render of a step inside the flow is the fix to aim for.
- A visual workflow designer is on the roadmap.
- The XML delimiters in most workflows are arbitrary markers — `mission`, `forbidden` and the rest are section names, not grammar.
- Hooks (custom functions) and remote agents arrive later.
- CUE was examined and rejected: not a language for end consumers.

The deliverable next to this report is a worked example — the `okf/compiler` workflow transcribed into the proposed format, with the prompts it renders to — under `examples/02-language-design/`.

## First principles

### A workflow is a prompt program

A Quantm workflow is a finite description of a conversation's control flow whose execution medium is an LLM reading instructions just in time. That definition carries three facts that shape everything downstream:

- The payload is prose. A step's instruction is markdown with section markers, not an expression or a call.
- The control plane is declarative. Guards are checkable statements in charter language; there is no evaluator (`01-spec.md`: "There is no evaluator."). The agent interprets; the engine delivers.
- The unit of delivery is the step, not the workflow. The charter is delivered once as a map; step instructions are delivered one at a time, future hidden.

Boundary: any proposed language must keep the step as the atomic delivery unit. If steps stop being individually addressable and renderable, just-in-time is gone.

### The executor is a reader, not an interpreter

The grammar's conditions and cycles are not executed by the engine — they are read and flown by the agent. This is the unusual design center of the system, and it liberates the language design: the semantics of a guard can remain natural language forever, because the only "evaluator" is a reader who understands English.

Consequence: the source language does not need expressions, types, or an operational semantics. It needs named nodes, containment, and statements-in-quotes. This is why CUE failed here — it solves constraint unification, a problem this system does not have, at the cost of a type algebra the end consumer must learn.

### Delivery is just-in-time; the source is not

The revision constraints separate two properties the current form fuses:

- JIT is a property of the delivery pipeline — what the agent receives and when.
- Wholeness is a property of the source — what the author reads and edits.

The current form gets wholeness wrong (the flow lives in one file, the bodies in others, the resources in two more formats) because it inherited JIT from the source layout: separate files per step, loaded separately at leap time. That coupling is the root DX failure. The reconstruction decouples them: one source document, compiled into just-in-time deliveries.

Precedent inside this repository: the working agreement already runs source-to-build this way for skills and workflows — "The seed is the single truth; derived content is build output, never a committed copy." The same discipline applies to prompts: the `.qtm` source is the seed; the rendered charter and step prompts are build output.

### The grammar is closed; the prose is open

The corpus states this precisely and the revision re-affirms it. The control grammar is three constructs and a fixed lever set (`01-spec.md`: "The grammar omits nothing."). The prose vocabulary around it — `identity`, `forbidden`, `mission`, `frame`, `expectations` — is open: each workflow names its sections what it means.

A source language must preserve this asymmetry. Closing the prose vocabulary (a fixed section set) would fight the corpus; opening the grammar (new control constructs per workflow) would destroy the tools. The line sits exactly where the current spec draws it.

### Four parties, four contracts

Every language-design decision below serves one or more of:

| Party                             | Reads               | Writes              | Needs                                                         |
| --------------------------------- | ------------------- | ------------------- | ------------------------------------------------------------- |
| The flying agent                  | rendered prompts    | nothing             | stable render shape, XML markers, one step at a time          |
| The LLM author                    | the source document | the source document | one file, closed grammar, round-trippable, no renumbering     |
| The human plumber                 | the source document | the source document | names, order, sentences — no expressions, no template algebra |
| The tools — engine, LSP, designer | the IR              | renders, edits      | static structure, addressable nodes, declared contracts       |

The current form serves the first party well and the other three poorly. The reconstruction keeps the first party's contract byte-close while moving the other three onto solid ground.

## Diagnosis: the current form

### The markers are not markup

The `<workflow>` block reads as XML but is not XML. `.agents/quantm/workflows/okf/compiler/charter.njk:22`:

```xml
<step name="classify" order="1" inline="true">Commission `okf/classify on <folder>` with only the record folder path. ...</step>
```

`<folder>` inside a text node makes the document unparseable by any conforming XML parser. This is not a defect of that one file — the pattern is everywhere (`<page path>` in the settle steps, `<target-slug>` in reroute). The "XML" is markers for the reader, not markup for a machine.

Consequence: no general-purpose parser can recover the flow from the corpus. Every tooling ambition — language server, hover-render, visual designer, step search — starts by needing a parseable grammar, and the current notation cannot provide one. This single fact retires the option of "just formalize the current XML": formalizing it would either change the prose (escaping `<` in instructions) or accept a non-language.

### The flow is split from its bodies

A dynamic step is a name in `charter.njk` and its instruction in `steps/<name>.njk`. Making sense of one step means opening another file; making sense of a workflow means holding N+1 files in mind. The DX complaint in the brief is exact.

The split also silently tolerates two failure classes: a charter referencing `steps/compile.njk` that does not exist fails only at leap time, in flight, as `not_found`; and a step page no charter references is dead weight, forever. Nothing validates the binding, because nothing can — the binding is by file-path convention (`apps/loop/src/tools/loop/leap.ts:31-43`), not by declaration.

### The template layer is unbound

Nunjucks is a general-purpose template engine, and the corpus uses all of it:

- `{{ okf }}` fact interpolation in prose — benign and useful.
- `{% include '_os/interpreter.njk' %}` shared fragments — benign and useful.
- `use: presets/{{ lens }}` parametric fragment selection — useful, hand-rolled.
- `{% if kind == 'create' %}...{% elif kind == 'refine' %}...` in `.agents/quantm/workflows/core/workflow/charter.njk:55-95` — two different `<workflow>` blocks emitted from one template, keyed on a param.

The last pattern is the load-bearing problem. The flow of `core/workflow` is a function of an unvalidated render context. No tool can index it, no designer can draw it, no lint can check it, because the structure does not exist until render time with the right params in hand.

Two further costs of the unbound template layer:

- Silent corruption. `apps/loop/src/core/renderer.ts:17-20` configures nunjucks with no guard against undefined variables; `{{ ofk }}` (a typo of `{{ okf }}`) renders as empty string. A prompt loses a load-bearing path and nothing fails. `apps/loop/src/tools/loop/leap.ts:245` dumps facts and params into the context without checking either.
- Two substitution systems. Prose interpolates `{{ okf }}` through nunjucks; command arguments substitute `{okf}` through `String.replaceAll` in the cmds resolver (`leap.ts:96-98`). One fact, two syntaxes, two code paths, and no way to move a fact from prose to a command line without learning both.

### Addressability is convention

A step exists if a file exists at `steps/<name>.njk`. Its identity is a filename; its levers (halt, cycle membership) are XML attributes in a different file; its commands are a TOML table in a third file keyed by its name as a string. Renaming a step touches three files in three formats, and misses are silent.

Search inherits the convention. `loops` ranks only files carrying frontmatter (`apps/loop/src/tools/loop/loops.ts:34-35`: "bare files (steps, notes) are never indexed"), and step pages carry no frontmatter by rule (`core/workflow/steps/step.njk`: "No frontmatter."). Therefore no search, anywhere, can find a step. The leap schema accepts `{name, routine, step}` (`apps/loop/src/tools/loop/schemas.ts:7-14`) — the call surface for step lookup exists; the discovery surface does not.

### The resources are scattered

The full workflow definition of `lean/code` lives in five files across three formats: `charter.md` (prose + XML), `steps/*.njk` and `steps/*.md` (eleven files), `cmds.toml` (TOML), `probes.yaml` (YAML). The engine resolves each through a different reader: templates through nunjucks, cmds through a TOML/YAML precedence walk (`apps/loop/src/core/datafile.ts:14-37`), probes through another. Five formats, four code paths, one workflow.

### Order is redundant state

Every element carries an explicit `order` attribute, and document order also exists. Two sources of truth for sequence means they can drift, and they cost maintenance when they do not: the corpus's own refine flow contains a step whose job is "Delete the removed step's page; renumber `order` around the gap" (`core/workflow/charter.njk:90`). The language makes its authors renumber by hand — the maintenance tax is enshrined as a step.

### The engine is blind to its own contract

The leap schema accepts any `params: Record<string, unknown>` (`schemas.ts:12`) and forwards it into the render context. Optional params exist in the corpus — `lens` on `lean/handoff`, `kind` on `core/workflow` — but only prose tells the agent they exist, and nothing tells the engine. The engine cannot validate a leap's params, cannot advertise them in search, cannot render them into a standalone step, and cannot warn when a required param is missing. `inline.md:42` teaches the per-leap param discipline in prose; the language enforces none of it.

### Summary

| Failure                      | Root cause in the current form                              |
| ---------------------------- | ----------------------------------------------------------- |
| unparseable flow             | pseudo-XML: markers that no parser accepts                  |
| multi-file archaeology       | step bodies split from the flow that sequences them         |
| flow not statically knowable | template conditionals emit structure (`{% if kind %}`)      |
| silent prompt corruption     | undefined variables render empty; two substitution syntaxes |
| dangling/orphan steps        | binding by path convention, validated only at leap time     |
| unfindable steps             | search indexes frontmatter files; steps carry none          |
| scattered resources          | TOML + YAML + njk + md, resolved by four different readers  |
| renumbering tax              | `order` duplicates document order                           |
| params blindness             | params are an open record, never declared                   |

## What the revision constraints decide

Each constraint in the brief maps to a design consequence. The mapping is the argument; the language in the next section is its output.

| Constraint                                                                            | Consequence for the source language                                                                                     |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| "As long as the DSL can output to a prompt, its form does not matter to the consumer" | design the source for the author and the tools; treat the render shape as a frozen contract, not a goal                 |
| "Most workflows will be designed by LLMs themselves"                                  | markdown-native document, closed grammar learnable from few examples, round-trippable reads and writes                  |
| "A plumber who wants to automate"                                                     | the vocabulary is names, ordinals, and sentences in quotes — no expressions, no types, no filters                       |
| "Just-in-time delivery is a must-have"                                                | source wholeness and delivery splitting are separate concerns; the compiler splits, the agent never sees the whole      |
| "Making sense of a step means opening another file"                                   | one file per workflow: flow, bodies, commands, probes, params                                                           |
| "Hovering a step inside the flow to render what the prompt becomes"                   | the flow must be statically extractable; per-node render must be a pure function of the source                          |
| "A visual workflow designer is on the roadmap"                                        | the flow is a serialization of a graph — nodes, containment, edges — not a program                                      |
| "The XML delimiters in most workflows are arbitrary"                                  | section names stay open; the render emits whatever markers the author's sections declare                                |
| "If possible — served by a language server"                                           | line-oriented, closed-keyword grammar: incrementally parseable, locally diagnosable                                     |
| "The system will consume hooks and support remote agents"                             | a declarative capability surface on steps (`call`, later `needs`) that tools can validate without executing             |
| "Nunjucks was chosen for inheritance"                                                 | keep composition, drop computation: fragment inclusion and structural override, no template conditionals over structure |
| "CUE rejected — not for end consumers"                                                | the win is what the language refuses, not what it can express                                                           |

## The reconstruction: one document, three strata

### The document shape

A workflow is one file: `workflows/<family>/<routine>.qtm` — for example `workflows/okf/compiler.qtm`. The document is markdown with three strata, each in the notation fit for its job:

````
---
description: Compiles one record folder into the wiki.
params:
  folder:
    doc: the record folder path to compile
    required: true
---

## identity

You are the knowledge graph compiler, delivering one record folder into the wiki.

## flow

```qtm
step classify
  Commission `okf/classify on <folder>` with only the record folder path.

step compile

cycle settle
  until
    every changed page passes lint with empty findings
  condition guard "any page has standing findings"
    step route
      For each failing page, resume its owning distiller session.
```

## step compile

Project the classification, then spawn the specialists. ...
````

- Frontmatter — YAML — carries the declarations: `description`, `kind`, `params`, `probes`, `extends`. Machine-facing, structured, already the corpus's notation for data.
- Prose sections — `## <name>` — carry the agent-facing instructions. The name is open; the render emits it as a marker.
- The flow fence — one ` ```qtm ` block — carries the closed grammar: the nodes, their levers, and inline bodies. This is the only part of the document that is a language.

Choice: three notations in one file, not one notation for everything. YAML frontmatter is the right shape for declarations; markdown is the right shape for prose; a closed line grammar is the right shape for the flow. The failure being corrected was never "several notations" — it was several notations in several files with no binding.

The `.qtm` extension is already the highest-precedence extension in the engine's walk (`apps/loop/src/tools/loop/entries.ts:23`, `EXT = ['.qtm', '.md', '.njk']`, ranked in order), and the one-file path `workflows/okf/compiler.qtm` already resolves to `{name: 'okf', routine: 'compiler'}` through the existing `name()` inversion (`entries.ts:58-77`) and the existing seek candidates (`leap.ts:36-42`, the folder-precedence candidate without `charter`). The layout requires no resolution-machinery changes to be reachable.

### The fence grammar

#### Node lines

A node line is `<keyword> <name>` at an indentation level:

```
step compile
cycle settle
condition guard "any page has standing findings from the prior round"
when "first round"
default
```

Keywords are closed: `step`, `cycle`, `condition`, `when`, `default`. The name is a kebab-case slug, exactly the identity it has today. A `condition` carrying `guard "..."` is the guarding form; a bare `condition` with `when`/`default` children is the selecting form — the two forms of the current spec, unchanged in semantics, distinguished by shape instead of by attribute presence.

#### Levers

A lever is a key with a value. Two forms:

```
cycle settle
  limit 3
  until "every changed page passes lint with empty findings — the linter owns closure"
  overflow
    mark any remaining failing page halted, carry its standing findings
    verbatim for the report, and proceed with settled pages
```

- Short form: `key "value"` or `key <number>` — one line, for short statements.
- Block form: `key` alone, value indented below — for the long charter-language statements the corpus actually carries (today's `overflow` and `carry` attributes run to a dozen clauses).

A block value may run to any length and hold any character — including `<`, backticks, and quotes — because it is prose below a keyword line, not text inside an attribute. This is where the fence grammar repairs what pseudo-XML could not: long statements and code-ish prose become legal by construction.

Lever values are always quoted or blocked. They are charter-language statements — the spec's "checkable statements" — never expressions. There is no grammar for them because there is no evaluator.

#### Children and bodies

Containment is indentation. The closed keyword sets, per parent:

| Parent                  | Levers (closed set)                                     | Children (closed set)            |
| ----------------------- | ------------------------------------------------------- | -------------------------------- |
| `step`                  | `halt`, `call`, `cmd` (future: `needs`)                 | none — deeper lines are the body |
| `cycle`                 | `each`, `until`, `carry`, `resume`, `limit`, `overflow` | `step`, `condition`              |
| `condition` (guarding)  | `guard`                                                 | `step`, `condition`, `cycle`     |
| `condition` (selecting) | —                                                       | `when`, `default`                |
| `when` / `default`      | —                                                       | `step`, `condition`, `cycle`     |

The disambiguation that makes this machine-decidable: steps have no children, so every line deeper than a `step` is body prose; cycles and conditions have no prose of their own, so every line deeper than them starts with a child keyword or a lever keyword. A body line that begins with the word "step" is still prose, because a step cannot contain a step. No sigils, no quoting of bodies, no ambiguity.

Cycle-in-cycle nesting remains forbidden (`01-spec.md:10`); in this grammar it is a compiler diagnostic, not a convention to remember.

`#` starts a comment line anywhere in the fence. Indentation is two spaces per level; tabs are a diagnostic.

#### Body binding

The load-bearing simplification. A step's instruction lives in one of exactly two places:

- Indented prose under the step line in the fence — the step is charter-visible. This is today's `inline="true"`.
- A `## step <name>` prose section later in the same document — the step is dynamic. This is today's `steps/<name>.njk`.

Rule: location is the lever. A body in the fence means the charter render carries it; a body in a section means the charter render elides it and the step leap delivers it. The inline/dynamic distinction survives with its full semantics — it is the gamification-sensitivity and token-economics decision the corpus already makes — but it stops being an attribute to maintain and becomes a place to put the body.

The binding is checkable in both directions: a `step` line with no body and no `## step <name>` section is a missing-body diagnostic; a `## step <name>` section with no matching fence node is an orphan diagnostic. The dangling-step and dead-page failure classes disappear at authoring time instead of failing silently in flight.

#### Order

There is no `order` lever. Document order is sequence order; the render computes ordinals per container and emits them into the `<workflow>` block the agent already flies. The author never numbers, never renumbers, and never carries a step whose job is renumbering.

### Declarations

#### params

The frontmatter declares the call contract:

```yaml
params:
  folder:
    doc: the record folder path to compile
    required: true
  lens:
    doc: the fidelity lens for the handoff presets
    values: [changelog, diagnosis]
```

The declaration feeds four consumers: the engine validates leaps against it (unknown param — diagnostic; missing required param — diagnostic), the charter render emits a `<params>` block so the agent sees the contract, `loops` can match workflows and steps by param name, and the standalone step render carries its step's needs. The prose discipline `inline.md:42` teaches ("pass them under the names the charter asks for, on every leap that needs them") becomes a checkable contract. The engine stops being blind; the plumber stops having to read prose to learn the signature.

#### probes

Workflow-level, frontmatter:

```yaml
probes:
  hello-world: write a hello world program
  typo-fix: fix the typo in the readme
```

Same resolution semantics as today (`leap probes`), one file, one format.

#### cmds

Step-scoped, on the step node in the fence:

```
step net-state
  cmd mechanical: python3 _cmds/mechanical.py --wiki {{ okf }} --changed
```

Same delivery semantics as today (`leap cmds` renders the manifest lines), but the command lives on the step it powers — the locality the TOML table keyed by step name was reaching for. The `{okf}` single-brace substitution is unified into the one interpolation syntax (next section); the `_cmds/` script directory survives as an implementation sibling (packaging question noted under Risks).

### Interpolation: closed and loud

One substitution syntax for the whole document — prose, lever values, cmd lines, `use` paths:

```
{{ okf }}    {{ adrs }}    {{ lens }}    {{ folder }}
```

Values come from exactly two places: engine facts and declared params. Rules:

- Interpolation is text substitution, nothing more. No filters, no expressions, no conditionals, no loops, no macros.
- Every reference must resolve — a fact or a declared param. `{{ ofk }}` is a diagnostic, not an empty string. This is a correctness fix over the current renderer, which silently corrupts prompts on typos.
- Undeclared params passed to a leap warn; declared params interpolated but not passed render empty with a diagnostic at authoring time (the LSP) and a warning at leap time.

The template Turing-tarpit is closed by construction. What Nunjucks was actually doing in this corpus — fact interpolation, fragment inclusion, preset selection — survives as three narrow, checkable mechanisms. What it could do but the corpus never needed — filters, arithmetic, loops, filters composition — is gone, and with it the class of templates whose structure cannot be known without executing them.

### Composition: use, call, extends

Three tiers, in the order the corpus justifies them.

#### use — fragments

A prose section whose content is a fragment include:

```markdown
## interpreter

use: _os/interpreter
```

Parametric selection — the `presets.njk` pattern (`lean/handoff/steps/presets.njk:5-14`), which today hand-rolls an `{% if %}` with an `{% else %}` fallback:

```markdown
## presets

use: presets/{{ lens }} lens changelog diagnosis

Release again with a named lens to load the artifact expectations.
Otherwise, continue with your own lens.
```

Rule: the `use:` line resolves through interpolation; when it resolves, the fragment's content renders in place of the line and everything after is dropped; when it does not, the lines after the `use:` line render as the fallback. The if/else behavior of the hand-rolled template, in one rule, with the fragment path checkable by tools.

#### call — commissions

A step lever declaring the sub-workflow it commissions:

```
step classify
  call okf/classify with folder
  Commission `okf/classify on <folder>` with only the record folder path. Hold the returned classification contract intact; never forward it whole.
```

The prose keeps carrying the commissioning instruction — render fidelity is the point — and the declaration adds what prose cannot carry: an edge the tools can use. The compiler validates the callee resolves (the not_found class of failure moves to authoring time), the visual designer draws a subgraph reference, go-to-definition jumps, and a future remote-agent router has a machine-readable dispatch point. Fan-outs declare their callees without per-spawn values:

```
step compile
  call okf/distill
  call okf/specs
```

The fan-out logic — once per leaf path, lens per concept, parallel across parents — is charter language in the body, exactly as today; the call list is the static truth of who gets commissioned.

#### extends — structural inheritance

The pattern `core/workflow/charter.njk` reaches for with `{% if kind %}`: two flows sharing most of their body. The middle ground between Nunjucks inheritance and YAML's flatness:

```yaml
extends: core/workflow/base
```

Proposed merge semantics, on the compiled graph, never on text: the child's prose sections replace same-named base sections; the child's fence nodes replace same-named base nodes in place; unmentioned nodes inherit in base order; new nodes append or carry `after: <name>`. This is `{% block %}` semantics with the merge unit being a named node instead of a text span — decidable, diagrammable, lintable.

Hypothesis: the create/refine pair is the only live case. The recommendation is therefore to design the semantics now, implement only when a second case appears, and transcribe `core/workflow` as two workflows sharing prose through `use` in the meantime. What the language refuses to do — today and permanently — is emit flow conditionally from a template. Static flow variation is workflow structure (two files, or an extends edge); dynamic flow variation is the grammar's own `condition` and `cycle`. Nothing hides structure behind a render context again.

### Static variation versus dynamic variation

The principle the whole composition section rests on:

| Variation                    | Where it lives                            | Decided by                    | Example                |
| ---------------------------- | ----------------------------------------- | ----------------------------- | ---------------------- |
| Static — which flow exists   | two workflows, `use` fragments, `extends` | the author, at authoring time | create vs refine       |
| Dynamic — which branch flies | `condition`, `cycle` guards               | the agent, in flight          | first round vs recheck |

Boundary: params may select fragments and extends targets; params may never select flow nodes. A param choosing between two charters is two workflows; a param choosing between two steps is a `condition` the agent flies. This is the line that keeps every workflow statically drawable, and it is the direct answer to the `{% if kind %}` pattern.

## Render targets

The render contract is the consumer's, and the consumer's contract is frozen: markdown with XML markers, the shapes `inline.md` and the corpus already fly. The compiler is the bridge from the new source to the frozen target.

### The charter prompt

`leap name=okf routine=compiler` renders:

- Frontmatter stripped (as today — `apps/loop/src/core/markdown.ts:23-39`).
- Each prose section as an XML-delimited block of its own name — `<identity>`, `<forbidden>`, `<mission>` — including sections whose source form today is a markdown heading (`lean/code/charter.md` flies as `## identity` today; the render normalizes to markers). The revision says the delimiters are arbitrary; uniformity wins.
- A `<params>` block from the declaration — new, additive, and the fix for params blindness on the agent side.
- The flow fence as today's `<workflow>` XML: nodes with `name` and computed `order`, levers as attributes with block values joined to one line, inline steps carrying their bodies, dynamic steps self-closing. Byte-close to the current charter render.

### The step prompt

`leap name=okf routine=compiler step=compile` renders the `## step compile` section body, interpolated, frontmatter-free — the same shape `steps/compile.njk` renders today. The JIT property survives: the charter render elides dynamic bodies; the step render delivers one.

New, cheap, and the fix for a real silent failure: the engine can now warn when a step leap omits a param the workflow declares as required, because the contract is declared.

### The standalone step prompt

The new capability. `leap name=okf routine=compiler step=compile` from a cold context — no charter read — renders the step body prefixed with a synthesized frame: the workflow one-liner, the step's position and neighbors, its cycle's `carry`/`until` in one line each, and the params contract. The `step.md` discipline ("Leap the loop's charter first. Leap the step page next. Run one step, stop.") stops being a hope about agent behavior and becomes a delivery mode the engine guarantees: the step page arrives self-contained.

### The lookup surfaces

- `leap cmds` — from the fence's `cmd` levers; same line shape as today.
- `leap probes` — from frontmatter; same line shape as today.
- `loops` — gains step-granular entries. The compiler emits one index source per step node: id `okf/compiler/compile`, desc from the body's first line, body from the step section. The ranker needs no changes (`apps/loop/src/core/ranker.ts:55-91` ranks page-shaped sources); the leap schema already accepts `{name, routine, step}` matches (`schemas.ts:7-14`). "Find me the step that resumes lint sessions" becomes an answerable query.

## What the language forbids

The value of a small language is its refusals. The fence grammar refuses:

- Expressions, types, evaluators — guards are sentences; the agent interprets.
- Template conditionals over structure — flow is never a function of a render context.
- Filters, macros, loops in the template layer — interpolation is text substitution.
- Cycle-in-cycle — a diagnostic, per the spec's own nesting rule.
- New control constructs — the grammar is frozen at `step`, `cycle`, `condition`; extension happens by new levers on existing nodes (`cmd`, `call`, later `needs`), never by new control vocabulary.
- Escaping in prose — a body or block lever value holds any character; nothing in the source needs `<` written differently than it is spoken.

## Semantics preserved from the current grammar

| Current (`01-spec.md`, corpus)                               | Proposed (`.qtm`)                          | Notes                                     |
| ------------------------------------------------------------ | ------------------------------------------ | ----------------------------------------- |
| `<step name="compile" order="2"/>`                           | `step compile` + `## step compile` section | order computed from document order        |
| `<step name="x" inline="true">body</step>`                   | `step x` + indented body in the fence      | location is the lever                     |
| `halt="reason"`                                              | `halt "reason"` lever                      | terminates after the step, unchanged      |
| `each` / `until` / `carry` / `resume` / `limit` / `overflow` | same keys, short or block form             | one lever per line; values verbatim       |
| guarding `condition` with `guard="..."`                      | `condition guard "..."` + children         | unchanged semantics                       |
| selecting `condition` with `when`/`default`                  | `condition` + `when`/`default` children    | first match; `default` required           |
| `steps/<name>.njk` dynamic load                              | `## step <name>` section                   | missing/orphan binding diagnosed          |
| `cmds.toml` `[step.cmd]` tables                              | `cmd` levers on the step node              | `{okf}` unified to `{{ okf }}`            |
| `probes.yaml`                                                | frontmatter `probes:`                      | unchanged delivery                        |
| frontmatter `description`, `kind`                            | frontmatter `description`, `kind`          | unchanged                                 |
| `{% include %}` fragments                                    | `use:` section directive                   | checkable, with fallback rule             |
| `{% if param %}` presets                                     | `use: presets/{{ lens }}`                  | selection by interpolation, not branching |
| `{% if kind %}` flow variants                                | two workflows + `use`, or `extends`        | structure never emitted conditionally     |
| params: open record                                          | declared `params:` contract                | validated, advertised, rendered           |

Nothing in the control grammar changes. The cockpit (`inline.md`) needs no edit: the rendered `<workflow>` block it teaches is the render target, and the render target is frozen.

## Tooling the grammar enables

### Hover-render

The request in the brief: hover a step inside the flow and see the prompt it becomes. The fence grammar makes this a pure function: parse the document, take the hovered node, render it — charter-context elision for a dynamic step, inline body for an inline step, facts and declared params substituted or shown as placeholders. It works because the flow is statically extractable and the body binding is declared. In the current form, the same hover would require rendering the whole charter template and then parsing pseudo-XML out of the result, per param combination.

### The language server

Line-oriented, closed-keyword, indentation-nested: the fence is a small tree-sitter grammar, injected into markdown alongside the YAML frontmatter. What the LSP serves:

- Outline — the fence skeleton plus step sections; a 300-line workflow folds to its flow.
- Diagnostics — the validation suite: unknown lever, unknown keyword, cycle nesting, missing body, orphan section, unresolved `call` target, unresolved `use` path, undeclared interpolation reference, tab indentation.
- Go-to-definition — `call okf/distill` to `workflows/okf/distill.qtm`; `use: _os/interpreter` to the fragment.
- Rename — a step node and its bound section move together; today the same rename touches a charter attribute, a filename, and a TOML key, in three formats, with silent misses.
- Completion — the closed keyword sets per parent; lever names by node type.

### The visual workflow designer

The compiled IR is the graph: nodes, containment, sequence edges, `call` edges. The designer edits the graph; the serializer writes the canonical fence back; text edits re-parse. Round-trip is decidable because the grammar is closed — the designer cannot emit an unparseable workflow, and the author cannot hand-write one the designer cannot draw. Prose sections render as property panels; the fence is the drawing's text form. This is the "grammar should enable the visual designer" constraint satisfied by construction rather than by hope.

### Step search

Covered under render targets: the compiler emits step-granular index sources; `loops` returns `{name, routine, step}` matches the leap schema already accepts. The two problems in the brief — no lookup for a single step, no way to run one outside a workflow — share one root (steps are not entities), and one fix (steps become declared, bound, indexed nodes with a standalone render).

## Future fit

### Hooks

A step declares the tools it needs: `needs okf.search docs.show`. The engine validates availability per connection, the render carries it as the step's power-ups alongside `cmd` lines, and the remote or harness-constrained case fails at authoring time with a named step and a named tool — the failure mode the current `when-it-breaks` section asks the agent to diagnose in flight.

### Remote agents

The `call` lever is the routing point: `call okf/distill agent: remote-distiller` keeps the local prose render identical while the engine dispatches the commission elsewhere. The declaration is what makes the dispatch machine-readable; the prose stays what the flying agent reads. Declared `params` are the remote caller's contract — commissioning a workflow stops requiring reading its prose.

### Eval flights

`core/eval` carries `cmds.toml` today; in the one-file form its commands are `cmd` levers on the evaluate step. Nothing new is required — which is itself the signal the grammar is closed at the right altitude.

## Migration

Proposed sequence, each step independently verifiable:

- Transcribe mechanically. Charter `<workflow>` block to fence; `steps/<name>.njk` bodies to `## step <name>` sections verbatim; `cmds.toml` tables to `cmd` levers; `probes.yaml` to frontmatter. The mapping table above is total — the grammar was derived from the corpus, so the corpus maps onto it without residue.
- Verify by render-diff. For each workflow, render charter and every step through the old path and the new compiler; the goldens must match except the two known deltas: the added `<params>` block and the marker normalization of heading-style sections.
- Coexist during rollout. `.qtm` already outranks `.md`/`.njk` per base name in the walk (`entries.ts:100-107`), so a transcribed workflow can land file-by-file beside untranscribed neighbors; the resolution machinery is unchanged.
- Retire the general template layer last. Nunjucks remains for the fragments and skills the bundle renders until those transcribe too; the workflow corpus stops depending on it first.

Out of scope here: the transcriber and compiler are code, and this report writes no code. The worked example is the contract they would build to.

## Risks and open questions

- One-file size. `lean/code` transcribes to roughly 350 lines. Hypothesis: folding plus the LSP outline keeps that navigable; the DX complaint was cross-file indirection, not length. Open: if a workflow outgrows one file, the sanctioned split is a fragment (`use`), not a return to per-step files.
- Quote discipline. Short-form lever values quote with `"` and must not contain newlines; the block form covers everything long or awkward. Lint rule: prefer block form past one line.
- `extends` merge ambiguity. In-place replacement plus `after:` positioning is proposed, not validated against a second live case. Keep unbuilt until one appears.
- `_cmds` packaging. One file per workflow removes the workflow folder that today holds `_cmds/`. Candidate: `workflows/<family>/_cmds/` shared by the family. Open; the worked example keeps `mechanical.py` referenced as it is today.
- Marker normalization. `lean`-family charters fly today with markdown-heading sections; the compiler would render them as XML markers. Consumer-neutral per the revision's own constraint, but the render-diff goldens must carry it, and pilots should re-gold the corpus once.
- The render adds a `<params>` block. Additive and required for the blindness fix; flagged as a known golden delta.
- Authoring errors on indentation. LLMs and humans both fumble indentation occasionally. The closed keyword sets make mis-indentation locally diagnosable (a `step` under a `step` is a diagnostic by rule), which is the mitigation.
- Steps as entities change `loops` results. Step-granular matches enlarge the search surface; the `Matches` shape already carries `leap`, and `kind` may need a step variant or may read as `agent`. Open schema question, small.

## Verdict

The middle ground the brief asks for exists, and it is not a new notation — it is the current document, tightened. Keep the markdown charter, the open prose sections, and the XML render contract exactly as the corpus flies them. Pull the flow out of pseudo-XML into a closed, line-oriented fence grammar that a parser, a language server, and a visual designer can all read. Pull the bodies, the commands, the probes, and the params into the same file, so a workflow is one document a plumber can read top to bottom. Demote the template engine from author of structure to guest of prose: interpolation stays, fragments stay, conditional structure is refused. Let order be line order, let the compiler emit the ordinals, and let the engine validate the bindings and the param contracts the corpus currently trusts to prose.

The control grammar is untouched — three constructs, charter-language guards, no evaluator. The just-in-time pipeline is untouched — charter once, one step at a time, future hidden. What changes is who can read the source: today, only an LLM reading rendered prose and a maintainer holding five files; after, the author in one document, the tools in one IR, and the plumber in a language whose whole vocabulary is a name, a place in line, and a sentence in quotes.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar spec
- `.agents/quantm/workflows/` — the live corpus; `okf/compiler/`, `lean/code/`, `lean/handoff/`, `core/workflow/` cited throughout
- `apps/loop/src/tools/loop/` — `entries.ts`, `leap.ts`, `loops.ts`, `schemas.ts`, `kind.ts`
- `apps/loop/src/core/` — `markdown.ts`, `renderer.ts`, `datafile.ts`, `ranker.ts`
- `apps/loop/src/prompts/skills/qtm/references/step.md` — the run-one-step discipline
- `.agents/skills/qtm/references/inline.md` — the cockpit; the consumer-side grammar reference
- `examples/02-language-design/` — the worked example this report argues from
