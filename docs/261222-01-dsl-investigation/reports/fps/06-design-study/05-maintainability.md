---
title: Design Study — Maintainability
description: The .qtm format — one file per routine, an HCL profile, a compile seam that preserves JIT delivery, and a first-class testing story
---

# Design Study — Maintainability

## The Lens

You inherit what others abandon. Your only reader is the engineer who arrives two years late, with no context and a deadline. That reader will not read the source of the engine, will not know Nunjucks, and will not have the author of the workflow on call. Whatever the format decides, that person has to answer three questions from the file alone:

1. What does this workflow do, and what is it forbidden from doing?
2. What happens on the fourth round of this cycle when lint still fails?
3. If I change this line, what breaks — and will I find out before I pay for a flight?

Maintainability, in this lens, is not elegance. It is the cost of the first hour of that engineer's day. Every design decision below is measured against it.

## Scope and Contract

Inputs read for this study: the control grammar spec (261210-01), the live workflow corpus (`.agents/quantm/workflows/`), the engine's MCP surface (`apps/loop/src/tools/loop/`), the render core (`apps/loop/src/core/`), the step discipline (`step.md`), the runtime grammar reference (`inline.md`), and the HCL-style exploration from the step-and-lookup study (`02-step-n-lookup/examples/01-compiler-design/compiler.qtm`).

The contract, as handed over:

- The DSL compiles to prompts. The consumer is an LLM; markdown and XML delimiters are both fine. The form matters to the author, not the consumer.
- Just-in-time delivery is a must-have; it is the engine's USP.
- The current DX is broken: making sense of a step means opening another file.
- Hover-render of a step, and a future visual workflow designer, must be enabled by the grammar.
- The XML delimiters in most workflows are arbitrary markers.
- The testing story — `probes.yaml` and `core/eval` — is a first-class subject; the prior studies never explored it.
- The construct holding `step`, `cycle`, `condition` needs a name. "Control" is disliked.
- CUE was examined and rejected. A custom DSL is acceptable.

## First Principles

### The System Is a Compiler With a Delivery Protocol

Strip the vocabulary and the system is two things:

- A compiler: workflow definitions in, prompts out.
- A delivery protocol: the flight sees the charter (the map) at round zero, then one step artifact per leap. Future instructions are hidden until asked for.

Everything maintainable follows from keeping those two apart. The delivery protocol is the product; the definition language is a means. A format that confuses them — by making the authoring form also the delivery form — inherits the constraints of both and the freedoms of neither.

### Two Readers, One Source

The flight reads artifacts. It does not care whether the source was XML, YAML, or a paper tape, as long as the artifact is markdown-ish with stable delimiters. The author reads and writes source. The author is usually an LLM (the corpus is written by `core/workflow`), sometimes a human.

Today's format serves neither reader well: the author faces a scattered file zoo, and the flight consumes artifacts that embed authoring machinery (Nunjucks logic, frontmatter, extension precedence).

Proposal: give the author a single structured source, and compile it to the artifacts the runtime already consumes. The flight's world does not change. The author's world becomes one file.

### The Five Concerns

Every routine in the corpus expresses the same five concerns, derived by inspection of all live workflows:

| Concern      | Contents                                                                                                                 | Where it lives today                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| contract     | description, kind, identity, forbidden, mission                                                                          | charter frontmatter + charter prose sections                                |
| flow         | the `step` / `cycle` / `condition` tree                                                                                  | the `<workflow>` XML block in the charter                                   |
| instructions | step bodies                                                                                                              | split: inline bodies in the charter XML, dynamic bodies in `steps/<name>.md | .njk` |
| bindings     | facts (`{{ okf }}`, `{{ adrs }}`), params (`kind`, `lens`), commands (`cmds.toml`), includes (`presets/`, `_loader.njk`) | scattered across four file kinds and prose convention                       |
| tests        | probes (flights)                                                                                                         | `probes.yaml`, present for exactly one routine in the corpus                |

The scatter is not incidental. Each concern accreted its own file kind when it evolved. That is how the corpus reached seven file kinds (`charter.md`, `charter.njk`, `steps/*.md`, `steps/*.njk`, `cmds.toml`, `probes.yaml`, `_cmds/*.py`) across three directories for a single routine.

### Delivery Is Not Authoring

The critical observation: `inline` is a delivery lever, not an authoring distinction. A step's body is written once; the lever decides when the flight receives it — with the charter (round zero) or on its own leap (just in time).

Today the two are conflated with file location: inline bodies live in the charter XML, dynamic bodies live in `steps/` pages. This is why making sense of a step means opening another file, and why renaming a step means editing two places and hoping the miss is caught before a paid session fails with `not_found`.

Principle: one body, one home, two delivery times. The author always writes the body under the step. The compiler decides what ships in which artifact.

### What Maintainable Means Here

Seven principles, each derived from a failure the corpus or the engine exhibits today:

1. Locality — every fact has one home; answering a question about a routine opens exactly one file.
2. Visibility — every fact the runtime acts on is machine-visible. Discipline prose is not machine-visible.
3. Loud authoring — failures surface at parse, lint, or hover time, not inside paid sessions.
4. Stable runtime contract — the flight-facing grammar (`inline.md`, the XML flow) changes slower than authoring fashion; artifacts are the interface.
5. Round-trip — tools can format, outline, rename, and visually edit the source without lossy transforms.
6. Closed core, open vocabulary — the engine lints a small closed keyword set; everything else passes through to the prompt verbatim.
7. Deterministic renders — same source, facts, and params produce the same artifact. Renders are pure functions; that is what makes them testable without flying.

## The Current State, Measured

### The Scatter Inventory

`okf/compiler`, a mid-sized routine: `charter.njk` (61 lines) plus six step pages, all dynamic (the inline steps — `classify`, `route`, `check`, `recheck`, `aggregate` — have no pages). To answer "what does the `settle` cycle do on a failing page?" the reader opens `charter.njk` (cycle, guards, inline `route`/`check`/`recheck` bodies) — acceptable. To answer "what does the `compile` step actually tell the specialist?" the reader opens `charter.njk` for the name and order, then `steps/compile.njk` for the body. The charter says `<step name="compile" order="2"/>` and nothing else.

### The Invisibilities

- Params: `params: z.record(z.string(), z.unknown())` in the leap schema. The engine accepts any map and renders it into the template. Nothing tells the agent, the tooling, or the searcher which params exist, which are required, or what they accept. The discipline lives in prose ("Every leap carries `params: { kind: ... }`") — invisible to the machine.
- Steps: `loops` indexes only files with frontmatter ("Frontmatter marks loop material — bare files (steps, notes) are never indexed"). Step pages carry no frontmatter by authoring rule. Steps are therefore unsearchable. Inline steps have no page at all and are not leapable — `seek` looks for `steps/<name>`, which does not exist for them.
- Includes: `presets.njk` computes a template path from the `lens` param and includes it. A wrong param value surfaces as `template not found` at flight time, in a paid session.
- Commands: a step's commands live in `cmds.toml` keyed by step name. The connection between the step prose and its command table is convention.

### The Silent Failures

- Extension precedence: one entry per base name, `.qtm` outranking `.md` outranking `.njk`. A leftover `charter.njk` beside a migrated `charter.md` shadows silently.
- Step rename drift: rename a step in the charter, forget the page, and the failure is `not_found` mid-flight. The engine's nearest-entry hint helps the agent recover, but the session already paid for the confusion.
- Order is hand-maintained. The refine flow's remove step renumbers `order` around the gap by hand; every insert renumbers everything after it.

### The Handover to This Study

The step-and-lookup study's HCL exploration (compiler.qtm) reads better than the XML and XML/markdown forms. Confirmed. Its shortcomings, from this lens:

1. It is a flat charter, not a compile source. Rendered as-is, every step body ships at round zero — just-in-time delivery is broken. The exploration never separated source from artifact.
2. Raw prose sits directly inside blocks. Prose lines beginning with a block keyword are ambiguous to parse; bodies have no terminator, so a missing brace is a distant error; nested blocks force indentation surgery on prose.
3. `order` is authored by hand. Same renumbering pain as XML.
4. Params, commands, probes, tests, includes — the other four concerns — are absent.
5. No path to a language server: the composite of HCL blocks and free prose-in-braces is not round-trippable by tools.

The reconstruction keeps its reading quality and fixes all five.

## The Reconstruction

Proposal, in one sentence: one `.qtm` file per routine, written in an HCL profile, compiled in memory to the exact artifacts the runtime consumes today — charter artifact, step artifacts, probe listing — with validation, tests, and hover all served by the same compile.

Boundaries, stated assertively:

- The runtime contract does not change. `inline.md` (the cockpit), the XML flow rendering, the leap surfaces, and the JIT protocol stay as they are. The flight cannot tell whether a routine was authored in `.qtm` or in `.njk`.
- One artifact change is made deliberately: step artifacts prepend a digest of `mission` and `forbidden`. Justified below.
- Just-in-time delivery is preserved by the compile seam, not by file separation. The charter artifact elides non-inline bodies; the step artifacts carry them.

```mermaid
graph TD
    A[workflows/okf/compiler.qtm] --> B[parse]
    B --> C[validate]
    C --> D[charter artifact<br/>head + flow skeleton<br/>inline bodies only]
    C --> E[step artifacts<br/>digest + body + commands]
    C --> F[probe listing]
    C --> G[loops index records]
    D --> H[leap name routine]
    E --> I[leap name routine step]
    F --> J[leap probes]
    G --> K[loops query]
```

### Why HCL

HCL is the shape the user's suggestion sketches, and it is the right shape on its own merits:

- Block-with-label grammar (`block label { ... }`) round-trips. Outline, rename, format, and visual editing are lossless on block grammars; they are not on markdown-in-XML.
- Heredoc string values (`<<~TAG`) are the proven answer for long prose as attribute values. Explicit terminators make missing-delimiter errors local and loud.
- LLMs write HCL fluently; it is among the most-represented configuration grammars in training data. The authoring population here is mostly LLMs.
- A language server is feasible: tree-sitter-hcl exists; terraform-ls proves the profile-over-grammar pattern.
- The engine already anticipates the extension: `entries.ts` lists `.qtm` ahead of `.md` and `.njk`, and a file at `workflows/lean/code.qtm` resolves today through `seek` and `name` to `leap { name: 'lean', routine: 'code' }` without touching the entry model. The path is reserved; only the render branch is new.

## The Grammar (QTM)

An HCL profile with a closed keyword set. Values: strings (double-quoted), numbers, booleans, lists of strings, heredocs, references. Interpolation inside any string: `{{ okf }}`, `{{ adrs }}`, `{{ param.<name> }}` — a closed expression set; no filters, no arithmetic, no logic. Unknown variables are a lint error.

### File Layout

A routine is `<family>/<routine>.qtm` under the workflows root: `workflows/lean/code.qtm`, `workflows/okf/compiler.qtm`. The family folder keeps asset directories (`presets/`, `_cmds/`). The `steps/` directory disappears; its content moves under the steps.

### The Workflow Head

```hcl
workflow compiler {
  description = "Compiles one record folder into the wiki."
  kind        = "agent"

  identity = <<~P
    You are the knowledge graph compiler, delivering one record folder into the wiki.
    The work item is the record folder path.
  P

  forbidden = [
    "Never read a record document or write a wiki page.",
    "Never edit, summarize, or fill gaps in specialist reports, contracts, or lint findings.",
    "Never ask the human.",
    "Never fix, grade, or settle a page yourself.",
    "Never spawn a fresh lint session for a recheck.",
  ]

  mission = <<~P
    Deliver one record folder into the wiki.
    Every changed page must be settled or halted with its findings verbatim.
  P

  flow = "compile"   # binding; a single-flow file may omit it
}
```

- `description` is required; it feeds `loops` search and the match listing.
- `kind` is `"agent"` (default) or `"inline"`, mapping today's frontmatter kind.
- `identity`, `mission` are heredocs; `forbidden` is a list of single-statement rules — each rule independently addressable and countable by lint.
- Custom sections are open vocabulary: any other attribute with a heredoc, list, or string value renders as a section of that name, in source order. The core set is closed (`description`, `kind`, `identity`, `forbidden`, `mission`, `flow`, `param`); everything else passes through.
- The charter render normalizes section delimiters (XML tags for named sections) — one renderer constant, not a per-author choice. Today's corpus mixes `## headings` and `<tags>` for the same sections; the scatter ends at compile.

### Params, Declared

```hcl
workflow handoff {
  param lens {
    description = "The fidelity lens the handoff flies under."
    values      = ["changelog", "diagnosis"]
    required    = false
  }
}
```

The fix for the engine's param blindness. The engine can now: reject undeclared params on leap, state required ones in the charter artifact, offer completion in the language server, and validate `switch` and interpolation references. The charter artifact gains a rendered `<params>` section, so the in-flight agent knows what it may pass without reading prose.

### The Flow

```hcl
flow compile {
  step classify {
    inline = true
    instruction = <<~P
      Commission `okf/classify on <folder>` with only the record folder path. Hold the returned classification contract intact; never forward it whole.
    P
  }

  step compile {
    instruction = <<~P
      Project the classification, then spawn the specialists. ...
    P
  }

  cycle settle {
    until    = "every changed page passes lint with empty findings — the linter owns closure"
    carry    = "per changed page: its lint session, standing findings, owning distiller session, and Index Delta"
    resume   = "at route — process only pages with standing findings; recheck resumes their existing lint sessions"
    limit    = 3
    overflow = "mark any remaining failing page halted, carry its standing findings verbatim for the report, exclude it from aggregation, and proceed with settled pages"

    condition "any page has standing findings from the prior round" {
      step route {
        inline = true
        instruction = <<~P
          For each failing page, resume its owning distiller session ...
        P
      }
    }

    condition {
      when "first round" {
        step check {
          inline = true
          instruction = <<~P ... P
        }
      }
      default {
        step recheck {
          inline = true
          instruction = <<~P ... P
        }
      }
    }
  }
}
```

- `flow` blocks are top-level and named. A file with exactly one flow needs no binding; otherwise the head binds one: `flow = "compile"`, or `flow = param.kind` when a param selects the flow (`core/workflow`'s create/refine pair becomes two named flows selected by the `kind` param).
- `order` is not authored. The compiler derives it from source position, renders it into the artifact, and the agent flies it. Hand-maintained numbers and the renumber-around-the-gap chore are gone; gaps are impossible by construction.
- Step labels are required and unique across the whole flow tree; cycle labels are required; conditions take an optional label.
- A labeled condition is the guarding form — the label is its guard, children are constructs. An unlabeled condition is the selecting form — `when "<guard>"` blocks plus a required `default`. The two forms may not mix, exactly as the control grammar spec mandates; this is a lint rule, not a convention.
- Guards remain checkable statements in charter language, checked by the agent. Boundary: the engine never evaluates guards. The engine selects only on declared facts (param values) — see `switch`.
- `limit` is required on every cycle. Every cycle in the corpus sets one; runaway is the cycle failure mode.
- `instruction` is the single home of a step's body. `inline = true` delivers it with the charter; otherwise it is elided from the charter and delivered on the step's leap. `halt = "reason"` terminates after the step, as today.

### Render-Time Selection

```hcl
step one-test {
  switch param.kind {
    case "eval" {
      instruction = <<~P
        The flight is the test. ...
      P
    }
    case "deterministic" {
      instruction = <<~P
        The commands run green, and a test exists that fails when the new logic breaks. ...
      P
    }
    default {
      instruction = <<~P ... P
    }
  }
}
```

This replaces the corpus's actual Nunjucks conditionals (`{% if kind == 'create' %}` in `core/workflow`, the three-way `one-test.md`). It is composition, not evaluation: the engine matches a declared param's value at render time; guards stay with the agent. Lint checks `case` values against the param's declared `values`.

### Includes

```hcl
step presets {
  include = "presets/{{ param.lens }}"
}
```

Fragments are plain markdown files under the family folder, with the same closed interpolation set. A param-driven path is now declared: the param's `values` enumerate the reachable fragments, and lint resolves every one of them before a flight can pay for the miss. `_loader.njk` and the presets folder collapse into this mechanism.

### Commands, Declared In-File, Defined Per-Root

```hcl
step evaluate {
  commands = ["ledger", "jq"]
}
```

`cmds.toml` stays exactly where it is — per-root, first-root-wins, harness-pinned. Commands belong to the repo that declares them; the loop never changes. What changes is visibility: the step declares which command names it expects, the engine validates that at least one root resolves them, and the step artifact renders the resolved table for that step inline — retiring the `<commands>` prose discipline (`leap({ cmds: ... })` remains for ad-hoc fetches). Declared in the source, defined in the environment.

### Probes, In-File

```hcl
probe happy-folder {
  request = "compile the record folder docs/261210-01-control-grammer"
}
```

Probes are the workflow's own flight tests; they version with the flow they exercise. Today's `probes.yaml` (name→request, first-root-wins) moves into the routine's `.qtm`; the `leap({ probes })` surface returns the same listing it returns today.

### Inline Tests, In-File

```hcl
test "charter carries the mission" {
  render = "charter"
  contains = "Deliver one record folder into the wiki."
}

test "dynamic bodies stay out of the charter" {
  render = "charter"
  not_contains = "Project the classification, then spawn the specialists."
}

test "compile step renders resolved" {
  render = "step:compile"
  contains = "Delegation failed: missing or invalid Index Delta."
  not_contains = "{{"
}
```

Rust's inline tests live beside the code, run locally, and are deterministic. These follow the shape: assertions on rendered artifacts, run by the engine's test command (no flight, no session, no cost). `contains` / `not_contains` are the assertion vocabulary; `render` selects the artifact; `params` and `facts` may be pinned per test. What cannot be inferred structurally — that the mission survives compilation, that elision holds, that interpolation resolved — is exactly what these assert.

### Keyword Rent

Every keyword pays rent against a named failure mode:

| Keyword                                             | Failure mode it removes                                                        |
| --------------------------------------------------- | ------------------------------------------------------------------------------ |
| `workflow`                                          | contract scattered across frontmatter and prose                                |
| `flow`                                              | the shape being unnamed, unaddressable, un-outlinable                          |
| `step` / `cycle` / `condition` / `when` / `default` | unchanged from the control grammar spec; carry its failure-mode tables forward |
| `switch` / `case`                                   | template conditionals invisible to tooling, failing at flight                  |
| `param`                                             | engine-blind params (`z.unknown`), prose-discipline discovery                  |
| `include`                                           | dynamic template paths resolving to `not_found` in paid sessions               |
| `probe`                                             | flight tests versioned apart from the flow they test                           |
| `test`                                              | render regressions discoverable only by flying                                 |

## The Compile Pipeline

- No build step, no derived files in git. The engine parses and renders per request, in memory, per connection — the same no-build property Nunjucks rendering has today. There is no manifest to stamp and no freshness to check; the source is the only committed artifact.
- Parse: tree-sitter (HCL profile) or an equivalent block parser. Parse errors name the file and line.
- Validate: the lint set — unique step labels, closed keyword core, `case` values within declared `values`, interpolations resolve, includes resolve, `limit` present, condition forms unmixed, `default` present on selecting conditions, declared commands resolvable in at least one root, probes reference no undeclared params.
- Render: pure function of (source, facts, params). Charter artifact, step artifacts, probe listing, loops records — four projections of one parse.
- Entry model: unchanged. `seek` and `name` already resolve `workflows/<family>/<routine>.qtm`; `leap` gains a compile branch for `.qtm` files while Nunjucks keeps serving legacy `.md` / `.njk` during migration.
- The charter artifact renders the flow as today's XML (`<step name="compile" order="2"/>` for elided steps, bodies inline for `inline = true`), so `inline.md`'s cockpit remains the flight's only grammar reference. The authoring reference — a skill reference teaching QTM — is a separate, new document read by authors, not by flights.

## Naming the Flow Construct

Verdict: `flow`.

| Candidate  | Rejected because                                                                |
| ---------- | ------------------------------------------------------------------------------- |
| `control`  | disliked by the product owner; also overloaded (control plane vs. control flow) |
| `plan`     | collides with `lean/code`'s `plan` step                                         |
| `route`    | collides with `okf/compiler`'s `route` step                                     |
| `arc`      | the OKF corpus already uses "arc" for curator rows                              |
| `chart`    | reads as a charter fragment; invites confusion                                  |
| `run`      | a verb; collides with the "run one step" discipline                             |
| `pipeline` | ops connotation the corpus never uses                                           |

`flow` is the term the corpus already uses for the construct: the eval report asks for "the current flow + instructions"; the grammar spec says "the flow continues past the condition." No collisions exist in the corpus, the engine, or the cockpit. The rendered artifact keeps the `<workflow>` wrapper tag — that is the runtime contract, and it does not change.

## The Testing Story

Three layers, ordered by cost:

### Layer 0 — Validation (Free, Automatic)

Every `leap`, `loops`, and test run parses and validates the file first. A malformed routine cannot be flown at all: the failure is `isError` with file and line, before any session starts. This is the compiler-as-linter. Today's corpus failures — step rename drift, preset path misses, mixed condition forms — surface here.

### Layer 1 — Inline Tests (Free, Deterministic)

The `test` blocks above. They pin the render: the mission survives, elision holds, interpolation resolves, the error contracts ("fail fast" strings) stay in the prompt. They run in the engine process against facts and params pinned per test. A workflow with tests can be refactored by the two-years-late engineer with the same safety a test suite gives code.

### Layer 2 — Probes and Flights (Paid, Behavioral)

`probes` move in-file; `core/eval` is unchanged in its flight pattern: validate, fly each probe (or the given request) in the loop's own session, evaluate from the harness ledger, report per-step cost and observed failures. What improves:

- Probes version with the flow. The diff that changes the settle cycle now shows the probes in the same review; they cannot silently drift a version behind.
- The evaluator can read the parsed structure — the step list in "loop step order" comes from the compiled flow, not from reconstructing it out of the flight record alone.
- The bill is stated before launch, exactly as the eval charter demands; layer 0 and 1 are free precisely so that the paid layer is spent only on behavior.

The pyramid: many inline tests, few probes, deliberate flights. A plumber automating a task writes no tests and still gets layers 0 and 2; an engineer inheriting a broken routine adds layer 1 before touching anything.

## The DX: Hover, Lookup, Search

### Run One Step, Outside a Workflow

Today: the discipline (`step.md`) says leap the charter, leap the step page, run one step, stop. The engine offers no step search (`loops` skips frontmatter-less files), and inline steps are not leapable at all (`seek` finds no page for them).

After: every step — inline or dynamic — is leapable, because every body has a home in the file. The step artifact is self-contained: it prepends a digest of `mission` and `forbidden`, so a step leapt outside a workflow carries its contract with it. The discipline shrinks to: leap the step, run one step, stop.

The digest is the one deliberate artifact change. Cost: roughly 60–90 tokens per step leap. Justification: the engine's stated design is to "reorient the session, filter, reteach where necessary in step" — the mission and forbidden list re-stated at each step boundary are that re-teaching, not bloat. The charter digest is bounded (mission + forbidden only — never identity prose or the flow).

### Hover-Render

Hover on a step label renders the step artifact — exactly what the LLM will receive, digest and all. Hover on the flow shows the skeleton; hover on an `include` shows the fragment; hover on a param shows its declaration and values; hover on a `switch` case shows the branch's render. The author never wonders what the prose compiles into; the editor answers it.

This requires a language server, and the grammar is buildable for one: tree-sitter parse, engine-owned validate and render (one implementation — the LSP is a thin client over the engine, so it cannot drift), document symbols from the flow tree, completion over the closed keyword set and declared params, rename over labels. `terraform-ls` proves the pattern at planetary scale.

### Step Search

`loops` indexes the parsed routine: head records as today, plus one record per step (label, flow, the step's first line) — so "find the step that fans out specialists" finds `compile`. Matches carry the existing `leap` shapes; steps enter with `kind: "step"`.

## The Visual Designer Seam

The designer's document model is the flow tree: labeled `step` / `cycle` / `condition` nodes with lever attributes. The grammar already serializes exactly that tree, losslessly — blocks round-trip. The designer reads the same parse the hover uses, edits nodes, and writes the same file back. No second format, no export/import step, no drift. The designer is a view over the source, the same way hover is.

## Seams: Hooks and Remote Agents

Not designed here — the constraint is only that the grammar must not block them.

- Hooks are engine vocabulary: `hook` blocks at head level, referenced from steps (`before = ["lint"]`). Hooks run in the control plane and never render into prompts; that boundary keeps the prompt surface pure.
- Remote agents are a delivery lever: `agent = "name"` on a step routes its artifact to another executor. The flow grammar, the compile seam, and the artifact shape do not change.

Both are new blocks on an established pattern — the block grammar accommodates without a format revision. That is the accommodation the closed core buys.

## Migration

Mechanical translation, routine by routine, with a render-equivalence gate.

| Today                                                 | Target                                                                                     |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `charter.(md\|njk)` frontmatter `description`, `kind` | `workflow` block attributes                                                                |
| charter `## identity` / `<identity>` sections         | `identity = <<~P` heredoc (normalized to a tagged section at render)                       |
| charter `forbidden` / `mission` sections              | `forbidden = [...]` list, `mission = <<~P`                                                 |
| charter `<workflow>` XML block                        | `flow <name> { }` blocks, `order` dropped (derived)                                        |
| `<step name inline="true"> body </step>`              | `step <name> { inline = true; instruction = <<~P }`                                        |
| `<step name="x" order="n"/>` + `steps/x.(md\|njk)`    | `step x { instruction = <<~P }` — the page's body moves under the step; delivery unchanged |
| `steps/x.njk` template conditionals                   | `switch param.<p>` blocks                                                                  |
| `_loader.njk`, `presets/*.njk`                        | fragments + `include`                                                                      |
| `cmds.toml`, `_cmds/`                                 | unchanged; steps gain `commands = [...]` declarations                                      |
| `probes.yaml`                                         | `probe` blocks                                                                             |
| `kind: inline` frontmatter                            | `kind = "inline"`                                                                          |

- The gate: for each routine, render charter and every step from old and new sources, compare modulo a whitespace-normalization constant (section tags normalized, derived `order`, elided dynamic bodies). Equivalent output, or the migration of that routine is not done.
- Order of work: engine compile branch → migrate one small routine (`lean/commit` is charter-only, all-inline) → migrate `okf/compiler` → the rest. Legacy and new routines coexist during the transition; `seek` resolves both.
- The `steps/` directories and the step pages are deleted only after the routine's gate passes.

## Rejected Alternatives

- CUE — rejected upstream for the right reason: it is a language for unifying configuration, not a language a plumber automating a task wants to write prose prompts in. From this lens, add: its value (constraint unification) solves a problem this corpus does not have; its cost (a real language to learn) lands on exactly the two-years-late reader.
- YAML / TOML as the whole format — no block structure for long prose bodies, no heredocs, and the control tree would be data-shaped rather than code-shaped: the grammar that reads well as blocks reads as nested indentation soup. They remain the right tools for what stays in them (`cmds.toml`).
- Keep XML + markdown — the scatter, the invisibilities, and the silent failures are all retained; nothing in the contract is met.
- Keep Nunjucks — the inheritance is real and praised, but the corpus uses include and variables, not template inheritance across routines; `include` + `switch` + `flow = param.x` cover the live patterns. Template logic remains invisible to the machine and fails at flight. Nunjucks stays in the engine for legacy files through the migration window.
- Markdown with frontmatter for everything — the control grammar needs a structure markdown does not have; guards and levers would degrade back into convention.

## Costs and Risks

- Parser and language server are real investment. Mitigation: tree-sitter-hcl exists; validation and render are engine-side, single-implementation; the LSP is a client. The alternative's cost — every future maintainer paying the scatter tax forever — recurs; this one is paid once.
- Heredoc foot-guns (terminator typos, indentation surprises). Mitigation: `<<~` as the documented default, a formatter that normalizes, and parse errors that name the line — the failure is loud and local.
- Single-file size: `okf/compiler` lands around 250 lines. Acceptable; the alternative is 7 files for the same content. Routines larger than that exist nowhere in the corpus.
- The step digest costs tokens on every step leap. Stated above; bounded, and aligned with the engine's reorientation design. If evals show it is not earning its tokens, the digest is one render constant to revisit — not a format change.
- LLM authors need the grammar in context. The engine loads `inline.md` for flights regardless; authors get a new authoring reference (the QTM grammar) that replaces the pages-spec portions of `core/workflow`. One reference, not seven conventions.
- Migration touches every routine once. Gated per routine by render equivalence; coexistence makes it incremental, not a flag day.

## Open Questions

- The test runner's surface: engine CLI command, MCP tool, or both. Leaning CLI (runs where CI runs); the MCP surface already serves hover.
- Step search ranking: whether step records need their own field weights in the BM25 ranker or share the page profile. Measure after the first indexed corpus.
- `param` blocks gain `default` when a corpus case appears that needs it; not before.

## Verdict

The contract is met:

- HCL-style blocks, reading as well as the exploration the user liked — with the compile seam the exploration lacked, so just-in-time delivery survives co-location.
- The flow construct is named: `flow`.
- The testing story is first-class: validation (free), inline render tests (free, Rust-shaped), probes in-file flown by `core/eval` (paid, deliberate).
- The DX is repaired: one file per routine, every step named and leapable, hover-render over the same compile the engine serves, and a grammar a language server and a visual designer can both consume without a second format.
- The runtime contract holds: the cockpit, the XML flow, the leap surfaces, and JIT delivery are untouched; the flight cannot tell what authored its prompt.

The two-years-late reader opens one file. The charter, the flow, every step body, the params, the commands the steps expect, the probes, and the tests are in it, in that order. What compiles to what is one hover away. What breaks breaks at parse, before the bill.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar spec
- `.agents/quantm/workflows/` — the live corpus, incl. `lean/code/probes.yaml` and `core/eval/`
- `apps/loop/src/tools/loop/` — the engine's MCP surface (`leap`, `loops`, entries, schemas)
- `apps/loop/src/core/` — render core (markdown split, datafiles, ranker)
- `apps/loop/src/prompts/skills/qtm/references/step.md` — the run-one-step discipline
- `.agents/skills/qtm/references/inline.md` — the runtime grammar reference
- `docs/261222-01-dsl-investigation/reports/fps/02-step-n-lookup/examples/01-compiler-design/compiler.qtm` — the HCL exploration this study builds on
- Worked example: `docs/261222-01-dsl-investigation/reports/fps/06-design-study/examples/05-maintainability/`
