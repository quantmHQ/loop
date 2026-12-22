---
title: DSL Investigation — Compiler Design
description: Reduces the workflow template system to a compilation pipeline, diagnoses the scattering as a missing front half, and reconstructs a document compiler with a staged migration.
---

# The Workflow DSL Is a Document Compiler

## Evidence base

Claims in this report rest on four sources read in full: the control grammar spec (`261210-01`), the live workflow corpus under `.agents/quantm/workflows/`, the MCP surface under `apps/loop/src/tools/loop/` (`leap.ts`, `loops.ts`, `entries.ts`, `kind.ts`, `schemas.ts`), and the core under `apps/loop/src/core/` (`renderer.ts`, `prompts.ts`, `markdown.ts`, `datafile.ts`, `ranker.ts`). Corpus measurements are grep counts over that tree.

| Measurement                           | Value                                                                                        |
| ------------------------------------- | -------------------------------------------------------------------------------------------- |
| Workflow files (`.njk` + `.md`)       | 77 (54 njk, 23 md)                                                                           |
| Charters                              | 16 (15 carry `description`, 6 carry `kind: inline`)                                          |
| Pages embedding a `<workflow>` block  | 17                                                                                           |
| Control grammar nodes in prose        | 119 `step`, 22 `condition`, 7 `cycle`, 12 `when`, 10 `default`                               |
| Files using any `{% %}` tag           | 13 of 54 njk                                                                                 |
| Nunjucks tag inventory                | 16 `if`, 5 `elif`, 14 `else`, 4 `include`, 3 `set` — 0 `for`, `macro`, `block`, `extends`    |
| Interpolated variables                | `{{ okf }}` (32), `{{ adrs }}` (5), `{{ lens }}` (2), plus one inline conditional expression |
| Leap params in live use               | `kind`, `mode`, `lens`                                                                       |
| Data files                            | 3 `cmds.toml`, 1 `probes.yaml`, 2 `_cmds/*.py`                                               |
| Separate parsers in the delivery path | 4 (nunjucks, flat frontmatter regex, smol-toml, yaml)                                        |

## First principles

### The system already is a compiler — with half the stages missing

Quantm delivers instructions just-in-time. Reducing the mechanisms to compilation stages:

| Compiler role                 | Quantm mechanism                                                                             |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| Source files                  | charter pages, step pages, fragments, `cmds.toml`, `probes.yaml`                             |
| Preprocessor / macro expander | nunjucks render with facts (`okf`, `adrs`) + leap `params`                                   |
| Symbol table                  | `entries.ts` scan — `at` paths, one entry per base name                                      |
| Linker                        | root precedence (project → global → bundled), extension precedence (`.qtm` > `.md` > `.njk`) |
| Loader                        | `leap` — address resolution (`seek`), render, frontmatter strip, delivery                    |
| Object code                   | the delivered prompt text                                                                    |
| Interpreter / runtime         | the LLM flying the loop                                                                      |
| Index / lookup                | `loops` BM25 over frontmatter-marked pages                                                   |
| Side-channel loaders          | `cmds` resolver, `probes` resolver                                                           |

The front half — lexer, parser, semantic model, diagnostics — does not exist. No stage of the pipeline reads the `<workflow>` block. `leap.ts` resolves steps by path convention (`workflows/<name>/<routine>/steps/<step>`), renders the template, strips frontmatter via `meta()`, and returns text. The control grammar's spec (`261210-01`) is a language manual with no implementation; the templates are an implementation with no language spec. Every maintenance pain in the corpus traces to one of those two gaps.

Boundary: the LLM stays the interpreter. "There is no evaluator" is a product decision — guards are checkable statements in charter language, evaluated by the worker, not the control plane. The reconstruction below compiles to delivery, never to execution. Nothing proposed here gives the engine a guard evaluator.

### The delivered text is an ABI

Two contracts must stay stable through any format change:

- The emitted prompt text. The corpus prose is hand-tuned; flight behavior is a function of the delivered bytes. A workflow migrated to a new surface must render byte-identical, or the change is a behavioral change requiring an eval flight.
- The leap address space and failure semantics. `workflows/<name>/[<routine>/][charter | steps/<step>]`, slug grammar, `not_found` with a Levenshtein hint, first-root-wins with no merge. The agent-side contract (`schemas.ts`) is already published; it is the API.

### Binding time is the whole argument

Every check in this system has a moment it can first fire. The current pipeline binds almost everything as late as possible:

| Fact                                     | Bound today                                  | Could bind                        | Gain                                            |
| ---------------------------------------- | -------------------------------------------- | --------------------------------- | ----------------------------------------------- |
| Root and extension precedence            | scan time                                    | scan time (unchanged)             | —                                               |
| Frontmatter shape                        | render time (regex, silent on block scalars) | authoring time                    | loud malformation                               |
| Flow structure (nesting, forms, `order`) | never — the LLM interprets mid-flight        | authoring time                    | the grammar spec becomes executable             |
| Step-to-page link                        | flight time (`not_found`)                    | authoring time                    | the most expensive failure becomes the cheapest |
| `cmds` / probes shape                    | leap time (stderr warns)                     | authoring time                    | visible malformation                            |
| Param names and values                   | render time, inside `{% if %}`               | authoring time                    | enumerable surface                              |
| Dispatch table completeness              | flight time (include error)                  | authoring time                    | closed table                                    |
| Engine facts (`okf`, `adrs`)             | leap time                                    | leap time (paths are per-install) | —                                               |
| Guard truth                              | flight time, by the worker                   | never (by design)                 | the product itself                              |

Boundary: facts and guard truth stay late-bound on purpose — facts differ per install, guards belong to the interpreter. Everything else in the table is authoring-time knowledge currently paid for at flight time, in tokens, mid-session.

### Partial emission is the JIT contract

Just-in-time delivery constrains the emit stage directly: the compiler may never require the whole module to emit one unit. The charter is the header delivered at entry; each step page is an object file delivered on demand; the agent holds the thread between deliveries. This is demand-driven codegen with the LLM as the driver — `leap` is the `dlopen` of the corpus. Any proposed IR must therefore stay per-unit emittable: no whole-program analysis in the emit path, no cross-page inlining that changes delivered bytes. The link stage runs per module; the emit stage runs per entry. The corpus layout (one file per step) is not an accident to fix — it is the emission boundary, and the DSL keeps it.

### What Nunjucks actually provides here is not inheritance

Nunjucks was chosen for its inheritance; the corpus never exercises it. `extends`, `block`, `macro`, and `for` appear zero times across 54 njk files. The composition the corpus needs, measured by usage:

| Composition need                     | Current mechanism                                    | Count             |
| ------------------------------------ | ---------------------------------------------------- | ----------------- |
| Interpolate engine facts into prose  | `{{ okf }}`, `{{ adrs }}`                            | 37 uses           |
| Interpolate a selected variant value | `{{ lens }}`, one inline conditional                 | 3 uses            |
| Select between document variants     | `{% if kind/mode/lens %}`                            | 16 if-blocks      |
| Share a fragment across workflows    | `{% include '_loader.njk' %}`, `_os/interpreter.njk` | 3 static includes |
| Dispatch to an open set of fragments | `{% set %}` + computed include path                  | 1 (`presets.njk`) |

Choice: the requirement behind the inheritance reasoning is composition — fragment reuse, variant selection, and open extension. Those three primitives, name-checked at authoring time, are the entire macro layer the corpus needs. Class-style inheritance is dead weight; Turing-complete template logic is the cost currently paid for it.

### The compilation unit boundary is wrong

The pipeline's unit is the file; the system's unit is the module — charter + step pages + cmds + probes + presets. Cross-file invariants (step `name` ↔ page filename ↔ cmds table key) are held by naming convention and agent discipline. `core/workflow/steps/lint.njk` is the proof: a hand-written semantic pass, flown by an LLM as a markdown checklist, checking exactly what a compiler would check mechanically — "every confirmed step name is one page and one matching charter `name`", "every step, condition, and cycle carries `order`", "names are kebab case", "`kind: inline` is present for `inline` and absent for `agent`", "a step with `inline="true"` carries an instructional and complete body". Three failed passes halt — a build loop executed in tokens.

## The scattering, itemized

The maintenance pain is not one bad format; it is eleven conventions across four file types, each grown the implementation it needed:

| Concern                  | Surface                                          | Parser                                               | Checked anywhere  |
| ------------------------ | ------------------------------------------------ | ---------------------------------------------------- | ----------------- |
| Page text                | `.njk` / `.md` duality                           | nunjucks / none                                      | no                |
| Loop metadata            | flat frontmatter                                 | `markdown.ts` regex (block scalars degrade silently) | LLM checklist     |
| Control flow             | XML-in-prose                                     | none — decorative to the engine                      | LLM checklist     |
| Variant selection        | `{% if %}` over params                           | nunjucks                                             | no                |
| Fragment reuse           | `{% include %}`                                  | nunjucks                                             | render-time only  |
| Dispatch                 | computed include path                            | nunjucks string arithmetic                           | no                |
| Step commands            | `cmds.toml`, two shapes (string / command table) | smol-toml                                            | warns on stderr   |
| Probes                   | `probes.yaml`                                    | yaml                                                 | no                |
| Command scripts          | `_cmds/` dir + `filename` convention             | none                                                 | `existsSync` warn |
| Engine facts in commands | `{okf}` / `{adrs}` replaceAll                    | none — a second interpolation dialect                | no                |
| Shared OS fragments      | `_os/*.njk` in the bundle, include-only          | nunjucks                                             | no                |

Three interpolation dialects exist for one concept: `{{ okf }}` in pages, `{okf}` in command args (with braced-words-as-hints passthrough in `leap.ts`), and guard prose referencing the same stores. Four parsers share no model. Charters come in three structural dialects — XML-tagged sections (`okf/distill`), markdown H2 sections (`lean/code`), and plain prose (`lab`, whose flow is "Workflow: observe → transform → report", no XML at all). None of this is wrong per file; all of it is uncheckable as a whole.

The late-binding costs, concretely:

- A missing step page surfaces as `not_found` mid-flight — the most expensive possible moment, with the worker holding a half-session.
- The params a workflow accepts are undiscoverable; `distill`'s `mode` and `lens` exist only inside `{% if %}` branches.
- The computed include in `presets.njk` cannot be checked without rendering; a renamed preset file fails at flight time, and the fallback branch hand-maintains the valid lens list in prose.
- `distill/charter.njk` packs three entire charters (fix commission, lens error, domain/concept variants) into one file stitched with conditionals; no tool can answer "what does the domain variant render to" without executing the template.

## What the language must express

Requirements drawn from the corpus, not aspiration:

- Structure the flow: the `step` / `condition` / `cycle` grammar with its levers, as data — parsed, checked, indexable.
- Carry prose bodies verbatim: pages are prose-first; the format must not escape or reflow the author's writing.
- Composition primitives, exactly three: named fragment inclusion, variant selection over declared params, and dispatch over an open fragment table.
- Fail loudly, early: every check the `lint.njk` checklist performs mechanically, at authoring time.
- Stay interpretable by the LLM: guards, carries, `each` sets, and closure authorities remain charter language. The DSL names and reference-checks them; it never evaluates them.
- Serve the plumber: learnable from one example, diagnostics as messages, completion offered over the levers. CUE failed this persona; the data zone stays flat scalars and lists, never expressions.
- Reserve forward surface: declared hooks (custom functions) and remote agents, without designing either into the core grammar.

## Reconstruction — the document compiler

### The pipeline

Proposed stages, each mapped to what exists today and what it adds:

| Stage             | Replaces                           | Adds                                                          |
| ----------------- | ---------------------------------- | ------------------------------------------------------------- |
| Scan / lex        | extension walk (`entries.ts`)      | zone-aware: header, flow, prose                               |
| Parse             | nothing                            | header → typed record; flow → control AST; prose stays text   |
| Semantic analysis | LLM checklist (`lint.njk`)         | the full check catalog, at authoring time                     |
| Link              | `scan` root + extension precedence | module assembly: pages, fragments, cmds, probes into one unit |
| Specialize        | nunjucks `{% if %}` render         | declared variants and dispatch, closed over known keys        |
| Emit              | nunjucks render + `meta()` strip   | byte-stable text from the AST                                 |
| Deliver           | `leap`                             | unchanged — JIT, `not_found`, did-you-mean                    |

The semantic model — module manifest + flow tree + fragment graph — is the deliverable. The `.qtm` surface is the model's native serialization, adopted file by file. Build the model and the checks and the language service fall out; the syntax is the last decision, not the first.

The `.qtm` extension is already reserved with highest precedence in `entries.ts` (`EXT = ['.qtm', '.md', '.njk']`) — no runtime change is required for a new surface to coexist.

### The document shape

One file per delivery unit (the file boundary stays the delivery boundary — JIT loading depends on it). Three zones, matching what pages already informally are. Sketch for `lean/bugfix`:

```
---
description: Diagnoses one evidence artifact to the cause and the fix direction.
---

prose forbidden
  Never fix anything — the diagnosis states the fix direction; the fix is described, not applied.
  Never write twice — the diagnosis, into the record folder, is your only write.
end

flow
  step record (1)
  step trace (2)
  condition guard "the evidence reproduces on this machine" (3)
    step reproduce (1)
  end
  step diagnose (4)
  step handoff (5)
end
```

A dynamic step stays a reference — `step record (1)` with no body resolves to `steps/record.qtm` at link time, exactly as `<step name="record" order="1"/>` resolves to `steps/record.njk` today. An inline step carries its body in the flow zone. The surface is deliberately close to the existing XML grammar and the existing charter shape; migration is mostly mechanical re-indentation, not translation.

### Variants — replacing `{% if %}` preprocessor stitching

The `distill` case, reconstructed:

```
---
description: Distills one record into domain or concept pages, by lens.
params:
  mode: [run, fix]
  lens: [domain, concept]
---

variant mode=fix
  flow
    step repair (1, inline): Fix every finding in the page …
    step output (2)
  end
end

variant mode=run
  prose identity …
  flow
    step draft (1) … step audit (5)
  end
end
```

What this buys over `{% if mode == 'fix' %}`: the params are declared and enumerable (the `loops` index and the language server can list them); every variant is parseable independently; an unknown `lens` value fails at authoring or leap time with the valid keys in the message, replacing the prose error branch the current charter teaches the agent to relay. The lens-specific forbidden lines become variant-level overrides of the prose zone rather than interleaved conditionals inside one list.

### Dispatch — replacing the computed include

The `presets` case, reconstructed:

```
---
params:
  lens: presets
---

prose body
  Presets set reader expectations …

dispatch lens -> presets
  changelog  -> presets/changelog.qtm
  diagnosis  -> presets/diagnosis.qtm
end
```

The `lens: presets` declaration types the param as a dispatch key over the `presets/` table below. The table is closed at compile time: every row's fragment must exist. Adding a preset = adding a file plus a row; the fallback branch's hand-maintained lens list disappears. The param value selects the row at leap time; an unknown value fails loudly listing the keys — the same contract `presets.njk`'s else-branch approximates in prose.

### Fragment inclusion — replacing `{% include %}`

The two `handoff.njk` step pages that `{% set lens = 'changelog' %}` then include `_loader.njk` become:

```
use workflows/lean/handoff/_loader with lens = changelog
```

Static, named, checked at link time. The `_os/interpreter.njk` include is the same primitive. The macro layer ends here: interpolation of facts, `use`, `variant`, `dispatch`. No expression language, no string arithmetic, no recursion — a total language, terminating by construction. That bound is what makes reasoning, caching, and tooling tractable, and it is what Nunjucks cannot promise.

### The check catalog

Each row is a mechanical check the LLM checklist flies today, moved to authoring time:

| Check                                                                        | Catches                         | Today caught by |
| ---------------------------------------------------------------------------- | ------------------------------- | --------------- |
| Nesting legality — no `cycle` within `cycle` (direct or through `condition`) | grammar violation               | checklist prose |
| Condition form exclusivity — `guard` + direct children XOR `when`/`default`  | form confusion                  | checklist prose |
| Every node carries `order`; `order` unique per scope                         | ordering drift                  | checklist prose |
| Every dynamic step `name` has a page in the module                           | mid-flight `not_found`          | flight failure  |
| Every page has a matching charter step (no orphans)                          | dead files, index noise         | nothing         |
| `inline="true"` steps carry non-empty bodies                                 | empty instruction delivered     | nothing         |
| `cmds` table keys reference existing steps                                   | dead command tables             | nothing         |
| Variant closure — every declared variant parses to a valid document          | broken render at flight time    | flight failure  |
| Dispatch closure — every row's fragment exists                               | include error at flight time    | flight failure  |
| Slug grammar, kebab-case page/name link                                      | leap-time `safeParse` rejection | leap failure    |
| Charter section order — `identity`, `forbidden`, `mission`, `<workflow>`     | authoring drift                 | checklist prose |

The guard prose, carry names, and closure authorities stay unchecked by the compiler — `okf/lint`'s business, human judgment, and the flying LLM respectively. One reference check is cheap and worth taking: a condition guarding on "findings exist in the carry" where no cycle declares a carry for findings is a name-resolvable defect today invisible.

### The index dividend

`loops` ranks the corpus by BM25 over full text — `ranker.ts` weights title, description, path, and body, and only frontmatter-carrying pages index. The semantic model upgrades the index from text-shaped facts to structure-shaped facts: declared params (query "distill domain" matches on the param enum, not on prose luck), step names as indexed fields, `kind` without render, dispatch keys. Search quality is currently capped by what frontmatter happens to say; the model makes the index query the grammar instead of grepping the prose. No change to `ranker.ts`'s math is required — the fields it consumes get richer sources.

## Language service

With a real grammar and the semantic model, the service is a linear investment:

| Feature                  | Basis                                                                                                                 |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Document symbols         | flow tree per file; module tree per folder                                                                            |
| Goto definition          | step name → page file; dispatch row → fragment                                                                        |
| Find references / rename | step name across charter, page, `cmds` key — the highest-value operation in the corpus today, impossible mechanically |
| Diagnostics              | the check catalog                                                                                                     |
| Completions              | levers, step names, fact names, declared param keys, dispatch rows                                                    |
| Hover                    | lever semantics from the grammar spec                                                                                 |

The status quo alternative — a language service over markdown with embedded XML and nunjucks — requires multi-language embedded tooling and still cannot resolve the macro layer, because the variant and dispatch information lives inside template conditionals. The single-grammar document is what makes the LSP cheap enough to actually happen.

Hypothesis: completions plus diagnostics over the check catalog are what make the DSL servable to the plumber persona; without them the DSL is a new syntax to learn, with them it is a form that fills itself in and argues back.

## Hooks

Precursors already in the corpus: `okf/lint/cmds.toml` invokes `_cmds/mechanical.py` through the command-table shape (`command`, `filename`, `args` with `{okf}` injection); `lean/code/probes.yaml` declares named commissions for eval flights. Both are stringly foreign functions — declared by convention, invoked by the cmds/probes resolvers, outputting text into the delivery stream.

Proposed direction, matching both: hooks are declared content providers, not evaluators.

- A command hook declares its name, its invocation, and the step it serves; the link stage checks existence and shape, unifying `{okf}`/`{{ okf }}` into one interpolation namespace.
- A probe hook stays a module-scoped commission — a declared work item for eval flights.
- The output contract stays text into the prompt stream. Hooks never answer guards; a hook that could close a cycle would move closure authority out of the worker and break the "no evaluator" boundary.

Open question, deliberately not designed: mechanical guard checks (a hook asserting "the build is green" as a guard input). The semantic model makes this possible later without grammar changes; adopting it is a product decision about where closure authority lives, not a syntax decision.

## Remote agents

The corpus already parameterizes the consumer: `prompts.ts` renders `agents/flywheel/<client>.njk` per client, and the render space is built per connection. Two extensions fall out of the model:

- Emission per target: the emit stage takes the consumer (local flywheel, remote agent class) and renders the appropriate shape from the AST. Sources never change; multi-target emission is a codegen parameter.
- Remote module roots: a root kind that fetches object files over the network, slotting into the existing precedence chain. The leap address space, first-root-wins, and `not_found` semantics stay identical, so agent-side behavior is unchanged.

Boundary: guards still execute on whatever agent flies the loop — charter language is target-independent by construction, since it is never compiled.

## Migration

Staged, each step independently valuable and abortable:

- Stage 1 — front half over the existing surfaces. Parse the `<workflow>` blocks in today's `.md`/`.njk`, run the check catalog, build the module model, expose it as a lint command. No surface change; the LLM checklist retires from mechanical items. This is the bulk of the maintenance relief.
- Stage 2 — the `.qtm` surface for the composition pain points: `distill` (variants), `handoff` presets (dispatch), the shared loader (use). Extension precedence already ranks `.qtm` first; both surfaces coexist indefinitely. Gate: byte-stable emission against the pre-migration render, per file. Where byte-stability is impossible (de-duplicating the `{okf}` dialect), a separate change with an eval flight — the same discipline loopback already requires.
- Stage 3 — language service, hook declarations, remote roots, in that order of value.

Risk register:

| Risk                                                                       | Mitigation                                                                                                                |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Grammar creep toward an expression language                                | the macro layer is fixed at four constructs; growth requires retiring one                                                 |
| Variant files splitting the one-file readability `distill` authors rely on | variants stay zones in one document, not separate files                                                                   |
| Emission drift changing flight behavior silently                           | golden-render comparison per migrated file; eval flights for any intended drift                                           |
| Front-half checks rejecting the existing corpus wholesale                  | checks ship as warnings first; the corpus is the test set — every current violation is either fixed or the check is wrong |
| LSP effort outrunning value                                                | the check catalog ships as a CLI first; the language service is Stage 3                                                   |

## Candidates considered

The middle ground was evaluated against the corpus's actual requirements: structure, the three composition primitives, prose-native bodies, checkability, and the plumber persona.

| Candidate                                                 | Structure                      | Composition                                                     | Prose                 | Verdict                                                                                                                                                                 |
| --------------------------------------------------------- | ------------------------------ | --------------------------------------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status quo + lint discipline                              | XML-in-prose, unparsed         | nunjucks (unbounded)                                            | native                | rejected — the checks stay conventions; the failure modes are structural                                                                                                |
| YAML / TOML + external build step                         | native                         | none in-language — includes and variants live in the build tool | strings with escaping | rejected — authoring splits (edit YAML, debug emitted markdown); the flow grammar still lives inside strings; no LSP for the composition layer                          |
| CUE                                                       | native, constraints            | unification                                                     | strings               | rejected upstream and confirmed — engineer-facing concepts, hostile to the plumber persona                                                                              |
| JSON-family (JSON5/JSONC)                                 | native                         | none                                                            | escaped strings       | rejected — the corpus is prose-heavy; string-escaped bodies murder the writing experience and diffs                                                                     |
| Markdown + embedded-language LSP (parse the existing XML) | partial                        | nunjucks unchanged                                              | native                | viable as Stage 1 — this report's front half over existing surfaces; it cannot name variants or check dispatch because that information is inside template conditionals |
| Three-zone `.qtm` DSL                                     | parsed flow AST + typed header | `use` / `variant` / `dispatch`, closed and checked              | native                | proposed — the minimal language covering the measured requirements and no more                                                                                          |

Choice: the DSL wins not by feature count but by minimality — four macro constructs, zero expressions, checks on everything the corpus currently flies by checklist. The Stage 1 row is deliberately also the DSL's first stage: the semantic model and check catalog serve both surfaces, so the candidate decision is not a fork in the road but a sequence.

## Verdict

The investigation's premise — a middle ground between Nunjucks and YAML/TOML — resolves differently than framed: the missing artifact is not a syntax but a compiler front half. The control grammar is already the DSL; it has a spec (`261210-01`) and no implementation, while the templates have an implementation and no spec, and the checks fly as an LLM checklist.

Recommendation: build the semantic model and the check catalog over the existing surfaces first; introduce the `.qtm` three-zone serialization where composition hurts (`distill`, presets, the loader); keep the macro layer bounded to interpolation, `use`, `variant`, and `dispatch`; keep the LLM as the interpreter and the leap address space as the ABI. Nunjucks's inheritance was the stated reason for the choice; the corpus shows the requirement was composition. Give the composition a grammar, and the language server, hooks, and remote agents stop being migrations and become stages of one compiler.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar spec
- `.agents/quantm/workflows/` — the live corpus (all measurements above)
- `apps/loop/src/tools/loop/leap.ts` — delivery, cmds/probes resolvers, `{okf}` dialect
- `apps/loop/src/tools/loop/entries.ts` — symbol table, root and extension precedence, `.qtm` reservation
- `apps/loop/src/core/markdown.ts` — frontmatter regex parser
- `apps/loop/src/core/renderer.ts`, `apps/loop/src/core/prompts.ts` — render space, per-client emission
- `.agents/quantm/workflows/core/workflow/steps/lint.njk` — the LLM-flown check pass this proposal mechanizes
