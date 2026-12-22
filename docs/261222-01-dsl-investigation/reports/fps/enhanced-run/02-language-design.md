---
title: Language Design
description: First-principles breakdown of the workflow corpus and reconstruction as one declarative document language.
---

## Scope

Lens: language design. The question is not which templating library to adopt — it is what grammar a workflow corpus must have so that three readers (author, engine, agent) and one toolchain (lint, language server) can all operate on it without sharing a general-purpose evaluator.

Evidence base: the control grammar spec (`docs/261210-01-control-grammer/01-spec.md`), the live workflow corpus (`.agents/quantm/workflows/`), the engine's MCP surface (`apps/loop/src/tools/loop/`), the prompt compilation core (`apps/loop/src/core/`), and the run-one-step discipline (`apps/loop/src/prompts/skills/qtm/references/step.md`).

Non-goals: the MCP tool surface redesign (compiler report), prompt phrasing and token economics (prompt-engineering report), distribution (distributed-systems report), security review of interpolation (security report). Where those reports own a boundary, this document marks it and stops.

Requirements carried in from the brief:

- Unify the scattered template surface so maintenance is tractable.
- Make a single step searchable, addressable, and runnable outside its workflow.
- Make the engine see optional params that exist in the corpus today.
- Leave room for hooks (custom functions) and remote agents.
- Serve the language with a language server if the grammar permits it.
- The end writer is a plumber automating work, not a programmer.

## The system as a compiler

Quantm compiles workflow definitions into just-in-time instructions. The corpus under `.agents/quantm/workflows/` is source; the agent context is target; `leap` renders and delivers one page at a time; `loops` ranks the corpus by full text; the control grammar (`step`, `condition`, `cycle`) is the flow tier of the source language; Nunjucks is the current evaluator for variation.

The engine's thesis is that what the agent sees is controlled: future steps are hidden, instructions arrive one at a time, every transition reorients. The language is therefore not a convenience — it is the mechanism by which the engine knows what exists to show. A language the engine cannot read reduces the engine to a file server with a template evaluator bolted on.

That is the current state, stated precisely: `leap` renders any template with any params and returns text. `loops` reads raw file text and ranks it. Nothing in the control plane knows what a workflow contains, what params it takes, or what a step is until the moment a page is rendered.

## First principles

### The five questions a workflow language must answer

- Unit — what is the addressable packet of instruction. Today: the step page, identified only by filename.
- Order — sequence, selection, repetition, termination. Today: the control grammar in `<workflow>` blocks.
- Variation — what differs between runs: params (`kind`, `lens`, `mode`), engine facts (`okf`, `adrs`), the work item. Today: Nunjucks interpolation and branching.
- Composition — shared fragments, presets, sub-workflow invocation. Today: Nunjucks includes plus prose instructions.
- Guards — forbidden acts, halt reasons, cycle limits, closure authority. Today: prose sections and grammar attributes.

### The four readers

| Reader              | Reads               | Writes         | Needs                                                  |
| ------------------- | ------------------- | -------------- | ------------------------------------------------------ |
| Author (plumber)    | source              | source         | prose-first writing, obvious structure, no programming |
| Engine              | source as data      | compiled pages | addressability, param visibility, reference checking   |
| Agent               | compiled pages only | nothing        | clean instruction, zero machinery, loud misses         |
| Tooling (lint, LSP) | source              | diagnostics    | closed grammar, static names, typed joins              |

The current format serves the agent well (frontmatter is stripped before delivery; the compiled page is mostly prose) and the author passably (markdown with tags). It serves the engine and tooling not at all.

### The two binding times

Params bind at two different moments, and the language must distinguish them:

- Author-time — fixed by the calling workflow's author. `lean/bugfix` and `lean/code` both call the `lean/handoff` loop with `lens` pinned to `diagnosis` and `changelog` respectively. Checkable at compile time.
- Worker-time — decided mid-flight by the agent. `lean/code` step `classify` instructs the worker to load `one-test` with `kind` set from what it observed about the change. Checkable only at the leap door.

Every param mechanism in the corpus is one of these two. A design that admits only one binding time breaks the other.

## The corpus census

### Artifacts

15 charters (9 `.njk`, 6 `.md`), 59 step pages (42 `.njk`, 17 `.md`), 3 `cmds.toml`, 1 `probes.yaml`, 2 preset fragments, 1 private loader fragment, 1 Python module under `_cmds/`. One workflow directory mixes step extensions (`lean/code`: 9 `.md` + 1 `.njk`); so does `lean/handoff` (4 + 1).

| Syntax   | Where                                  | Role                                                              |
| -------- | -------------------------------------- | ----------------------------------------------------------------- |
| Markdown | every charter and step page            | prose, lists, tables, code fences                                 |
| XML tags | charters, step pages, presets          | named sections (`<forbidden>`, `<frame>`) and the control grammar |
| Nunjucks | charters and steps of parametric loops | interpolation, branching, includes                                |
| TOML     | `cmds.toml` (3 workflows)              | step-scoped commands                                              |
| YAML     | `probes.yaml` (1 workflow)             | saved probe requests                                              |
| Python   | `okf/lint/_cmds/mechanical.py`         | mechanical lint commands                                          |
| Shell    | strings inside `cmds.toml`             | command lines                                                     |

Seven syntaxes cooperate to produce one delivered page. Six of the seven are invisible to each other.

### The used surface of Nunjucks

The complete inventory across the corpus:

- Interpolation: `{{ lens }}`, `{{ kind }}`, `{{ mode }}` (params); `{{ okf }}`, `{{ adrs }}` (engine facts).
- Branching: `{% if %}`, `{% elif %}`, `{% elseif %}`, `{% else %}`, `{% endif %}` — both spellings of the middle keyword appear, in `core/workflow` and `okf/distill` respectively.
- Binding: `{% set lens = 'changelog' %}` at call sites.
- Includes: static (`{% include '_os/interpreter.njk' %}`, `{% include 'workflows/lean/handoff/_loader.njk' %}`) and dynamic (`{% set x = 'workflows/lean/handoff/presets/' + lens + '.njk' %}{% include x %}`).
- Expressions: equality, inequality, conjunction (`lens != 'domain' and lens != 'concept'` in `okf/distill`), truthiness (`{% if lens %}`), and one string concatenation for the dynamic path.

Absent from the entire corpus: `extends`, `block`, `macro`, `import`, `for`, filters, and any expression beyond the list above. The params in the wild are exactly three (`kind`, `lens`, `mode`); the facts are exactly two (`okf`, `adrs`).

### The joins

| Join                                         | Mechanism                  | Checked             |
| -------------------------------------------- | -------------------------- | ------------------- |
| charter `<step name>` ↔ `steps/<name>.njk`   | filename convention        | no                  |
| `cmds.toml` table key ↔ step name            | keyword convention         | no                  |
| `lens` value ↔ `presets/<value>.njk`         | string concatenation       | no                  |
| static include path ↔ fragment file          | path literal               | at render time only |
| param value ↔ branch condition               | template logic             | never               |
| prose "load X with params" ↔ X's real params | natural language           | never               |
| leap `params` record ↔ template variables    | none — any record accepted | never               |

One of seven joins is checked, and only at delivery. Renaming a step today means coordinated edits in the charter, the page filename, `cmds.toml`, and any prose that names the step — across three languages, with nothing verifying any of it.

### Hand-rolled patterns that want to be features

| Pattern                                              | Where today                                                                         | What it is                                        |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------- |
| Param validation advice in the else-branch           | `core/workflow` charter, `okf/distill` charter, `distill` steps `audit` and `draft` | required-param declaration, hand-written per file |
| Sub-loop invocation via `{% set %}` + loader include | `lean/bugfix` and `lean/code` step `handoff`                                        | a function call, assembled from template parts    |
| Sub-loop invocation taught in prose                  | `okf/compiler` steps `compile`, `reroute`; `lean/code` step `classify`              | an API call in natural language                   |
| Preset selection by concatenated include             | `lean/handoff` step `presets`                                                       | a value-keyed table, assembled at runtime         |
| Mechanical join lint flown by an agent               | `core/workflow` step `lint` checklist                                               | compile-time diagnostics, executed as prose       |

Each row is a feature the language lacks, implemented by hand where it was needed. The feature list of the reconstruction is these five rows, formalized — nothing more.

## The diagnosis

Root cause: no grammar owns the workflow. Each concern adopted the nearest convenient format — prose took markdown, structure-in-prose took XML tags, variation took Nunjucks, data took TOML and YAML — and the joins between concerns became string conventions. The workflow as a unit exists nowhere in the syntax; it exists only in the loader's path expectations.

Three consequences follow.

### The engine is blind to its own language

`loops` ranks raw file text; only files carrying frontmatter are indexed, and the authoring contract requires step pages to carry none — so all 59 steps are invisible to search. Step identity lives in filenames. Param identity lives inside template logic. Variant identity (which flows a parametric workflow can fly) lives inside `{% if %}` branches. The engine can deliver a page but cannot answer: what steps does this workflow have, what params does it accept, what happens if the param is wrong.

### The template layer re-imports the failure modes the control grammar designed against

The control grammar spec's own failure-mode table is violated one tier up:

| Spec failure mode                                               | Template-layer behavior today                                                                                                                             |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| silent fallback on missing prompt — "dynamic load fails loudly" | `{% if kind == 'x' %}` with a misspelled param silently renders the `{% else %}` branch; `one-test` delivers the generic test contract instead of failing |
| lookup mismatch — "`name` prevents it"                          | every join in the census table is a lookup by convention                                                                                                  |
| post-abort fallthrough — `halt` terminates                      | `{{ lens }}` with `lens` unset renders as an empty string: the loader fragment delivers "with the `lens` param as `""`" — nonsense instruction            |

Nunjucks runs non-strict and `autoescape: false`; an undefined variable is an empty string, not an error. The discipline the spec enforces at the grammar tier (fail loudly, never improvise) does not survive the template tier.

There is also a reserved-name collision: `leap` renders with `{ ...facts, ...params }` — a caller-supplied param named `okf` silently shadows the engine fact everywhere in the page. Nothing detects it.

### The evaluator is accreting logic

The trajectory in the corpus is visible: `{{ okf }}` path interpolation came first; then single-param branches (`core/workflow`); then three-way variant selection with hand-written validation (`okf/distill`); then compound boolean guards (`lens != 'domain' and lens != 'concept'`). Two spellings of `elseif` already coexist. Nunjucks is doing what every embedded template language does — becoming a program.

For an instruction compiler this is the worst possible direction: the page an agent receives depends on runtime evaluation the author cannot rehearse, enumerate, or lint. The engine's thesis is control over what the agent sees; the template tier makes the set of deliverable instructions uncomputable without executing the template.

## Candidates

### Nunjucks (status quo)

Provides the inheritance the design once needed and a proven grammar. But it is a general-purpose evaluator: unanalyzable control flow, silent undefined behavior, reserved-name collisions, no schema, no LSP surface. The corpus uses five constructs of it and pays for all of it. Verdict: keep as rendering engine of record during migration; retire from the workflow corpus.

### YAML and TOML

Excellent data languages; `cmds.toml` and `probes.yaml` are correct uses. As document languages they fail differently: prose becomes quoted strings, the control grammar becomes deep nesting, and neither has composition or variant selection — the two things the corpus actually uses Nunjucks for. Verdict: keep for sidecars.

### CUE

Validates and unifies; the rejection on file is correct for this audience. Types-as-values, unification semantics, and lattice reasoning are programmer mental models. A plumber automating a diagnosis loop cannot hold `lens: "domain" | "concept"` as a disjunction over a lattice. Verdict: rejected, for the reason on record.

### XML everywhere

The control grammar is already XML and works. Extending XML over the whole document (prose in elements, params as attributes) trades the scatter for verbosity: authors write angle brackets around every paragraph, and prose readability — the plumber's daily experience — degrades. Verdict: XML stays exactly where it is (sections and flow), and goes no further.

### Markdown plus conventions (the other status quo)

What `charter.md` workflows do today: headings for sections, the grammar inline, no variation. It works until a workflow needs a param — then the author drops to Nunjucks and the corpus splits. Verdict: the 80% case is right; it lacks a variation and composition tier.

### The inheritance reframing

The brief's framing was "YAML/TOML lack the inheritance Nunjucks provides." The census corrects the premise: the workflow corpus contains zero `extends`, `block`, or `macro`. What the corpus calls inheritance is two simpler things — includes with a bound variable (`_loader.njk` + `{% set lens %}`) and value-keyed selection (`presets/<lens>.njk`). Both are data: composition and choice. The middle ground the investigation is looking for is not a data format with inheritance bolted on — it is a document language whose composition and choice are declarative, typed, and checkable.

## Design principles

- P1 — One grammar owns the workflow. The document is the unit; one extension; the six artifact concerns become tiers of one grammar or typed sidecars of it.
- P2 — Data, not code. Variation and composition are declarations. The only evaluator is the compiler, and it evaluates only choice. No user-written logic ever executes at delivery.
- P3 — Closed grammar, open vocabulary. The construct set is fixed (this is what makes the LSP cheap); names — sections, params, steps — are free (this is what keeps the plumber unconstrained). Extension adds names, never syntax.
- P4 — Every join is typed. Name references, param references, document references, command-table keys — all resolvable statically.
- P5 — The compiled page is pure prose. Machinery never ships. What the agent reads contains no syntax the engine had to interpret.
- P6 — Loud at every door. Undefined slot, undeclared param, dangling reference, shadowed fact: each is a delivery failure in the existing `not_found` shape, never a degraded render.

Boundary: P2 is the load-bearing wall. Every temptation to add an expression, a loop, or a macro in the template tier is a temptation to rebuild Nunjucks with different delimiters.

## The language

Proposed format: `.qtm` documents — the extension `entries.ts` already ranks above `.md` and `.njk`, so the loader's precedence, roots resolution, and per-file migration path are already shipped.

A document has three tiers: an envelope (metadata the engine reads), sections (named prose blocks), and at most one flow block (the control grammar, unchanged).

### The envelope

Frontmatter, as today, extended with param declarations:

```
---
description: Writes a loop's charter and step pages from an approved picture.
kind: inline
params:
  kind: create | refine
---
```

Types and optionality, the whole system:

- `name: a | b` — a closed choice (oneof). Required unless marked optional.
- `name?: a | b` — optional choice. Absent is a legal value.
- `name: text` — free string. For facts-like params the corpus does not yet have; included because a plumber's next workflow will want one.
- No numbers, no defaults, no nested params. The corpus needs none; each would reopen the schema-language problem CUE was rejected for.

`description` and `kind` keep their current meanings and consumers (`loops` ranking, `kind.ts`). `okf` and `adrs` are reserved names: a param declaration using either is rejected at parse time, closing the spread-order collision.

`okf/distill` declares, in full:

```
---
description: Distills one record into domain or concept pages, by lens; repairs one page on a fix commission.
params:
  lens?: domain | concept
  mode?: fix
---
```

Both optional, exclusive in practice: a fix commission leaps with `mode` alone, a compile with `lens` alone. The envelope declares types; combinations are not an envelope construct — the either/or lives in the charter's variant structure, and a leap binding neither selects no variant and fails the compile. The worked example under `examples/02-language-design/` relies on this.

### Sections and choice

Sections stay what the corpus already writes — XML-tagged blocks, open vocabulary, lists wrapped in tags named for what the list represents. One new attribute: `when`.

```
<forbidden>
  - Never re-classify — the classification is provided; never read unrouted record documents.
  - Never fabricate — every claim traces to a routed document; uncertain means ask the human.
</forbidden>

<forbidden when="lens: domain">
  - Never read outside the record handed to you, your root domain, and the knowledge graph index.
</forbidden>

<forbidden when="lens: concept">
  - Never read {{ okf }}/domains/** — domain references come from the classification.
</forbidden>
```

Rules:

- `when="param: value"` — the section compiles in only when the param holds that value. A comma list (`when="lens: domain, concept"`) covers multiple values.
- Same-named sections concatenate in document order — guarded sections append to the unguarded one. This is how `okf/distill` composes its forbidden list today, expressed as data.
- Choices select sections, never lines. The quantum of conditional content is the section; `core/workflow`'s conditional checklist items become two guarded sections. This one rule is what keeps the grammar closed — line-level conditions are a logic language.
- A `when` value outside the param's declared set is a parse error, not a never-matching branch.

The two surface forms already in the corpus (`## identity` and `<identity>`) both parse as the same section node. Tolerance is deliberate and bounded: exactly these two, because together they cover every existing charter and step page with zero rewrite.

### Document-level variant

The flow block may select on a param, mirroring the selecting form of `condition`:

```
<workflow select="kind">
  <when kind="create">
    <step name="validate" order="1" inline="true">Confirm from this conversation: the picture as approved, the scope, the kind, the routine, the name, the description, the step names, and the assumptions.</step>
    <step name="spec" order="2"/>
    <cycle name="steps" order="5" each="every step in the approved picture" carry="the pages written so far" limit="40" overflow="halt and report the step that did not fit">
      <step name="step" order="1"/>
    </cycle>
    <step name="lint" order="6"/>
  </when>
  <when kind="refine">
    <step name="validate" order="1" inline="true">Confirm from this conversation: the target loop, the refined picture, and the corrections.</step>
    <step name="spec" order="2"/>
    <step name="lint" order="7"/>
  </when>
</workflow>
```

`core/workflow`'s current `{% if %}...{% elif %}...{% else %}` block becomes this. The hand-written else-branch advice ("This loop flies two workflows. Re-leap with...") is deleted: `kind` is a declared required param, so a leap without it is rejected at the door with the value set in the error — generated once, uniformly, for every parametric workflow instead of hand-written in three.

### Interpolation

Unchanged: `{{ name }}` where `name` is a declared param or an engine fact. The one behavioral change is P6 — an unresolved name is a compile failure, not an empty string. The loader fragment's "with the `lens` param as `""`" nonsense becomes impossible to ship.

### Composition: use

```
<use from="_os/interpreter"/>
<use from="presets/changelog" when="lens: changelog"/>
```

`from` resolves as the current Nunjucks loader resolves: `./`-prefixed paths are document-relative, everything else root-relative across the installed roots (project, global, bundle — first root wins). Fragment documents are prose sections without envelopes; the `_` prefix keeps them private, unleapable, and unindexed, exactly as the walk does today.

The `lean/handoff` preset mechanism becomes an explicit table:

```
<use from="presets/changelog" when="lens: changelog"/>
<use from="presets/diagnosis" when="lens: diagnosis"/>
```

against the advice prose in the unguarded body when `lens` is absent. The dynamic string-concatenated include is gone; reachability is visible on the page; a preset file no `use` references is an orphan the lint reports.

### Invocation: run

```
<run loop="lean/handoff" lens="changelog"/>
```

Compiles to the standard instruction the loader fragment and the prose calls teach today: leap the named loop with these params, fly it, carry on with the parent loop after it finishes. The compiler validates the arguments against the target's envelope — a typo'd `lens` value is an error at the caller's compile time, which makes cross-workflow calls typed for the first time.

`lean/bugfix`'s handoff step body collapses from `{% set %}` + include + delivery contract to one `run` plus its own contract lines. `okf/compiler`'s "spawn the distill workflow with `lens: domain`" prose calls become `run` constructs the lint can check.

Worker-time binding stays prose: `lean/code` step `classify` still instructs the worker to load `one-test` with the `kind` it observed. The declaration does not remove the worker's mid-flight choice; it makes the choice validated — the re-leap with an undeclared value fails at the door instead of silently rendering the generic branch.

### The flow block

The control grammar is carried over without modification: `step`, `condition` (both forms), `cycle`, all attributes, all nesting rules. It was designed from the use case, the corpus validates it, and the agents already consume it. The one addition is the `select`/`when` wrapper above, which is the grammar's own selecting-condition shape applied one tier up.

### Sidecars

`cmds.toml` and `probes.yaml` remain TOML and YAML, resolved per-root with first-root-wins, as `datafile.ts` and the cmds resolver do today. This is deliberate, not deferral: the `cmds.toml` header in `core/eval` states the layering contract — bundled defaults, machine and project overrides, the loop never changes. In-document declarations could not be shadowed per root without inventing cross-root section inheritance, which P2 forbids.

What changes is the join: the lint checks every `cmds` table key against the charter's step names and every `probes` entry against the workflow's envelope, so renaming a step orphans a command table loudly instead of silently returning `no_commands`.

### Worked example

`okf/compiler` is translated end-to-end into this format under `examples/02-language-design/okf/compiler/` — the charter and all six step pages, with the translation decisions recorded in the example's README. The loop shows both binding times in one place: author-fixed call sites (`classify`, the fan-out, `reroute`'s branches) as `run`, and worker-computed routing (removed and discovery) as door-validated prose.

## Compilation

Pipeline: parse → validate → select → substitute → deliver.

- Parse — envelope, sections, flow, refs into a document tree. Markdown inside sections is preserved verbatim.
- Validate — the six invariants below plus the grammar rules the spec already states (cycle nesting, `order` presence, selecting form carries `default`).
- Select — resolve `when` sections, `use` fragments, and the flow variant against the bound params.
- Substitute — interpolate slots; facts and params only, no evaluation.
- Deliver — strip the envelope, emit the compiled page; a final check that no `{{`, `when`, `use`, or `run` syntax survives into the output.

The six invariants:

1. Every `{{ }}` resolves, or the page ships not.
2. Every leap param is declared or rejected at the door.
3. Every `when` value is in the param's declared set.
4. Every reference — `use`, `run`, step page, cmds key — resolves statically.
5. `okf` and `adrs` are unshadowable.
6. A document that selects to nothing — every section guarded, no guard matched, no unguarded content — fails the compile; an empty page is a failure, not a delivery.

Error semantics follow the existing contract: `isError: true`, text-prefixed, the "report and stop, never improvise" discipline `leap` already teaches. Compile failures are transport-identical to `not_found`.

Variant enumeration falls out of the pipeline: because choice is data, the set of pages a workflow can deliver is the cross product of its declared params, statically computable. For an engine whose thesis is controlling what the agent sees, being able to enumerate exactly what it can see — before any flight — is the core safety property, and it is uncomputable under Nunjucks.

## The three problems, answered

### Scatter

Before: 7 syntaxes, 3 document extensions, 6 artifact kinds per workflow at worst (`lean/code`: charter, 10 step pages in 2 extensions, `cmds.toml`, `probes.yaml`). After: documents in one grammar and one extension; two typed sidecars; fragments are documents. The `## `/`<>` tolerance means no charter rewrites to migrate — the parametric files, the actual scatter, are the five-construct transpile below.

### Step addressing

Step pages gain envelopes:

```
---
description: Loads commands and asserts the change's one test.
params:
  kind?: deterministic | eval
---
```

Consequences:

- `loops` indexes steps — the ranker already consumes any `Source`; step descriptions feed the `desc` field the weights already favor. No search machinery changes.
- `leap { name, step, params }` compiles a standalone page: the step's envelope supplies a mechanical run header (workflow, description, step description, required params), so a single step runs outside its workflow with its own contract instead of the agent reconstructing context from the charter.
- Cost, stated plainly: the charter's `frame` and `forbidden` do not ride along on a direct step leap. The `step.md` discipline — charter first, then the step — remains the documented workaround for conduct-sensitive steps, and search plus door-time validation is what makes it practical to follow.

### Param blindness

Declarations are the whole fix: `loops` output and the leap tool schema can carry the param contract generated from envelopes, so the agent sees what it may pass before it leaps; the door rejects what is undeclared. The typo experiment, before and after: today `params: { kind: 'refien' }` renders the generic `{% else %}` branch of `one-test` and the agent flies the wrong test contract; after, the leap fails with the declared value set in the error.

## Forward requirements

### Hooks

A command table entry is already a hook in the corpus's shape: a name resolved engine-side into an invocation with fact substitution (`{okf}`, `{adrs}`) and script colocation (`_cmds/`). The `cmds` slot is therefore the hook slot. Growth path: the resolver learns new targets — engine functions today, remote functions later — while the declaration stays `name: invocation`. Functions live in slots, never in prose or expressions; that boundary is what keeps hooks checkable and remote-safe. Boundary: hook transport and execution are the compiler and security reports' territory.

### Remote agents

The compiled page is the wire contract. Source never crosses the wire; params cross as validated values; hooks resolve engine-side before delivery, so a remote agent receives a resolved command line and never a hook table. The existing per-client agent rendering (`agents/flywheel/<client>.njk`) already proves the pattern: one source, per-consumer compilation. A language that only produces pure-prose pages is transport-neutral by construction.

### The language server

P3 makes the LSP cheap: a closed grammar with static names. Capabilities that fall out of the document tree:

- Diagnostics — the six invariants; the grammar rules from the spec; join checks (charter name without page, page without charter, `cmds` key without step, `use` target missing, preset orphan, param declared but never referenced).
- Hover — param type and values; step description; workflow description.
- Completion — param values, step names, section names from the corpus vocabulary.
- Rename — the flagship: a step rename rewrites the page filename, the charter node, the `cmds` key, and every `run`/prose reference the diagnostics can see. Today that is a four-place manual edit across three languages with zero checking.
- Find references / go-to — page ↔ charter node, `run` caller → target envelope.

The corpus already proves the split this rests on: `okf/lint`'s charter forbids the agent from grading mechanical conformance — "sentence counts, table shapes, link formats are the mechanical lint's" — and `core/workflow`'s `lint` step flies a checklist of join verifications as prose. The LSP is the mechanical lint of the workflow corpus, and it deletes a class of agent work the corpus currently spends a whole workflow on.

## Migration

Phase 0 — ship the parser and compiler beside Nunjucks. `EXT = ['.qtm', '.md', '.njk']` already prefers `.qtm`; colocating a `.qtm` file shadows the `.njk` without touching the loader. Every step is per-file and reversible by deleting the `.qtm`.

Phase 1 — transpile the parametric files. The used Nunjucks surface is five constructs; the mapping is mechanical:

| Nunjucks in corpus                                                   | `.qtm`                                          |
| -------------------------------------------------------------------- | ----------------------------------------------- |
| `{{ lens }}`                                                         | `{{ lens }}` (unchanged; fails loud when unset) |
| `{% if kind == 'x' %}` … `{% elif %}` … `{% else %}` … `{% endif %}` | envelope declaration + `when` sections          |
| `{% set lens = 'changelog' %}` + `{% include '_loader.njk' %}`       | `<run loop="lean/handoff" lens="changelog"/>`   |
| `{% set x = 'presets/' + lens + '.njk' %}` `{% include x %}`         | `use` with `when` table                         |
| validation else-branch ("reload with the lens param")                | declaration; door or compile-time rejection     |

Phase 2 — step envelopes; `loops` gains 59 documents; ranking shifts because step descriptions now match queries that previously only charters matched. Watch the eval loop's probe economy for recall drift.

Phase 3 — lint the sidecar joins; retire Nunjucks from the workflow corpus. Retirement is complete when `lean/handoff`, `okf/distill`, and `core/workflow` — the parametric workflows — compile from `.qtm`; the `_os` runtime fragments are engine-owned bundle material outside this report's evidence, and migrating or bridging them is the open boundary question below.

## What was deliberately not designed

- Expressions — the corpus's `!=`/`and` usage is hand-rolled validation, which declarations eliminate. Every remaining expression need would reopen the evaluator.
- Loops in templates — repetition is the `cycle`'s job in the flow tier; a template that loops is a program.
- Macros — `use` with bound params covers the loader and preset cases, which are the corpus's only macro-shaped needs.
- `extends`/block override — absent from the corpus; root-level file shadowing already provides the layering that would motivate it.
- Defaults — no corpus need; the absent-value case is handled by unguarded sections, which the presets pattern proves.
- Versioning, multi-file inheritance, namespaces — no consumer. Each fails the litmus test: deleting it breaks nothing the corpus does.

Boundary: this list is the YAGNI ledger. Anything added back needs a corpus row in the hand-rolled-patterns table before it needs syntax.

## Risks and open questions

- Dual section surface forms — tolerating `## x` and `<x>` avoids rewrites but risks drift. Mitigation: the lint prefers one and tolerates the other; the tolerance list is closed at two.
- Parser scope creep — the failure mode is a second Nunjucks. Guard: the grammar is closed by construction (P3), and the transpilation table above is the complete legacy surface; anything outside it has no migration path and no reason to exist.
- Breaking in-flight sessions — door-time param rejection changes the leap contract for agents mid-migration. Mitigation: a warn-only period where undeclared params render the page plus a warning line, then hard rejection.
- Interpolation content — declarations type values, not content; a param carrying injected prose still ships raw (`autoescape: false` today). Flagged for the security report.
- `_os` bundle fragments — `core/workflow`'s charter includes one from the bundle; the fragment corpus is outside this report's evidence. Whether fragments migrate to `.qtm` or the compiler bridges legacy-rendered fragments is unresolved.
- Search ranking — 59 new indexed documents change `loops` result mix; needs a probe run before phase 2 lands.
- The grammar's name — `.qtm` is the loader's reservation, not a decision; naming is cosmetic and reversible.

## Decisions requested

- Adopt the three-tier document grammar (envelope / sections / flow) with `when` as the only conditional mechanism.
- Adopt param declarations with the two-type system (choice, text) and reserved fact names.
- Adopt `use` and `run` as the composition and invocation constructs.
- Keep the control grammar and the sidecars as-is; move their joins into the lint.
- Approve the phase 0–3 migration and the warn-then-reject rollout for param validation.

## References

- `docs/261210-01-control-grammer/01-spec.md` — control grammar: constructs, failure-mode tables.
- `.agents/quantm/workflows/` — the corpus: 15 charters, 59 steps, `cmds.toml`, `probes.yaml`, presets, loader, `_cmds`.
- `apps/loop/src/tools/loop/` — `entries.ts` (extension precedence, roots, walk), `leap.ts` (render, cmds, probes, not_found contract), `loops.ts` (BM25 surface, frontmatter gate), `schemas.ts`, `kind.ts`.
- `apps/loop/src/core/` — `renderer.ts` (Nunjucks environment), `datafile.ts` (TOML/YAML sidecars), `markdown.ts` (flat frontmatter, section split), `ranker.ts`.
- `apps/loop/src/prompts/skills/qtm/references/step.md` — the run-one-step discipline.
