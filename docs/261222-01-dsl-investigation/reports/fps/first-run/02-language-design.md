---
title: DSL Investigation — Language Design
description: First-principles decomposition of the workflow-definition language problem and a reconstruction proposal.
---

# Language Design

## Scope and Sources

Lens: language design. I treat the workflow format as a language with a grammar, a type discipline, a composition algebra, and tooling obligations — not as a templating convenience.

I read four sources and nothing else: the control grammar spec (`docs/261210-01-control-grammer/01-spec.md`), the live workflows (`.agents/quantm/workflows/`), the MCP surface (`apps/loop/src/tools/loop/`), and the compilation core (`apps/loop/src/core/`). One known-unknown: charters include shared fragments such as `_os/interpreter.njk` that live outside these sources; I know the include exists, not its contents.

I did not run code and did not write code. Everything below is design grounded in source reading.

## The Corpus As It Stands

A workflow is a directory under `workflows/`. The charter names the loop; step pages carry the just-in-time instruction bodies.

### Anatomy of one workflow

| File                              | Role                                                        | Syntaxes in play                              |
| --------------------------------- | ----------------------------------------------------------- | --------------------------------------------- |
| `charter.md` or `charter.njk`     | identity, forbidden, mission, `<workflow>` block            | frontmatter, markdown, XML sections, Nunjucks |
| `steps/<name>.md` or `.njk`       | per-step instruction page, loaded per leap                  | markdown, sometimes Nunjucks                  |
| `presets/<lens>.njk`              | variant fragment selected by a param                        | markdown, Nunjucks                            |
| `_loader.njk`, `_`-prefixed files | private partials, skipped by the entry walker               | Nunjucks                                      |
| `cmds.toml`                       | step-scoped commands, string or `{command, filename, args}` | TOML                                          |
| `probes.yaml`                     | evaluation probes, flat map                                 | YAML                                          |
| `_cmds/`                          | scripts referenced by cmds `filename`                       | shell, untyped                                |

### The syntax inventory

Counting distinct grammars a workflow author must hold in their head:

| Sub-language                                                            | Where                             | Parsed by                                                                    |
| ----------------------------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------- |
| Flat frontmatter (`key: value`)                                         | every charter                     | `meta()` in `core/markdown.ts` — hand-rolled, block scalars degrade to empty |
| Markdown prose with H2 sections                                         | charters and step pages           | `split()` in `core/markdown.ts`                                              |
| XML-wrapped semantic lists (`<forbidden>`, `<frame>`, `<expectations>`) | charters, presets                 | nothing — convention between charter and agent                               |
| The control grammar (`<workflow>`, `step`, `condition`, `cycle`)        | charters                          | nothing — delivered as rendered text                                         |
| Nunjucks                                                                | charters, steps, presets, loaders | `renderer()` in `core/renderer.ts`                                           |
| TOML                                                                    | `cmds.toml`                       | `smol-toml` via `core/datafile.ts`                                           |
| YAML                                                                    | `probes.yaml`                     | `yaml` via `core/datafile.ts`                                                |

Seven grammars. Six parsers, one per concern, and the two most load-bearing structures — the control grammar and the XML-wrapped lists — have no parser at all.

### The engine surface

`tools/loop/entries.ts` walks the roots (project `.agents/quantm`, then global `~/.agents/quantm`; the bundle is install-source only). The walker skips `_`-prefixed names, skips `agents` and `skills` at the root, and keeps one entry per base name with extension precedence: `.qtm`, then `.md`, then `.njk`.

`tools/loop/leap.ts` resolves a call to a candidate path, renders the file through the Nunjucks `Environment` with `{...facts, ...params}` as context, strips frontmatter via `meta().body`, and returns the body. A miss returns `not_found` with a Levenshtein nearest-entry hint. Cmds and probes resolve through a parallel reader (`core/datafile.ts`, TOML outranks YAML, first root wins, no merge), with hand-rolled `{okf}`/`{adrs}` substitution inside args.

`tools/loop/loops.ts` ranks entries with the BM25 ranker (`core/ranker.ts`: field weights title 4, description 2.5, path 2, body 1; prefix match for terms of 4+ characters). Only files carrying frontmatter are indexed — frontmatter is the loop-material marker.

`tools/loop/kind.ts` reads the workflow's kind: exact `inline` or the default `agent`.

### The Nunjucks subset actually used

I surveyed every Nunjucks construct in the live corpus. The complete list:

- Interpolation of params and engine facts: `{{ lens }}`, `{{ okf }}` (`okf/distill/charter.njk`)
- String-equality branching: `{% if kind == 'create' %}` / `{% elif %}` / `{% else %}` (`core/workflow/charter.njk`, `okf/distill/charter.njk`)
- Variable assignment and dynamic include: `{% set x = 'workflows/lean/handoff/presets/' + lens + '.njk' %}` then `{% include x %}` (`lean/handoff/steps/presets.njk`)
- Static include: `{% include '_os/interpreter.njk' %}` (`core/workflow/charter.njk`), `{% include 'workflows/lean/handoff/_loader.njk' %}` (`lean/code/steps/handoff.njk`)
- One inline conditional expression: `{{ 'domain' if lens == 'domain' else 'pattern' }}`

Not used anywhere: `extends`, `blocks`, `macros`, `filters`, `for` loops, arithmetic. The "excellent inheritance" the system depends on is, in the corpus, parameterized inclusion — call a fragment by path, bind values, splice. Nothing more.

## First Principles

### What is being defined

A workflow definition declares three things: a control structure (which steps, in what order, under which guards and cycles), an instruction body per step (prose for the flying agent), and operational attachments (commands, probes, identity prose). The definition is consumed at three different times by three different readers.

| Consumer                              | Reads                      | When                     | Needs                                                |
| ------------------------------------- | -------------------------- | ------------------------ | ---------------------------------------------------- |
| The author (human or `core/workflow`) | source                     | authoring and refinement | one coherent object; validation; refactoring         |
| The engine                            | entries, index, resolution | every call               | addressable entries; searchable text; param handling |
| The flying agent                      | the rendered page          | per leap                 | plain markdown; no template residue                  |

The current format serves the third reader well and the first two by accident.

### The delivery contract

The just-in-time mechanism is a file boundary. Step bodies live in separate pages; the charter shows the map; the bodies load only when leapt. `leap` renders one file per call and strips frontmatter. Two consequences follow.

Boundary: the file is the delivery unit. Any format that merges step bodies into the charter breaks just-in-time loading, and any format that changes what the agent receives changes the product's prompt surface — the one thing the corpus has flight-tested.

Boundary: the render step sits between storage and delivery. Today it sits inside the file, as Nunjucks syntax the engine must execute to even see what it is delivering.

### The no-evaluator principle

The control grammar spec is explicit: "Conditions in attributes are checkable statements in charter language, never expressions. There is no evaluator." Guards, `until`, `each`, `carry` are English. The runtime semantics of the workflow live in the agent reading them, not in any machine.

This is the deepest constraint on the language. A workflow definition is a structural object carrying prose, not a program. The only legitimate computation is at composition time: interpolation, selection, and inclusion. If the DSL grows an expression language, it has violated its own spec.

### The composition algebra

The system already composes at three layers, each with a different mechanism:

| Layer                | Question it answers        | Mechanism today                   | Where it shows                                 |
| -------------------- | -------------------------- | --------------------------------- | ---------------------------------------------- |
| Intra-document       | which fragments are shared | include by path                   | `_loader.njk`, presets, `_os` fragments        |
| Parametric variation | which variant is flying    | text branching on params          | `lens`, `kind`, `mode` conditionals            |
| Deployment override  | which installation wins    | root precedence, first entry wins | project over global over bundle; cmds resolver |

The layers are independent in principle. Nunjucks conflates the first two — a shared fragment and a variant branch are the same construct, `{% if %}`, so no reader can tell reuse from variation. YAML and TOML answer the third layer and have nothing for the first two. CUE answers all three with one operator — unification — which is exactly why it overwhelms a plumber.

The middle ground the investigation asked for is not a better template language. It is a format with one small, explicit operator per layer.

## Diagnosis: Six Failure Modes

Each failure below is a language-design failure, not a tooling gap. Tooling cannot recover structure a language never had.

### No identification

Nothing in the system can say "this is a workflow object." A workflow exists only as the emergent agreement of six parsers and a directory convention. There is no single grammar that a linter, a language server, or a compiler could start from. The charter's own extension is undecided — `charter.md` in `lean/code`, `charter.njk` in `lean/bugfix`, and `lab/charter.njk` contains zero Nunjucks syntax at all.

### Structure inside text generation

The `<workflow>` block — the most load-bearing structure in the product — is emitted by a general-purpose text templator. A Turing-complete templating language can generate any text, therefore guarantees no invariant about what it generates. The spec's hard rules (cycles never nest, selecting conditions always carry `default`, guards are single statements) are unenforceable today. The engine renders the charter and hands the text through; `leap.ts` never looks inside `<workflow>`.

The variant mechanism makes this worse: `core/workflow/charter.njk` contains two complete, different workflow DAGs selected by `{% if kind %}`. Control flow changes per variant, invisibly to every tool.

### Undeclared parameters

Params are the language's type boundary, and the boundary is untyped. The engine accepts `params: Record<string, unknown>` (`schemas.ts`). The domains live as hand-written prose inside templates: `okf/distill/charter.njk` spends an entire branch telling the agent which lens values are legal and to re-leap with a correct one. Validation happens after render, by the reader of a sentence. The same file re-encodes the domain twice more — in `{% elif lens != 'domain' and lens != 'concept' %}` and in the forbidden lists per lens.

### The join is unchecked

The charter names steps; `steps/` holds pages; nothing joins them. A typo'd step name surfaces only at flight time as `not_found` plus a Levenshtein guess. Orphan pages and orphan cmds tables are silent forever. This is the same failure as undeclared params: the language has references (`step name`, include paths, cmds keys, probe targets) with no resolution semantics at authoring time.

### Parallel resolution mechanisms

Templates resolve through the Nunjucks loader with root-relative and `./`-relative paths. Cmds and probes resolve through `datafile.ts` with a different precedence walk. Engine facts interpolate as `{{ okf }}` inside templates but as literal `{okf}` inside cmds args, via `replaceAll`. Three composition layers, three mechanisms, two substitution syntaxes for the same fact.

### The scattering itself

"Hard to make sense of the whole" is the accurate complaint. To understand one workflow — what it does, in which variants, with which commands and probes — a reader must hold: the charter (possibly three variants interleaved in one file), the steps directory (two extensions, no manifest), the sidecars (two formats), the shared fragments (underscore-private, possibly outside the workflows tree), and the frontmatter conventions (description required, kind optional, title weighted in search). The information is complete but unprojectable: no view assembles it.

## Requirements

Derived from the diagnosis, each traced to evidence:

| #   | Requirement                                                                                                     | Traces to                                 |
| --- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| R1  | The control grammar becomes machine-parsed and machine-checked; the spec's rules become diagnostics             | spec nesting rules; structure-inside-text |
| R2  | One syntax per concern; the workflow exists as one addressable object                                           | seven-grammar inventory                   |
| R3  | Params are declared with enum domains; validation is compile-time; the hand-rolled validation prose disappears  | undeclared parameters                     |
| R4  | Variants are named, complete, and statically enumerable; control-flow variation is structural, not textual      | `core/workflow`, `okf/distill`            |
| R5  | Composition keeps include-with-params as the only intra-document mechanism; `extends`, macros, filters stay out | the corpus Nunjucks subset                |
| R6  | Step pages remain separate files; the agent receives byte-comparable rendered markdown                          | the delivery contract                     |
| R7  | Every reference resolves at compile time: step names, include paths, cmds tables, probe targets                 | the unchecked join                        |
| R8  | One substitution law for params and facts across prose and data                                                 | `{okf}` vs `{{ okf }}`                    |
| R9  | New concerns (hooks, remote agents) extend the language without new grammar elements                            | the spec's lever model; roadmap           |
| R10 | A language server is feasible from the grammar alone; no execution required for diagnostics                     | no-evaluator principle                    |

R9 and R10 are the forward-looking requirements: the format must accept hooks (custom functions) and remote agents as extension, and toolability is a first-class deliverable, not a wish.

## The Design Space

| Option                                                                                     | Structure            | Variants       | Intra-file composition        | Toolability | Plumber test                                                    | Verdict                                                |
| ------------------------------------------------------------------------------------------ | -------------------- | -------------- | ----------------------------- | ----------- | --------------------------------------------------------------- | ------------------------------------------------------ |
| Status quo: Nunjucks + XML in markdown                                                     | text convention      | text branching | Turing-complete includes      | none        | passes today                                                    | the problem                                            |
| YAML/TOML workflow files                                                                   | data                 | multiple files | none                          | good        | passes                                                          | rejected: prose becomes quoted strings; no composition |
| CUE                                                                                        | strong               | unification    | unification                   | good        | fails — examined and rejected upstream                          | rejected                                               |
| Dhall                                                                                      | strong, total, typed | alternatives   | imports + records             | good        | fails: type errors read as Haskell; sum types teach type theory | rejected                                               |
| Jsonnet / general embeddable config languages                                              | data                 | computation    | computation                   | weak        | fails                                                           | rejected                                               |
| New HCL-like block grammar                                                                 | strong               | blocks         | weak (no parametric includes) | good        | mixed: heredoc prose is hostile                                 | rejected                                               |
| QTM: the control grammar promoted to a compiled language, in a declared document container | strong               | named variants | include-with-params           | full        | passes — it is the corpus, formalized                           | recommended                                            |

The decisive observation: the corpus already contains the target language, informally. The control grammar is well designed — closed element set, lever tables, failure-mode mappings, prose guards. The XML-wrapped section idiom is established. The needed composition is enumerated empirically: interpolation, selection, inclusion. The redesign is not an invention; it is a promotion of an existing informal language into a checked one, with the container discipline the corpus never had.

## The Language: QTM

Proposed: `.qtm` as the charter format (the extension already outranks `.md` and `.njk` in `entries.ts`), `.md` for step pages with a small interpolation contract. The design below is a hypothesis to test against the corpus, not a settled spec.

### The document container

A QTM document is frontmatter, declarations, then named sections. Sections keep the corpus idiom — XML-wrapped lists and prose blocks — but now with a checked law: every section has a kind, and the kinds are closed.

| Section kind                                                | Content                          | Checked                                           |
| ----------------------------------------------------------- | -------------------------------- | ------------------------------------------------- |
| `params`                                                    | param declarations with domains  | names unique; domains non-empty                   |
| prose (`identity`, `forbidden`, `mission`, `frame`, others) | markdown                         | interpolation holes reference declared names only |
| `workflow`                                                  | the control grammar, exactly one | full grammar validation                           |
| `cmds`                                                      | step-scoped command tables       | keys name steps in this workflow                  |
| `probes`                                                    | evaluation probes                | naming and shape checked                          |

Draft form of the declarations section, matching the house list style:

```xml
<params>
- lens: changelog | diagnosis
- kind: create | refine
</params>
```

First value listed is the default. The domain is an enum of slugs — the only type in the language.

### The control grammar, promoted

The elements and levers are the spec's, unchanged in surface. What changes is their status: the `workflow` section is parsed, validated against the spec's rules, and compiled into a control tree per variant. The spec's constraints become diagnostics directly: cycle-nested-in-cycle, `when` inside a guarding condition, missing `default` in a selecting condition, duplicate `order`, duplicate `name`, unknown levers, non-inline steps with bodies that would be silently discarded.

The element set stays closed — `step`, `condition`, `when`, `default`, `cycle` — and the lever set stays open. That asymmetry is the extension model: new concerns arrive as levers with typed values, never as new elements.

| Lever value type | Example levers                          | Compile-time check                                 |
| ---------------- | --------------------------------------- | -------------------------------------------------- |
| enum             | `overflow` policy                       | membership                                         |
| slug             | `name`, `resume`                        | uniqueness                                         |
| prose            | guards, `until`, `carry`, `halt` reason | non-empty; single statement where the spec demands |
| path reference   | `include`, future `hook`                | target resolves                                    |

### The interpolation law

One substitution syntax, `{{ name }}`, with one scope rule:

Rule: names resolve to declared params or engine facts. An undeclared name in any hole is a compile error, not a silent empty string.

Rule: only enum params and engine facts may flow into paths and structure. Free-form values, if ever admitted, flow into prose only. This is the structural twin of the spec's "guards are prose, never expressions" — freedom lives in prose; invariants live in structure.

### Variants

A variant is a named section selecting on a full param assignment, carrying any subset of sections. Section-level replacement: a section present in the variant replaces the base's same-named section; an absent section is inherited; nothing is merged within a section. This is a bounded cascade, deliberately weaker than CUE unification and consistent with the engine's own no-merge discipline.

```xml
<variant kind="refine">
  <workflow> ... the refine DAG ... </workflow>
</variant>
```

The compiler computes the cartesian product of declared domains and requires exactly one matching variant — or the base document — for every cell. Coverage is total or the document does not compile. The hand-rolled validation prose in `okf/distill/charter.njk` becomes a compiler diagnostic: `mode=fix with lens=domain: no variant matches`.

The variant count is finite because domains are enums. A document whose product exceeds a set bound fails with a cardinality diagnostic. Finiteness is what makes everything downstream — compilation, the language server, the include graph — decidable.

### Inclusion

Include is the only intra-document composition operator, and it is structural:

```xml
{include: presets/{lens}}
```

The path may contain param holes, each resolved against declared enums; every resolution must land on an existing document. The dynamic include in `lean/handoff/steps/presets.njk` — `{% set x = '...presets/' + lens + '.njk' %}` — becomes this form, enumerable at compile time. Included prose splices into the including section; included params must agree with the includer's declarations.

Underscore-prefixed files stay private — the walker already skips them; the language adopts the rule: `_`-prefixed targets are includable and never leap-addressable.

### Step pages and the join

Step pages remain markdown files with interpolation holes against the same declared scope. The compiler checks the join in both directions: every non-inline `step name` in every variant resolves to exactly one `steps/<name>.md`; every step page is named by some variant's workflow, or it is an orphan diagnostic. The `not_found` plus Levenshtein-hint path in `leap.ts` remains as a runtime safety net, but the failure class it exists to catch moves to authoring time.

### Data sections

Cmds and probes keep their sibling-file location, unified on TOML — `datafile.ts` already ranks TOML above YAML, so the language adopts TOML as its single data syntax. The location is load-bearing, not an accident of history: the override chain needs a project to shadow `cmds` without shadowing the charter, and first-root-wins entry precedence gives exactly that. Folding cmds into the charter would force whole-charter shadowing to override one command — a regression in the deployment algebra.

What changes is their status: the compiler reads them, joins cmds tables to step names, checks probe targets, and validates the `{command, filename, args}` shape and `_cmds/` file existence that `leap.ts` currently warns about at call time.

### Hooks and remote agents

Proposed: both arrive as levers, per R9.

A hook lever names a registered engine-side function — for example a `hook="verify-clean-tree"` on a step, fired by the control plane at step entry. The workflow language never sees hook signatures; a hook value is a path reference into a registry the compiler checks like an include target. A dangling hook name is a compile error.

A remote-agent lever marks a step whose page is delivered to another runtime — a step-level `runs` lever, mirroring the workflow-level `kind: agent | inline` that `kind.ts` already reads. The language surface is one lever; the delivery protocol is engine business. Both follow the same design rule: semantics attach to steps, because the step page is the delivery unit.

## Compilation Model

The compiler produces three projections from one source:

| Projection     | Consumer                         | Content                                                |
| -------------- | -------------------------------- | ------------------------------------------------------ |
| Control trees  | engine, lint, future enforcement | one validated tree per variant                         |
| Rendered pages | `leap` delivery                  | markdown per page per variant, frontmatter stripped    |
| Index text     | `loops` search                   | the canonical text form, frontmatter-weighted as today |

Rendering happens at compile time, per variant, because variants are finite. Nunjucks leaves the runtime: `leap` degrades to variant selection by params plus delivery of a precompiled page. Param validation moves from the template's own prose to the call boundary — an undeclared or out-of-domain param is an error response, consistent with the fail-loudly discipline the spec already mandates for missing step instructions.

During migration the compiler may render through the existing Nunjucks environment; the exit is a compiler rewrite, not a contract change.

Hypothesis to hold the migration honest: for every migrated workflow, the precompiled page text is byte-identical to today's `njk.render` output. Nunjucks whitespace behavior (tag trimming) is the main fidelity risk; golden output tests per workflow settle it.

## Tooling: The Language Server

Feasibility follows from the grammar, not from effort: closed element set, open lever set, enum-typed params, static include graph. Every question a language server answers is decidable without executing anything — the no-evaluator principle is what makes the LSP cheap.

The concrete surface:

| LSP feature             | Serves                                                                                    | Backed by                     |
| ----------------------- | ----------------------------------------------------------------------------------------- | ----------------------------- |
| Diagnostics             | all spec rules, param law, join checks, variant coverage, include resolution              | the compiler                  |
| Completions             | lever names per element, param names and domains, step names from `steps/`, include paths | declarations plus file system |
| Hover                   | lever documentation — the spec's failure-mode tables become hovers                        | the spec, imported as data    |
| Rename                  | step-name refactor across charter references, page filename, cmds tables                  | the join graph                |
| Go-to / find references | charter step to page and back; include to target                                          | the join graph                |
| Semantic tokens         | element, lever, param, prose                                                              | the grammar                   |

The highest-value diagnostic is the join check: it deletes the `not_found`-at-flight failure class. The highest-value completion is the step name, because today the author of `core/workflow` writes `order` numbers and step names with no machine to catch drift.

The authoring workflow itself — `core/workflow` — becomes the first beneficiary: its `lint` step upgrades from prose discipline to compiler diagnostics, and its writers receive the same errors in the same session.

## Migration

The landing pad already exists: `entries.ts` ranks `.qtm` above `.md` and `.njk`, and the walker keeps one entry per base name. Per-entry precedence means a migrated charter can sit beside unmigrated siblings with no flag day.

Proposed order, leaf families first:

| Step | Work                                                                                                              | Risk                    |
| ---- | ----------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 1    | Compile golden renders for the current corpus; lock them as the equivalence bar                                   | low — read-only         |
| 2    | Migrate `lean/code` and `lean/handoff` — params, include, presets, cmds join                                      | low                     |
| 3    | Migrate `okf` — the `distill` three-variant charter is the stress test for variant coverage                       | medium                  |
| 4    | Migrate `core/eval`, `lab`, remaining `lean`                                                                      | low                     |
| 5    | Migrate `core/workflow` last; it authors workflows, so it must write QTM natively before the corpus depends on it | highest — the meta-risk |

After migration the extension set collapses to two: `.qtm` charters, `.md` step pages. The `.njk` drift (`lab/charter.njk` with no Nunjucks in it) disappears with the format that caused it.

The corpus coexists with the seed during migration, per the working agreements: live workflows in `.agents/quantm/workflows/` migrate first; loopback to the seed is a separate, sanctioned step.

## Refusals

Choices made by not building:

- No expression language. Guards, `until`, `each`, `carry` stay charter-language prose; the spec's no-evaluator stance is the language's constitution.
- No `extends`, macros, filters, or loops. The corpus uses none; include-with-params covers the observed algebra.
- No unification or deep merge. First-wins at every layer — sections, roots, cmds — matching the engine's existing discipline.
- No single-file workflows. The directory is the unit; the step page is the delivery unit and the laziness boundary.
- No free-form params into paths or structure. Enum-only, declared, total.
- No new control elements. `step`, `condition`, `when`, `default`, `cycle` is the closed set; growth is levers, and a new element is a versioned spec change that should be expensive.

## Risks and Open Questions

Risks:

| Risk                                                                                                      | Exposure                             | Mitigation                                                                                  |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------- |
| Grammar ossification — a closed element set resists a future control need (parallel steps, sub-workflows) | real; unknowable today               | levers as the growth axis; a new element is a deliberate spec revision, not a template hack |
| Byte-identity fails on whitespace subtleties                                                              | low-medium                           | golden renders before any migration; per-workfile equivalence sign-off                      |
| Variant cardinality grows past usefulness                                                                 | low today (3 variants max in corpus) | compiler bound with a diagnostic                                                            |
| `core/workflow` authors in the new format badly during transition                                         | the meta-risk                        | migrate it last; compiler diagnostics in its lint step first                                |
| `_os/` shared fragments live outside the workflows tree — their include law is unexamined here            | unknown — outside my sources         | treat as the first compile-time include checks to write                                     |

Open questions:

- Whether the index projection should deduplicate near-identical variants (today `loops` indexes raw file text; per-variant indexing would inflate the corpus with `distill` × lens × mode near-duplicates).
- Whether `params` accepts a default-from-context form — the `kind: inline` frontmatter key already behaves as a zero-param variant selector, and unifying the two mechanisms may simplify `kind.ts`.
- Whether cmds' two substitution syntaxes can collapse to `{{ }}` inside TOML values without breaking the args contract in `leap.ts`.
- The exact wire form of compile errors returned through `leap` — they inherit the `isError` transport convention, but the wording contract with the flying agent needs its own spec pass.

## Verdict

The investigation asked for a middle ground between Nunjucks and YAML/TOML. My finding: the middle ground already exists in the corpus, informally. The control grammar is a sound language design — closed elements, open levers, prose semantics, failure-mode mapping. The composition actually used is three small operators: interpolation, selection, inclusion. What was never built is the container: declarations, named variants, a checked join, one resolution story.

Recommendation: build QTM as that container — promote the control grammar from convention to compiled language, declare params as enums, make variants named and total, keep include-with-params as the sole inheritance mechanism, keep step pages as the delivery unit, and keep root precedence as the deployment override. Serve it with a language server; the no-evaluator principle makes one cheap.

Nunjucks's general power is the root cause of the scattering, and none of that power is in use. The system does not need a better template engine. It needs its own language, compiled.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar: elements, levers, nesting rules, no-evaluator stance
- `.agents/quantm/workflows/lean/code/` — charter.md, cmds.toml, probes.yaml, mixed `.md`/`.njk` steps
- `.agents/quantm/workflows/lean/handoff/` — `_loader.njk`, `presets/*.njk`, dynamic include in `steps/presets.njk`
- `.agents/quantm/workflows/core/workflow/charter.njk` — two workflow DAGs branched by `kind`
- `.agents/quantm/workflows/okf/distill/charter.njk` — three-variant charter, hand-rolled param validation
- `.agents/quantm/workflows/lab/charter.njk` — extension drift: `.njk` with no template syntax
- `apps/loop/src/tools/loop/entries.ts` — roots, walker, extension precedence, `_`-skip
- `apps/loop/src/tools/loop/leap.ts` — render-and-strip delivery, cmds/probes resolvers, Levenshtein hint
- `apps/loop/src/tools/loop/loops.ts`, `schemas.ts`, `kind.ts` — search surface, param schema, kind boundary
- `apps/loop/src/core/renderer.ts`, `markdown.ts`, `datafile.ts`, `ranker.ts` — the six parsers and the BM25 field law
