---
title: DSL Investigation: Prompt Engineering and Token Economics
description: Prices the workflow corpus as a prompt system and proposes the .qtm authoring format — markdown carrier, typed flow blocks, closed slots — compiling to the prompts the flying LLM already reads.
---

## The Question

The control plane compiles workflow definitions into prompts through Nunjucks. Over time, probes and step-scoped commands grew into sidecar files, template logic crept into pages, and the corpus spread across five formats. Maintenance now means opening several files in three languages to reason about one workflow.

Three engine gaps compound this: a single step cannot be looked up or run outside its workflow, the engine cannot see the params the corpus declares in prose, and no tool can preview what a template renders without executing it.

This report prices the system through the prompt-engineering and token-economics lens, then reconstructs the authoring format around what the pricing reveals. The flying prompt's shape — markdown plus XML — is treated as fixed: the LLM reads it natively, and the cockpit (`inline.md`) teaches it on every flight.

## First Principles

### The flying prompt is already a parsed structure

The LLM does not receive a string; it receives a structure it parses natively — markdown headings, XML delimiters, fenced blocks. Every artifact the engine serves today is in that class: the cockpit, the charter, the step pages. The constraint "the output must itself be a prompt" is not a limitation on the design. It is the observation that the target format already exists and is stable.

The design question is therefore only the source format: what the workflow writer edits, what the engine can read structurally, and what compiles into the flying form.

### The context window is an economy

Tokens are rented, not bought. A token resident at turn one taxes attention at every later turn — recency bias, lost-in-middle degradation, and per-flight cost. The unit of cost is the token-turn, not the token.

Three currencies flow through a flight:

| Currency        | What it buys                             | Where it is wasted                                                 |
| --------------- | ---------------------------------------- | ------------------------------------------------------------------ |
| Resident tokens | Window space for the current step's work | Teaching repeated per charter; structure re-explained in prose     |
| Round-trips     | Tool calls for just-in-time material     | Retries after `not_found`; lazy surfaces fetched too early         |
| Failure paths   | Recovery from drift and hallucination    | Mid-flight discovery of defects that were checkable before takeoff |

Payload and teaching split the resident budget. Payload is the prose a step needs to do its work — irreducible. Teaching is how to fly, what params exist, what the grammar means — compressible. The strongest compression is a compiler check: a rule the engine enforces needs no prompt tokens at all.

### What just-in-time delivery actually buys

JIT converts fixed cost into marginal cost paid only on paths actually flown. In this engine the JIT boundary is the step body, not the skeleton. The charter carries the full `<workflow>` block — names, orders, guards, inline bodies — and is read in full before any step. Dynamic step bodies are loaded one at a time, on demand.

This split is load-bearing. The flyer needs the skeleton: the agent, not the engine, evaluates guards and sequences steps. The control grammar spec is explicit — there is no evaluator; conditions are checkable statements in charter language. The engine feeds; the agent flies.

Boundary for any redesign: the skeleton stays fixed and visible at charter time, bodies stay marginal, and nothing moves flow-driving into the engine.

### One artifact, three readers, a fourth on the roadmap

The flyer reads rendered pages. The writer edits source. The engine indexes entries, resolves commands, and renders. Today the flyer and writer share markdown plus XML, but the engine reads a different artifact entirely: filenames as a schema (`steps/<name>.njk`), flat frontmatter as a metadata record, TOML and YAML sidecars for `cmds` and `probes`.

The scatter is the cost of maintaining three parallel encodings of one workflow. The LSP roadmap adds a fourth reader — tooling that must hover a step and show the rendered prompt — and tooling cannot read any of the three encodings without executing templates.

## The Current System, Priced

### The delivery pipeline as built

Read from `apps/loop/src/tools/loop/` and `apps/loop/src/core/`:

- Entry discovery walks the installed roots (project `.agents/quantm`, global `~/.agents/quantm`, bundled prompts) with first-root-wins precedence, skipping `_`-prefixed files. Extension precedence is `.qtm`, then `.md`, then `.njk` — one entry per base name.
- Filesystem paths are the address space. `name()` inverts them into leap calls: `workflows/<wf>/charter` becomes `{name}`, `workflows/<wf>/<routine>/charter` becomes `{name, routine}`, and `steps/<step>` segments complete the step address. The live corpus is family-shaped — `okf/compiler` is routine `compiler` of workflow `okf`.
- `leap` maps a call to candidate paths, renders the hit through Nunjucks with engine facts plus caller params, strips frontmatter, and returns the body. A miss returns `not_found` with a Levenshtein-nearest hint.
- `cmds` resolves from `cmds.toml` then `cmds.yaml`, first root wins, keyed by step; values are a string command or a table of `{command, filename, args}` with `{okf}` and `{adrs}` interpolation and `filename` resolved under `_cmds/`.
- `probes` resolves from the same data-file reader as a workflow- or routine-level map of probe name to request.
- `loops` ranks pages through BM25 — but only pages carrying frontmatter. Step files are bare, so steps are never indexed and never searchable.
- The renderer runs Nunjucks with `noCache: true`: every leap re-renders from source. There is no compiled artifact to cache, diff, or preview.

### A token ledger for okf/compiler

Method: estimates at roughly 0.75 tokens per word of English plus markup, ±25%. Counts taken from the corpus files.

| Artifact                                            | When paid                      | Est. tokens                            |
| --------------------------------------------------- | ------------------------------ | -------------------------------------- |
| Cockpit (`inline.md`)                               | Every flight, fixed            | ~650                                   |
| Charter, rendered (`charter.njk` minus frontmatter) | Once per mission               | ~520 (workflow block ~380, prose ~140) |
| `compile` page                                      | Per step flown                 | ~260                                   |
| `reroute` page                                      | Per step flown                 | ~200                                   |
| `index` page                                        | Per step flown                 | ~390                                   |
| `curator` page                                      | Per step flown                 | ~145                                   |
| `log` page                                          | Per step flown                 | ~120                                   |
| `report` page                                       | Per step flown                 | ~125                                   |
| `cmds` / `probes`                                   | Lazy, when a step invokes them | 0 (this workflow declares none)        |

A full mission costs roughly 2,400 engine-served tokens; the marginal step costs about 200. The charter's 380-token skeleton is the price of the map, and it is the right price — the flyer sequences and branches from it.

### Where the leaks are

- Silent-empty substitution. Nunjucks renders a missing variable as the empty string. `lean/handoff/_loader.njk` renders `the `lens` param as "{{ lens }}"` — when `lens` is absent the flyer reads an instruction that names `""`. The prose degenerates silently; nothing flags it.
- Prose param contracts. `okf/compiler` teaches its one param in prose — "The work item is the record folder path." The engine accepts a free-form `params` record on every leap and validates nothing. The contract is unadvertised to `loops`, unchecked at `leap`, and re-taught in prose per charter.
- Failure discovery at flight time. A dynamic step whose `steps/<name>` file is missing fails at `leap`, after the mission is airborne. A `cmds` entry pointing at a missing `_cmds/` file warns on stderr at resolution time. Both were checkable before takeoff.
- No step index. Steps carry no frontmatter, so `loops` never returns them. Finding the step that does X means reading the charter; running one step means leaping the charter first. The discipline exists only as `step.md`, written for the agent, not enforced or served by the engine.
- Uncacheable renders. `noCache` plus arbitrary template logic means no artifact exists between edit and flight. Hover-preview requires executing a template with unknown inputs.

## Why Maintenance Hurts

### The scatter, itemized

| Concern              | Format                                 | Corpus evidence                                                             |
| -------------------- | -------------------------------------- | --------------------------------------------------------------------------- |
| Charter              | `.njk` or `.md`                        | `okf/compiler/charter.njk`; `lean/code/charter.md`                          |
| Step body            | `.njk` or `.md`, mixed within families | `okf/compiler/steps/*.njk`; `lean/code/steps/*.md`                          |
| Step-scoped commands | `.toml` (`.yaml` accepted)             | `lean/code/cmds.toml` `[one-test]`; `okf/lint/cmds.toml` `[net-state.lint]` |
| Probes               | `.yaml`                                | `lean/code/probes.yaml`                                                     |
| Command scripts      | `.py`                                  | `okf/lint/_cmds/mechanical.py`                                              |
| Presets              | `.njk` fragments                       | `lean/handoff/presets/*.njk`                                                |
| Loader glue          | `.njk`                                 | `lean/handoff/_loader.njk`                                                  |

Five formats encode one product. Two extension conventions cover the same concern. Commands for a step live in a sidecar keyed by the step's name — the binding is a stringly-typed join across files.

### Logic creep

`lean/handoff/steps/presets.njk` dispatches on a param:

```text
{% if lens %}
{% set x = 'workflows/lean/handoff/presets/' + lens + '.njk' %}
{% include x %}
{% else %}
Release again with a named lens to load the artifact expectations:
{% endif %}
```

This is the load-bearing example. Dynamic dispatch implemented as template code: the include path is computed, so the render cannot be predicted statically, hover must execute the template, and a bad `lens` surfaces as a template-not-found at flight time. Nunjucks' inheritance was the right requirement; its language is the wrong vehicle. A general template language between the writer and the flyer has no positions, no closed inputs, and no checkable contract.

### Rejected alternatives

| Candidate                      | Why rejected                                                                                                                             |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| CUE                            | Validation-first language aimed at programmers; fails the plumber test — the workflow writer automates a trade, not a schema             |
| YAML / TOML alone              | No inheritance or composition; step bodies become quoted strings inside a data file; multi-line prompt prose is hostile to edit and diff |
| Nunjucks plus discipline       | The status quo; lint cannot check what has no structure, and discipline is what drifted                                                  |
| A general programming language | The corpus is prompts; embedding them in code reverses the product's premise and moves authoring to engineers                            |

## Design Forces

Each proposal below is tested against four constraints and two standing rules.

- The flying form stays markdown plus XML. The compiled output is the prompt; the LLM reads it directly.
- Just-in-time delivery is preserved: skeleton fixed at charter time, bodies marginal per step, lazy `cmds` and `probes` resolution.
- The grammar must enable an LSP — hover shows the rendered prompt — and later a visual designer, without changing what the flyer reads.
- XML markers inside prose stay free: `mission`, `forbidden`, `frame`, `expectations` are markers the LLM understands, not structure the engine owns.
- Standing rule: no evaluator. Guards stay checkable statements in charter language; the engine never evaluates flow.
- Standing rule: the plumber writes workflows. The syntax must be readable by someone automating a trade, and the artifact served to agents stays plain text.

## The Proposal: the .qtm Format

Proposed format: one file per routine, extension `.qtm` — the extension the entry walker already ranks first. A markdown carrier with typed XML blocks and closed slots, compiling to the pages the engine serves today.

### Shape of a file

A `.qtm` file lives at `workflows/<family>/<routine>.qtm` and replaces the routine's `charter` plus `steps/` plus sidecars:

```text
---
description: Compiles one record folder into the wiki.
---

Free charter prose. Any markers the writer wants: <mission>, <forbidden>, <frame>.

<params>
  <param name="folder" need="required">the record folder path — the work item this run compiles</param>
</params>

<workflow>
  <step name="classify" order="1" inline="true" about="commission the classifier">
    Short bodies may stay in-flow; the body is sealed into the charter page.
  </step>
  <step name="compile" order="2" about="project the classification, spawn the specialists"/>
  <cycle name="settle" order="4" until="…" carry="…" limit="3" overflow="…">
    <condition order="1">
      <when guard="first round"><step name="check" order="1" inline="true">…</step></when>
      <default><step name="recheck" order="1" inline="true">…</step></default>
    </condition>
  </cycle>
</workflow>

<page name="compile">
  Free prose, free markers, {{folder}} slots, <use preset="…"/> includes.
</page>
```

The typed element set is closed: `workflow`, `step`, `cycle`, `condition`, `when`, `default`, `page`, `params`, `param`, `probes`, `probe`, `cmd`, `use`. Every other element is opaque prose, rendered verbatim. The control grammar inside `<workflow>` is the existing grammar — names, orders, guards, `inline`, `halt`, cycle levers — carried over without semantic change.

Attributes are validated, not ignored: an unknown attribute on a typed element is a diagnostic, because silent ignorance is how the scatter grew.

### The one-body rule

A step's instruction lives in exactly one place: the element content in the flow (short, sealed), or a `<page>` section (any length). Both sites for one step is a compile error; neither, for a dynamic step, is a compile error. Today a missing `steps/<name>` file fails at flight time; under the proposal the declaration is a promise the compiler checks before takeoff.

`inline` remains what it always was — a delivery lever, not an authoring location. The compiler seals the body into the charter page for inline steps and slices it into a standalone page for dynamic ones, whichever site it was authored in.

### The delivery contract

Compilation is validate, then slice, seal, and strip:

- Charter page: frontmatter stripped, prose verbatim, `<params>` rendered as authored, the `<workflow>` block with inline bodies sealed and dynamic bodies omitted, `about` attributes stripped — they are search metadata, not instruction.
- Step page: the `<page>` body verbatim, slots substituted, includes expanded.
- `cmds` and `probes`: resolved from declarations through the same lazy leap surfaces. The step says when it needs them; that economics is unchanged.
- Entry projection: the compiler emits the charter and step entries at the addresses the walker already produces (`workflows/<family>/<routine>/charter`, `…/steps/<name>`), so `leap`, `loops`, and the `cmds`/`probes` resolvers keep their shapes. The `.qtm` source itself is a compile input and is never served raw.

Boundary: this document fixes the format. The parser, the projection, and the new surfaces are engine work, separable, and ride the existing MCP shapes.

### Slots are closed

`{{name}}` substitutes only declared inputs: engine facts (`okf`, `adrs`) and declared params. No filters, no expressions, no computed includes. A missing param renders as its own bracketed name — `[folder]` — a visible placeholder the flyer can recognize and ask for, never a silent empty string.

Session state stays prose. The `carry`, the current `each` item, `page path` placeholders — these are agent-held state; the engine does not track them, and substituting them would require the evaluator the grammar forbids. Rule: slots carry engine-known values; angle-bracket placeholders carry agent-held state.

### Params become structure

`<params>` declares the contract once. Three readers consume it: `leap` validates supplied params against it, `loops` advertises it, and the charter page renders it as a short block the flyer reads once. The render pipe already carries params — `{...facts, ...params}` — so the pipe existed; only the catalog was missing.

Consumers are not re-declared. The compiler computes which steps reference which params from their slot usage, so the standalone frame and per-step validation read from one source of truth.

### Steps become addressable

The `about` attribute declares a one-line description per step. With structure, steps become first-class entries: `loops` indexes them (they were invisible — bare files with no frontmatter), and a standalone render mode serves one step outside its workflow:

```text
<step-frame workflow="okf" routine="compiler" step="compile">
  Compiles one record folder into the wiki.
  <params>
    <param name="folder" need="required">the record folder path — the work item this run compiles</param>
  </params>
</step-frame>

…the compile page body, slots substituted…
```

The frame costs roughly 40 tokens: the mission line and the params the page actually references. `leap {name, routine, step}` already carries the address; what was missing is discovery (`loops` over steps) and charter-independence (the frame replaces the 520-token charter for a single-step flight). The `step.md` discipline — leap the charter, leap the step, run one step, stop — becomes a render mode the engine serves, not a document the agent must happen to have loaded.

### Composition without a language

Presets stay fragment files, referenced by path from the workflows root:

```text
<use preset="lean/handoff/presets/changelog"/>
```

Parametric includes admit slot substitution in the reference — `preset="lean/handoff/presets/{{lens}}"` — and the compiler validates them against the preset corpus: it enumerates the files the pattern can match, and a pattern matching nothing is a compile error. The dispatch from `presets.njk` translates to flow:

```text
<condition order="3">
  <when guard="the lens parameter names a preset">
    <step name="presets" order="1"><use preset="lean/handoff/presets/{{lens}}"/></step>
  </when>
  <default>
    <step name="presets" order="1" inline="true">Release again with a named lens — changelog, diagnosis — or continue with your own lens.</step>
  </default>
</condition>
```

All branching is flow branching. Template logic has no home: the `{% if %}`/`{% set %}`/computed-include pattern dies, and the branch becomes visible in the flow where every other branch lives. Includes render in the includer's slot context — the same semantics Nunjucks gave, minus the language.

### Round-trips stay lazy

`cmds` moves from sidecar to declaration, colocated with its step:

```text
<step name="lint" order="2">
  <cmd name="command" file="mechanical.py" args="--wiki {okf} --changed">python3</cmd>
</step>
```

Resolution stays a separate `leap` call the step's prose triggers when needed — the lazy fetch the cockpit already teaches. `probes` declares the same way at workflow level. Moving the declaration into the file changes where the author reads it; it changes nothing about when the flyer pays for it.

### What the compiler checks

Each diagnostic moves a failure from the flight path to the edit path:

| Diagnostic           | Trigger                                                           | Flight-time cost it removes                  |
| -------------------- | ----------------------------------------------------------------- | -------------------------------------------- |
| Missing page         | Dynamic step with no `<page>` and no in-flow body                 | `leap` returns `not_found` mid-mission       |
| Orphan page          | `<page>` naming no step in the flow                               | Dead instruction, silently unreachable       |
| Double body          | In-flow content and a `<page>` for one step                       | Sealed-body ambiguity                        |
| Unknown slot         | `{{x}}` not in facts or params                                    | Silent-empty render; drifted prose           |
| Param drift          | Param declared but never referenced, or referenced but undeclared | Contract and corpus diverge                  |
| Cycle in cycle       | Nested directly or through a condition                            | Spec violation; currently unchecked anywhere |
| Mixed condition form | `guard` attribute alongside `when`/`default` children             | Form confusion; the spec forbids the mix     |
| Order collision      | Sibling steps sharing an `order`                                  | Ordering drift                               |
| Name shape           | Non-slug step or workflow names                                   | `leap` `not_found` from the slug schema      |
| Missing script       | `cmd file=` target absent                                         | stderr warning at resolution time            |
| Dead include         | Parametric preset matching no corpus file                         | Template-not-found at flight time            |

### Extension room

Hooks and remote agents arrive as new typed children, not grammar changes. `cmds` already is a hook: an engine-resolved declaration whose prose stays instruction. Widening `<cmd>` toward `<hook name="…" args="…"/>` follows the same shape — declared, resolved by the engine, taught to the flyer by the page that needs it. Remote agents consume the same delivery: a step is an address (`workflow`/`routine`/`step`), and the standalone frame render is agent-agnostic plain text.

## Token Economics of the Proposal

### The ledger, before and after

| Line                 | Today               | With .qtm          | Delta                              |
| -------------------- | ------------------- | ------------------ | ---------------------------------- |
| Cockpit              | ~650, every flight  | ~650, every flight | 0 — untouched by design            |
| Charter page         | ~520                | ~555               | +35: the `<params>` block          |
| Dynamic step pages   | ~1,235              | ~1,235             | 0 — bodies carried verbatim        |
| Lazy `cmds`/`probes` | 0 for this workflow | 0                  | 0 — resolution economics unchanged |
| Full mission         | ~2,400              | ~2,435             | ~+1.5%                             |

Honest finding: the proposal is not a payload reduction. Prose is the payload, and prose is irreducible. The format's job is to stop paying prose prices for structure.

### Where the savings actually are

- Failure paths. Missing pages, dead includes, unknown slots, and missing scripts stop costing round-trips and repair tokens; they cost a diagnostic at edit time. The cheapest token is the one the flyer never receives.
- Drift traps. Silent-empty substitution becomes a visible `[name]` placeholder; the param contract becomes checkable at `leap` instead of hallucinable at flight.
- Discovery. Finding a step costs one `loops` call instead of reading a charter. Flying one step costs the frame plus the page — roughly 300 tokens — instead of cockpit plus charter plus page.
- Authoring. `okf/compiler` collapses from seven `.njk` files to one file. Corpus-wide, one format covers five concerns and the two charter extension conventions fold into one.
- Preview. The render is a pure function of (source, facts, params): deterministic, precompilable, cacheable. Hover is the flight artifact. The `noCache` re-render per leap becomes a cacheable compiled page.

### The invariants

The cockpit is unchanged — it teaches the grammar, and the grammar is unchanged. Step bodies are unchanged — carried verbatim, slots included. The skeleton is unchanged — charter-language attributes pass through untouched. The flying LLM sees exactly one new construct: the `<params>` block.

## The LSP and the Visual Designer

The closed render is what makes hover cheap and honest: hover renders the exact flight artifact for given facts and params, because nothing else can vary. Under Nunjucks with computed includes, preview requires executing a template whose inputs are unknown.

Positions come from the single file: every declaration, page, and slot is line-addressable. Go-to-definition follows the reference graph — `<page>` to its `<step>`, `{{slot}}` to its `<param>` or fact, `<use>` to the preset fragment. The diagnostics table above is the error catalog, each with a range.

The visual designer reads the same structure. The `<workflow>` block is an ordered tree: steps are nodes, conditions are labeled branches, cycles are bounded loops, guards and `halt`/`overflow` reasons are annotations. A designer that edits the tree edits the file the flyer reads — no intermediate representation, no drift between the picture and the prompt.

## The Worked Example

`examples/03-prompt-engineering-token-economics/` holds `okf/compiler` translated:

- `compiler.qtm` — the source: frontmatter, prose, `<params>`, the `<workflow>` block, six `<page>` sections. Placed at `.agents/quantm/workflows/okf/compiler.qtm`, it replaces `charter.njk` and `steps/*.njk`.
- `rendered/charter.md` — what `leap {name: "okf", routine: "compiler"}` returns.
- `rendered/steps/compile.md` — what `leap` with the step address returns.
- `rendered/standalone-compile.md` — the single-step flight: frame plus page, no charter.
- `README.md` — the file map, the render inputs, and the deliberate edits.

Two edits were made in translation, both documented in the README: the prose line "The work item is the record folder path" became the `<params>` declaration, and `<folder>` placeholders became `{{folder}}` slots. Everything else is carried verbatim — the bodies were already valid slot syntax, and the charter renders near-identically to today's.

## Risks and Costs

- Migration. The live corpus is fifteen charters across four families. Each routine is a mechanical translation of the kind shown in the example; families are independent, so migration proceeds per routine with the old files removed per routine.
- The compiler becomes load-bearing. Today a broken template fails one page at flight; under the proposal a file failing validation does not serve. Mitigation: the failure scope is one routine, diagnostics arrive at edit time through the LSP, and the bundled and global roots still serve their own copies.
- No-logic duplication. Where a filter or a loop would deduplicate prose, the format pays the included tokens per site. Accepted: include-time composition is authoring economics; the flight pays for exactly the prose it needs.
- Body distance. Pages sit below the flow; a short body reads far from its declaration. Mitigation: in-flow content for short bodies, and LSP peek for the rest.
- Engine work. The parser, entry projection, `loops` step kind, and `leap` param validation are implementation, out of scope here and separable from the format decision.

## Verdict

The middle ground between Nunjucks and YAML exists, and it is not a new language so much as a closed subset of what the corpus already is. The flying prompt is markdown plus typed XML; the proposal makes the authored file the same artifact with a closed element set, one body rule, and slots that substitute declared inputs only.

Inheritance survives as named includes with parametric references, statically validated. Just-in-time delivery survives because authoring topology and delivery topology decouple — one file for the writer, sliced pages for the flyer, the compiler owning the mapping. The LSP becomes possible because the render closes: hover is the flight artifact. The plumber keeps markdown and XML, and gains a compiler that catches what discipline was supposed to catch.

The token ledger barely moves on the happy path, and that is the point. The savings are structural: failures move from flight to edit, contracts move from prose to structure, and discovery moves from charter reads to indexed lookups. Payload stays prose. Structure stops pretending to be prose.

References: `docs/261210-01-control-grammer/01-spec.md`; `.agents/quantm/workflows/` (charter, step, sidecar, preset, and loader files cited above); `apps/loop/src/tools/loop/` (`entries.ts`, `leap.ts`, `schemas.ts`, `loops.ts`, `kind.ts`); `apps/loop/src/core/` (`renderer.ts`, `prompts.ts`, `datafile.ts`, `markdown.ts`, `ranker.ts`); `.agents/skills/qtm/references/step.md`; `.agents/skills/qtm/references/inline.md`.
