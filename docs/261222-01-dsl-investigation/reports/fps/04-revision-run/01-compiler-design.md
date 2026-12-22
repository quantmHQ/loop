---
title: Compiler Design — the QTM Workflow Language
description: Reads the engine as a compiler, locates the missing stages behind each named pain, and proposes a single-source workflow document that compiles to just-in-time prompt pages.
---

# Compiler design: one source language, one symbol table, paginated output

## Verdict

The engine is not a compiler. It is a loader with a macro expander: `seek` links a call to a file, `leap` pages one file in per call, and Nunjucks expands variables at page-in time. Nothing between authoring and delivery parses the workflow, builds a symbol table, or checks anything — the control grammar is never read by the engine, the template logic is never validated, the params are never declared.

Every pain in the brief maps to one missing compiler stage, not to a wrong syntax choice:

| Pain                                                              | Missing stage                                                                            |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Templates scattered across charter, steps, TOML, presets, loaders | no single source language — four dialects, no shared representation                      |
| Maintenance is a horrible experience                              | no diagnostics — the spec's failure-mode levers are prose, not checks                    |
| A step cannot be found or run outside its workflow                | no symbol table — `loops` indexes frontmatter files only, steps carry none               |
| The engine is blind to params                                     | no declaration site — the schema accepts any record, nothing names what a workflow needs |
| Hover-render is impossible                                        | no deterministic render — Nunjucks must be executed to know its output                   |
| Visual designer has nothing to consume                            | no IR — the flow lives as prompt text, not as a graph                                    |

Proposal: a `.qtm` workflow document — one markdown file per workflow holding frontmatter (params, kind), charter prose, a small flow grammar, and colocated step bodies — compiled by a frontend that validates it into a symbol table plus flow graph, and delivered by backends that emit the pages the agent already consumes today. Just-in-time delivery survives as a codegen property: the compiler paginates, the engine keeps serving one page per leap.

Boundary: the DSL is a delivery schedule, not a program. Guards stay charter-language statements with no evaluator; the agent remains the interpreter of the flow. The engine's semantics stay limited to which page is served when. Compiling the workflow must not drift into executing it.

## The engine today: a loader with a macro expander

The delivery pipeline in `apps/loop/src/tools/loop/leap.ts`:

1. `seek` maps a leap call to candidate paths — `workflows/<name>/charter`, `workflows/<name>/<routine>/charter` with the sibling file as fallback, `workflows/<name>/steps/<step>`. This is link-time symbol resolution by filesystem path, with root precedence (project `.agents/quantm`, then global — the bundled root is the install source, never a runtime root; `scan` keeps the first root that lists an entry).
2. `scan` walks the roots, skipping `_`-prefixed files and ranking extensions `.qtm` > `.md` > `.njk`. This is the object file table — one entry per base name, shadows resolved at scan time.
3. `njk.render(hit.file, { ...facts, ...params })` expands the page with per-connection facts (`okf`, `adrs`) and caller params. This is macro expansion at page-in time.
4. `meta` strips frontmatter and returns the body. Delivery.

Four languages coexist in a workflow, none of them owned by the engine:

| Language                                               | Where                          | Who interprets it                         |
| ------------------------------------------------------ | ------------------------------ | ----------------------------------------- |
| Control grammar XML (`step`, `cycle`, `condition`)     | charter bodies                 | the agent, via the `inline.md` cockpit    |
| Nunjucks (`{{ x }}`, `{% if %}`, `{% include %}`)      | `.njk` and `.md` pages         | the engine, at render time                |
| TOML/YAML (`cmds`, `probes` tables)                    | data files next to the charter | the engine, at `cmds`/`probes` call time  |
| Marker vocabulary (`mission`, `forbidden`, `frame`, …) | charter and step prose         | the agent — they are arbitrary delimiters |

The engine has no representation of any of these beyond file paths. It never parses `<workflow>`. It cannot answer "what steps does this workflow have", "what params does it need", "what does this step render to" — the information exists only as prompt text and filesystem layout.

Two symptoms from the corpus show the cost of the missing semantic pass:

- `okf/distill/charter.njk` hand-rolls runtime type checking in prompt text: `{% elif lens != 'domain' and lens != 'concept' %}This charter requires a lens. Reload with the lens param…` — a template emulating a type error at delivery time, after the agent already spent a leap.
- `workflows/lean/handoff/presets/*.njk` are unreachable by any leap. `name()` inverts their five-segment path to `{ name: 'lean', routine: 'handoff' }` — the same call as the charter — and `AT_SCHEMA` caps at four slugs. Only Nunjucks' internal `{% include %}` can reach them. Files that exist but no tool address can name are the linker's missing symbol table, made visible.

## First principles: what a workflow is

Strip the file formats and a workflow is six primitives:

| Primitive     | What it is                                                    | Today's carrier                                     |
| ------------- | ------------------------------------------------------------- | --------------------------------------------------- |
| Delivery unit | one prompt page the agent consumes in one leap                | charter page, `steps/<name>.njk`                    |
| Schedule      | ordered, guarded graph over the units                         | `<workflow>` XML in the charter body                |
| Variants      | param-selected page content — one definition, several flavors | `{% if lens %}` / `{% if kind %}` / `{% if mode %}` |
| Attachments   | step-scoped commands and probes                               | `cmds.toml` `[step]` tables                         |
| Shared text   | fragments reused across steps and workflows                   | `_loader.njk`, `presets/*.njk`, `_os/*.njk`         |
| Context       | the declared inputs a run needs                               | prose ("The work item is the record folder path")   |

Invariants any redesign must preserve, taken from the engine's design:

- Just-in-time delivery: one page per leap; future step bodies never ride the current page.
- No evaluator: guards are checkable statements; closure authority is named in `until`; the control plane owns cursors (`each`), not expressions.
- Loud failure: missing pages fail `not_found`; missing instructions fail loudly rather than falling back.
- Root precedence: project overrides global overrides bundle; first root wins, no merge.
- Agent-readable output: markdown and XML delimiters the consumer already parses; `inline.md` stays the runtime grammar reference.
- The authoring loop is the primary author: `core/workflow` writes and refines other workflows; the DSL is the interface between that agent and the engine, so it must be writable and lintable by an LLM.

The rest — XML vs YAML vs blocks — is surface syntax. The decision that matters is where the semantic model lives. Today it lives nowhere.

## What the corpus actually exercises

The design envelope is the live feature inventory, nothing more. Scanned across `.agents/quantm/workflows/`:

| Construct                                     | Corpus evidence                                                                                                                           |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Fact substitution                             | `{{ okf }}`, `{{ adrs }}` in `okf/compiler/steps/*.njk`, `okf/distill/steps/*.njk`, `lab/steps/observe.njk`                               |
| Param substitution                            | `{{ lens }}`, `{{ kind }}`, `{{ mode }}` in handoff, core/workflow, lean/code, okf/distill                                                |
| Param variants (branching on one enum)        | `okf/distill/charter.njk` (`lens`, `mode`), `core/workflow/charter.njk` (`kind`), `lean/code/steps/one-test.md` (`kind`)                  |
| Parametric include (fragment chosen by param) | `lean/handoff/steps/presets.njk` — `{% set x = 'workflows/lean/handoff/presets/' + lens + '.njk' %}{% include x %}`                       |
| Cross-workflow fragment reuse                 | `lean/bugfix/steps/handoff.njk`, `lean/code/steps/handoff.njk` — `{% set lens = '…' %}{% include 'workflows/lean/handoff/_loader.njk' %}` |
| Shared OS fragments                           | `core/workflow/charter.njk` — `{% include '_os/interpreter.njk' %}`                                                                       |
| Step-scoped commands                          | `okf/lint/cmds.toml` (`[net-state.lint]` + `_cmds/mechanical.py`), `core/eval/cmds.toml` (`[evaluate]`)                                   |
| Probes                                        | schema and resolver exist (`PROBES_SCHEMA`, `probes()`); no `probes.toml` anywhere in the corpus                                          |
| Grammar-free workflows                        | `lab/charter.njk` — prose only, no `<workflow>` block                                                                                     |

Two corollaries:

- Nunjucks' deeper powers — filters, loops, macros, computed strings beyond the one include-path concat — are unused. The template layer's real load-bearing feature is variant selection plus fragment inclusion, both finite and declarative.
- The substitution vocabularies are already inconsistent: cmds args expand `{okf}`/`{adrs}` (string commands do not), pages use `{{ okf }}`, prose uses machine-filled `<folder>`-style slots for the agent. Three conventions, no declared winner.

## Constraints from the revision

| Constraint                                     | Consequence for the design                                                                                       |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| LLMs author most workflows                     | markdown-native, copy-paste-able, no indentation traps; errors must be diagnosable by the authoring agent itself |
| Consumer is an LLM; form does not matter       | output stays markdown + XML markers; source form is free to optimize for the author                              |
| JIT delivery is the USP                        | the compiler must emit pages, never one merged artifact                                                          |
| Hover a step in the flow → its rendered prompt | render must be a deterministic fold over (facts, params)                                                         |
| Visual workflow designer                       | the flow must lower to a graph the designer can draw, and re-emit                                                |
| Plumber persona (CUE rejected)                 | no expression language, no unification, no type algebra — declaration only                                       |
| Language server, if possible                   | a real AST with symbol resolution; LSP services fall out of the same frontend                                    |
| Hooks and remote agents later                  | foreign functions and runner targets need first-class symbol-table slots now                                     |

## The design space

| Option                                   | Why it fails here                                                                                                                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| YAML/TOML workflow files                 | no variant selection and no fragment reuse — the two features the corpus actually exercises; long prose in block scalars is indentation-hostile for LLM authors                             |
| CUE                                      | unification and type algebra are the wrong mental model for a plumber author; already rejected                                                                                              |
| Keep Nunjucks, add discipline            | semantics stay runtime-interpreted and untyped; hover requires execution; diagnostics stay prose checklists (the `core/workflow` lint step); the four-language scatter remains              |
| Keep XML grammar, add a schema validator | the grammar was never the problem — it is already small and sound; validation without a symbol table still cannot search steps, declare params, or hoover the template logic into one place |
| Custom DSL, compiled                     | covers exactly the corpus envelope, moves all checks to compile time, gives hover/search/designer one IR — at the cost of owning a language                                                 |

Choice: the custom DSL. The cost is real — a grammar, a compiler, an LSP — but every other option leaves at least two named pains unsolved. The middle ground the brief asks for is not a new syntax sensation; it is Nunjucks' composition semantics made declarative and finite, on a markdown document, with a compiler in front.

## The QTM document

One workflow, one file: `workflows/<workflow>/<routine>.qtm` (or `workflows/<workflow>.qtm` for routine-less loops). Markdown with typed zones.

### Layout

````markdown
---
description: Compiles one record folder into the wiki.
params:
  folder: required — the record folder path to compile
---

## charter

You are the knowledge graph compiler, delivering one record folder into the wiki.
The work item is the record folder path.

## forbidden

- Never read a record document or write a wiki page.

## flow

```qtm
step classify inline
  Commission `okf/classify on <folder>` with only the record folder path. …

step compile

cycle settle
  until:    every changed page passes lint with empty findings — the linter owns closure
  carry:    per changed page: its lint session, standing findings, …
  limit:    3
  overflow: mark any remaining failing page halted, …

  condition (any page has standing findings from the prior round)
    step route inline
      For each failing page, resume its owning distiller session …

  condition
    when (first round)
      step check inline
        Commission `okf/lint on <page path>` once per page …
    default
      step recheck inline
        For each fixed page, resume its existing lint session …
```

## step compile

Project the classification, then spawn the specialists. …
````

### Frontmatter

`description` (indexed by `loops`), `kind` (`agent` default, `inline` opts out), and `params` declarations. A param line is `name: required|optional — free description`, or `name: one of a, b — free description` for enums. Enum params are the only variant selectors in the language. A param whose name collides with a fact (`okf`, `adrs`) is a compile error — today a caller param silently shadows the fact in `njk.render`.

### Charter sections

`## charter`, `## mission`, `## forbidden`, and any free `## <marker>` section render verbatim onto the charter page, in document order — the compiler reorders nothing. The markers stay arbitrary — they are prose organization, the revision is explicit about that — but `mission` and `forbidden` are the conventional pair, written in whatever order the author chooses.

### The flow grammar

Line-oriented, indentation-scoped, inside one fenced `qtm` block. The full production set:

| Form                                                       | Meaning                                                                      |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `step <name> [inline]`                                     | a step; order is document position                                           |
| `step <name>` + `halt: <reason>` line                      | terminate the workflow after this step                                       |
| `cycle <name>` + attribute lines                           | a cycle; attributes: `each`, `until`, `carry`, `resume`, `limit`, `overflow` |
| `condition (<guard>)`                                      | guarding form — children run when the guard holds                            |
| `condition` with `when (<guard>)` and `default` sub-blocks | selecting form — first true guard wins, else `default`                       |
| indented prose under a step                                | an inline body — rides the charter page                                      |

Rules the parser enforces, all lifted from the control grammar spec:

- `order` is never written. Position is the single source of truth; the compiler stamps `order="n"` into the emitted XML. The `core/workflow` lint chore "removed step leaves `order` renumbered around the gap" ceases to exist.
- A `condition` with both a parenthesized guard and `when`/`default` children is a parse error — the two forms never mix.
- A selecting `condition` without `default` is a compile error.
- A `cycle` directly or transitively inside another `cycle` is a compile error.
- A `cycle` without `each` and without `until` is a compile error.
- Step names are unique within the workflow, kebab-case, matching `SLUG_SCHEMA`.

The flow block is optional — `lab`-style prose workflows compile fine with zero grammar, same as today.

### Step sections

`## step <name>` carries the instruction body — the content of today's `steps/<name>.njk`. Binding is by name: the flow's `step compile` binds to `## step compile`. A flow step with neither a section nor an inline body fails compilation — the runtime "fail loudly on missing instructions" rule moves to compile time. An `inline` flag in the flow moves the body onto the charter page; body location (flow vs section) and delivery page (charter vs own) are independent decisions.

Attachments, colocated:

```markdown
## step net-state

Run the mechanical linter on every page you touched.

cmds:
lint: python3 _cmds/mechanical.py --wiki {okf} --changed
```

Scripts stay in `_cmds/` beside the `.qtm` file; the compiler resolves the path and fails when the file is missing — today's `existsSync` warning at `cmds` call time becomes a compile error. The two TOML command forms (string, table) collapse into one command line; `{okf}`/`{adrs}` expand everywhere, not only in table args.

`probes:` blocks live on charter sections — the corpus has none, and the DSL merely gives the existing resolver a declared home.

### Variants

Nunjucks conditionals become `when` sub-blocks on any section:

```markdown
## step draft

### when lens = domain

- Never read outside the record handed to you, your root domain, and the knowledge graph index.

### when lens = concept

- Never read `domains/**` — domain references come from the classification.
```

A `when` block renders only when the param equals the value; section base content always renders. Variants referencing undeclared params are compile errors. The distill pattern — a charter that is almost entirely `{% if mode == 'fix' %}` / `{% elif lens %}` — is the same mechanism at charter scale: `## forbidden when mode = fix` sections.

### Fragments

`## fragment <name>` in any `.qtm` or in shared fragment files. A step or charter includes one with a `use` line:

| Form                                               | Replaces                                                                         |
| -------------------------------------------------- | -------------------------------------------------------------------------------- |
| `use glossary`                                     | `{% include '_os/glossary.njk' %}`                                               |
| `use lean/handoff/loader`                          | `{% include 'workflows/lean/handoff/_loader.njk' %}`                             |
| `use {lens}` — fragment named by the param's value | `{% set x = 'workflows/lean/handoff/presets/' + lens + '.njk' %}{% include x %}` |

The parametric form is checked exhaustively: an enum param must map every declared value to an existing fragment, or compilation fails. The dynamic include — the one Turing-flavored construct in the corpus — becomes a validated dispatch table. Fragments substitute facts and ambient params, like any page.

### Substitution

One vocabulary, everywhere:

| Token                     | Meaning                                              |
| ------------------------- | ---------------------------------------------------- |
| `{okf}`, `{adrs}`         | engine facts                                         |
| `{folder}`, `{lens}`      | declared params                                      |
| `<folder>`, `<page path>` | agent-filled slots — literal text, never substituted |

A braced token matching `name ∈ [a-z][a-z0-9-]*` that is not a declared fact or param is a compile error — the `<root-slug>` JSON examples in prose do not match the token shape and pass through as literals. Substitution happens at render time because facts are per-connection; everything else — validation, binding, pagination — happens at compile time.

## What is deliberately absent

The language has no expressions, no filters, no template loops, no computed strings, no conditional expressions, no macro definitions, no `extends` chains. This is the trade that buys everything else:

- Render is a fold over a finite variant table — deterministic, so hover equals delivery, byte for byte.
- Every reference is checkable — no include path is ever computed at runtime.
- The author's mental model is four shapes — sections, flow lines, `when` blocks, `use` lines — and nothing else.

Choice: lose the escape hatch. If a workflow someday needs computed content, the answer is a hook, not a template expression — the escape hatch belongs in the engine, not the prompt.

## The compiler

### Passes

| Pass              | Input → output                                                           | Checks                                            |
| ----------------- | ------------------------------------------------------------------------ | ------------------------------------------------- |
| Parse             | `.qtm` text → document AST (frontmatter, sections, flow entries, bodies) | grammar shape, fence balance, kebab-case names    |
| Semantic analysis | AST → symbol table + flow graph                                          | binding, variants, params, fragments, cycle rules |
| Emit (pages)      | IR → charter page + step pages                                           | nothing — pages are assembly                      |
| Emit (index)      | IR → `loops` index records                                               | steps become searchable entries                   |
| Emit (graph)      | IR → node/edge list                                                      | consumed by the visual designer                   |

The IR node set is the grammar, nothing more: `Step`, `Cycle`, `Condition` (guarding and selecting), `When`/`Default`, `Param`, `Fragment`, `Cmd`, `Probe`. Guards are stored as text on nodes and edges — the graph is drawn with labeled edges, never evaluated.

### The symbol table

One table spans the installed roots with today's precedence. Symbols: workflows (by `name`/`routine` path), steps (qualified by workflow), fragments, params, cmds, probes, facts. This is the object the engine currently lacks — the thing that would answer "what steps exist", "what does this one need", "where is that fragment".

### Diagnostics

The control grammar spec's failure-mode levers, restated as compile-time checks:

| Spec rule                             | Diagnostic                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------ |
| `order` prevents drift                | position-assigned order; renumbering cannot drift                                    |
| `name` prevents lookup mismatch       | flow step with no body and no section → error                                        |
| `inline` seals the body               | `inline` step with no body → error                                                   |
| cycles must not nest                  | cycle within cycle (direct or through conditions) → error                            |
| `until` is the closure authority      | cycle without `until` and without `each` → error                                     |
| `default` prevents silent fallthrough | selecting condition without `default` → error                                        |
| form confusion                        | guard + `when`/`default` on one condition → error                                    |
| loud failure                          | every `use` target, every substitution token, every `_cmds` path resolved or error   |
| param discipline                      | undeclared substitution, param shadowing a fact, variant on undeclared param → error |

What `core/workflow`'s `lint` step checks by discipline today — pages match charter names, description is one sentence, no orphan pages — becomes compiler output. The authoring loop stops linting text and starts reading diagnostics.

## Delivery as codegen: pagination is the JIT

The backend emits pages, never a merged artifact:

- Charter page: charter sections verbatim, a `<params>` block when params are declared, then the compiled `<workflow>` XML — order stamped, inline bodies embedded, dynamic steps self-closing. This is today's charter body, plus the params fix.
- Step page: a `<context>` header (workflow description, step position, neighbors by name, params needed) and the body. Names only in the header — the skeleton is public on the charter page today, and bodies stay hidden until their leap.

Just-in-time delivery is a property of the output layout, so the USP is structural rather than behavioral: the compiler is the authority for what sits on which page, where today that authority is the author laying out XML and separate files correctly. Information hiding by construction replaces information hiding by discipline.

Hover-render is the same fold that delivers the page: bind facts and params, substitute, select variants. Nothing executes — there is nothing to execute. A hover in the editor over `step compile` in the flow shows exactly what `leap({ name: 'okf', routine: 'compiler', step: 'compile', params: { folder: … } })` returns.

## Closing the two engine gaps

### Step lookup and standalone runs

With a symbol table, steps are first-class entries: `loops` matches step bodies and returns their leap calls; `leap` with `name`/`routine`/`step` already resolves — the call surface does not change, only the backing store (a compiled section instead of a sibling file).

Proposed: the `<context>` header on step pages makes each page self-sufficient enough to run alone — workflow description, position, params. `step.md`'s discipline ("leap the charter first, leap the step page next, run one step, stop") gains an engine-backed form: a standalone step run is a leap plus the header, with the charter page one leap away when full context is needed. Trade-off stated plainly: a standalone run carries the mission line, not the forbidden list — degraded guardrails by design, recoverable by one extra leap.

### Params

Declared in frontmatter, so the engine can act before wasting a leap:

- A leap missing a required param answers with the param table and the exact `params:` shape to retry with — the agent then asks the user, which is `inline.md`'s existing rule, now enforceable.
- The charter page carries the `<params>` block, so the agent sees the contract on the first page.
- Enum params make invalid values checkable at the call — distill's hand-rolled "This charter requires a lens" template branch becomes a standard engine answer.

## Future surfaces

Hooks: declared foreign functions — `hooks:` blocks naming an event (before/after step, on halt) and a command contract, resolved and validated like cmds. The symbol table carries them; the render emits them as commission instructions. The escape hatch for computed behavior lives here, in the engine, not in the template layer.

Remote agents: a `runs-on:` field on steps or workflows naming a runner. The IR gains a field, the visual designer gains swimlanes, and delivery needs no new mechanism — a page is already a self-contained, transportable unit; a remote runner receives the page and returns a report. Pagination is the remote protocol, for free.

Visual designer: consumes the graph IR. The grammar constraints make it drawable — cycles do not nest, conditions are two fixed shapes, order is linear within containers. Round-tripping is mechanical: the designer edits the graph, the compiler re-emits the flow block with normalized attributes, one entry per line. The grammar was shaped so that emission is deterministic.

Language server: the same frontend library backs a CLI, the MCP server, and an LSP. Services that fall out: diagnostics as you type, hover with the rendered page preview, goto-definition from a flow step to its section, references and rename across workflows (one symbol table), completions for step names, params, cmds keys, fragments. The `.qtm` fence is an embedded language in a markdown host — the standard LSP pattern for mixed-document languages.

## Migration

The corpus lifts mechanically because every live construct has a target:

| Today                                | QTM                                                  |
| ------------------------------------ | ---------------------------------------------------- |
| `charter.njk` frontmatter            | `.qtm` frontmatter (description, kind, params)       |
| charter body prose + markers         | `##` sections                                        |
| `<workflow>` XML in the charter body | `## flow` fence                                      |
| `steps/<name>.njk`                   | `## step <name>`                                     |
| `{% if param == value %}`            | `### when param = value` / `## … when param = value` |
| `{{ x }}`                            | `{x}`                                                |
| `{% include '_os/x.njk' %}`          | `use _os/x`                                          |
| `{% set %}` + dynamic include        | `use {param}`                                        |
| `cmds.toml` `[step]` tables          | `cmds:` blocks on step sections                      |
| `_cmds/` scripts                     | unchanged, path-validated at compile time            |
| `presets/*.njk`, `_loader.njk`       | `## fragment` sections — leappable symbols           |
| `_os/*.njk`                          | unchanged engine bundle, reachable via `use`         |

Compatibility hooks that already exist in the engine, verified in the source:

- `EXT` ranks `.qtm` above `.md` and `.njk` — a compiled file lands beside the old one and wins resolution, per base name.
- `seek` already carries the sibling-file candidate for routine-shaped workflows — `workflows/okf/compiler.qtm` resolves for `leap({ name: 'okf', routine: 'compiler' })` today.
- The leap call surface — `name`, `routine`, `step`, `params` — is unchanged; the backing store changes under it.
- Root precedence, `not_found` with did-you-mean, frontmatter stripping, the `inline.md` cockpit: all untouched.

Sequencing, one workflow at a time, no flag day:

1. The compiler frontend runs alongside the current pipeline in validate-only mode — every workflow in the corpus compiles or files a diagnostic.
2. `okf/compiler` lifts first (the worked example is the blueprint); old files deleted in the same change.
3. `core/workflow` — the authoring loop — learns to write `.qtm` directly; its lint step shrinks to reading diagnostics.
4. Engine internals follow: `loops` indexes step symbols, `leap` validates params, `cmds` reads the compiled table.

The sync and loopback edges (`apps/loop/src/dx/sync.ts`, manifest stamping) operate on files; the file set shrinks from charter + steps + cmds + presets + loaders to one `.qtm` per workflow, which makes the manifest's job smaller, not different.

## Risks and open questions

- Variant sprawl: a heavily-branched charter (distill) becomes many `when` sections. Readable, but the file grows. Hypothesis: colocated variants still beat scattered `{% if %}` because each variant is a named, navigable block. Needs a distill lift to confirm.
- Single-file size: the largest workflows land around 250 lines of `.qtm`. Fine for reading; the open question is whether the authoring agent edits large documents as reliably as small ones.
- The charter page gains a `<params>` block and step pages gain `<context>` headers — additive tokens the current cockpit does not mention. `inline.md` needs two lines added, or the markers ride unexplained. Open question, not a blocker — LLMs tolerate novel delimiters, and the revision says form does not matter to the consumer.
- Who hosts the LSP: inside the MCP server (one process, one symbol table) or a separate binary per the rust-analyzer model. Unresolved; the frontend library is the same either way.
- Fragment semantics: ambient param capture covers the corpus but is implicit. If fragments ever need explicit holes, `use … with …` is the extension point — deliberately not built now.
- The parse is untested. The grammar is small and the corpus is the test suite, but until the compiler exists, every claim above about diagnostics and determinism is design, not measurement.

## Worked example

`examples/01-compiler-design/` holds the proposal against the live `okf/compiler` workflow:

- `okf/compiler.qtm` — the whole workflow in the proposed format: frontmatter with the `folder` param, charter and forbidden sections, the flow fence with the settle cycle and both condition forms, and the six dynamic step bodies colocated as sections.
- `rendered/charter.md` — what `leap({ name: 'okf', routine: 'compiler' })` returns: today's charter body, compiled from the flow, plus the new `<params>` block.
- `rendered/step-compile.md` and `rendered/step-report.md` — what the step leaps return, with `<context>` headers, one fact-heavy and one fact-free.
- `README.md` — the file-to-section mapping and the render bindings used.

The rendered pages are the point of the exercise: the source changes shape, the delivery does not.
