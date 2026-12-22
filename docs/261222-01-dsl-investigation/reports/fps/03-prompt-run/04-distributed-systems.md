---
title: The .qtm Source Language — a distributed-systems reconstruction of the workflow layer
description: First-principles decomposition of the scattered template layer, and a reconstruction as one source document per routine that compiles to today's flight form.
---

# The .qtm Source Language

Lens: distributed systems. Scope: the control grammar spec, the live workflows, the engine's MCP surface (`apps/loop/src/tools/loop/`), the compilation core (`apps/loop/src/core/`), the run-one-step reference, and the cockpit. No other sources were read.

## The System as It Stands

Before proposing a language, name the system's parts precisely. Quantm is a two-node distributed system with a storage tier, indexed by one node, interpreted by the other.

| Role                               | Component                                   | Ground                          |
| ---------------------------------- | ------------------------------------------- | ------------------------------- |
| Control plane (stateless per call) | MCP server: `loops`, `leap`                 | `apps/loop/src/tools/loop/`     |
| Worker (stateful per session)      | the flying LLM                              | cockpit contract in `inline.md` |
| Program storage                    | workflow files under template roots         | `entries.ts` roots, `scan()`    |
| Index                              | BM25 over frontmatter-bearing pages         | `loops.ts`, `ranker.ts`         |
| Protocol                           | two verbs: search (`loops`), fetch (`leap`) | `schemas.ts`                    |
| Volatile state                     | the worker's context window                 | product premise; `inline.md`    |

Three architectural facts govern everything that follows.

First, the engine never executes a workflow. `leap` resolves a path, renders one template through Nunjucks, strips frontmatter (`meta(text).body`), and returns text. Control flow — `step`, `cycle`, `condition` — is interpreted by the worker reading the `<workflow>` block. The control plane is storage, an index, and a renderer. The LLM is the interpreter. Any redesign that moves interpretation into the server changes the product's nature; this design does not.

Second, `leap` is stateless per call. The render space is rebuilt per connection (`space(ctx)`), every call re-reads files (`noCache: true` in `renderer.ts`), and there is no run-state store anywhere in `src/tools/loop/`. The workflow's execution state lives in exactly one place: the worker's context window, which is lossy (compaction) and self-adversarial (recency bias). Just-in-time delivery is the control mechanism built on that fact — the charter is the resident set, each step is paged in on demand, and the cockpit is the microcode loaded on every flight. Boundary: JIT paging is not negotiable in any redesign.

Third, correctness today rests on two props: loud failure and written discipline. `not_found` returns `isError: true` with a Levenshtein `did you mean` hint (`nearest()` in `leap.ts`), and missing step instructions fail loudly rather than falling back to the discarded body (control grammar spec). The discipline side is prose the agent must follow: `step.md` teaches "leap the charter first, leap the step page next, run one step, stop," and `inline.md` teaches "pass params under the names the charter asks for." Where the protocol is blind, discipline compensates. The four reported problems are all cases of discipline doing protocol work.

## Failure Analysis

Each reported problem, restated in systems terms, with the evidence that grounds it.

### Problem 1: denormalized program storage

One routine is one program, but it is stored as a scattered set of representations in up to four languages, with per-family conventions that have already drifted.

| Routine         | Files                                                       | Formats                    | Charter prose convention                                      |
| --------------- | ----------------------------------------------------------- | -------------------------- | ------------------------------------------------------------- |
| `lean/code`     | 13: `charter.md`, `cmds.toml`, `probes.yaml`, 10 step pages | md, njk, toml, yaml        | `## identity`, `## forbidden`, `## mission` markdown headings |
| `okf/compiler`  | 7: `charter.njk`, 6 step pages                              | njk with embedded markdown | `<forbidden>`, `<mission>` XML markers                        |
| `core/workflow` | charter + step pages                                        | njk                        | `<forbidden>`, `<tone>`, `<engine>`, `<pages>` markers        |
| `lab`           | charter + 3 step pages                                      | njk                        | plain prose, no markers                                       |

There is no single source of truth for "what is this workflow." Answering it means opening up to thirteen files across four parsers. The same drift shows inside single workflows: `lean/code/charter.md` wraps its `<workflow>` XML inside a `## workflow` heading; `okf/compiler/charter.njk` places the same XML island bare in the body. Commands live in TOML, probes in YAML (`datafile.ts` reads TOML first, YAML second, first hit wins, no merge), control flow in XML, and template logic in Nunjucks — four languages to hold one program. In distributed-systems terms: the program is denormalized across representations with no authoritative form, and every consumer (the renderer, the search index, a future LSP, a human maintainer) re-derives its own view by ad hoc parsing.

### Problem 2: undeclared contracts

Params are the workflow's input contract, and the engine transports them blind. `WORKFLOW_SCHEMA` types `params` as `z.record(z.string(), z.unknown())`; `leap` spreads whatever arrives into the render context (`njk.render(hit.file, { ...facts, ...params })`). No workflow declares what it accepts. The corpus hand-rolls validation in payload prose:

| Param    | Consumers                                                                                 | Declaration | Validation today                                                                                                |
| -------- | ----------------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------- |
| `lens`   | `okf/distill` charter + `draft`, `filter`, `write`, `audit` steps; `lean/handoff` presets | none        | `{% if lens != 'domain' and lens != 'concept' %}` guard that renders a "reload with the lens param" instruction |
| `kind`   | `core/workflow` charter + `charter`, `step`, `lint` steps; `lean/code` `one-test` step    | none        | `{% if %}` / `{% elif %}` / `{% else %}` with a silent default branch                                           |
| `mode`   | `okf/distill` charter + `output` step                                                     | none        | `{% if mode == 'fix' %}`                                                                                        |
| `folder` | commissioned into `okf/classify`, `okf/compiler`, `okf/specs`                             | none        | none — a prose register: "Commission `okf/classify on <folder>`"                                                |

Every row is the same failure: the contract exists, but it lives in template logic and prose that only the flying LLM can parse. The engine cannot validate a leap, cannot list accepted params in search results, and cannot tell the LSP what to hover. `inline.md`'s instruction — "pass them under the names the charter asks for" — pushes contract discovery onto the worker reading rendered text.

### Problem 3: unaddressable execution units

Steps are the system's executable units, and they are second-class in every plane:

- Fetch works only by exact address. `seek()` resolves `leap { name, routine, step }` to `workflows/<name>/<routine>/steps/<step>` — if the caller already knows the name.
- Search excludes them. `loops.ts` indexes only pages whose frontmatter is non-empty and comments: "bare files (steps, notes) are never indexed." No `loops` query can find a step.
- Standalone flight has no protocol support. A step page renders without any frame — no mission, no stop rule — so `step.md` exists as agent discipline to leap the charter first for grounding and stop after one step. The discipline is correct and is doing the work a delivery contract should do.

The `did you mean` machinery in `leap.ts` proves the discovery pattern is already solved for charters; steps simply have no entries in that plane.

### Problem 4: no static analyzability

The roadmap is an LSP with hover-rendered prompts, then a visual workflow designer. Neither can exist over the current format. A source language needs a grammar a parser can hold; today's source is Nunjucks logic scattered through markdown, TOML, and YAML sidecars. Template logic is arbitrary computation — `{% set x = 'presets/' + lens + '.njk' %}{% include x %}` in `lean/handoff/steps/presets.njk` builds an include path at render time — so no tool can resolve references without executing the template. Maintenance is the same problem pointed at humans: making sense of a workflow means opening another file, and the format guarantees it.

The empirical fact that unlocks a redesign: Nunjucks's celebrated inheritance is unused. A regex survey of the whole live corpus (`\{% (extends|include|import|macro|block|set|if)`) returns 18 matches — every one is `include`, `set`, or `if`/`elseif`. Zero `extends`, zero `block`, zero `macro`, zero `import`. What the corpus actually uses is three small patterns:

- parameterized fragment inclusion: `{% set lens = 'changelog' %}{% include 'workflows/lean/handoff/_loader.njk' %}` in `lean/code` and `lean/bugfix` handoff steps;
- param-driven variant selection: the `lens`, `kind`, `mode` branches above;
- dispatch tables: the dynamic include in `presets.njk`, selecting a fragment by param value.

Hypothesis: the language the corpus needs is not a template engine. It is a structured document with free prose bodies, parameterized fragments, and declared variants — all statically checkable. The inheritance argument for staying on Nunjucks dissolves against the evidence.

## Design Principles

Derived from the failure analysis, before any syntax:

- One authoritative source per routine. Storage normalizes; delivery units are views the compiler materializes per consumer.
- Contracts are declared, validated at the boundary. The engine rejects a leap with a structured error before rendering, the same fail-loud channel `not_found` already uses.
- Every executable unit is addressable. Steps get index entries, search coverage, and a self-describing delivery form.
- Source form for tools; flight form for LLMs; a compiler between. The source must be close enough to the flight form that a human eyeballs one and reads the other.
- The flight grammar is frozen. The cockpit (`inline.md`) and the control grammar spec stay exactly as they are; authoring constructs compile away.
- The server stays stateless per call. No run state is introduced; interpretation remains the worker's job.
- Prose stays opaque. The compiler never parses sentence semantics; marker names remain free author vocabulary.

## The Source Language

Proposed: `.qtm` — one document per routine, at the path the engine already resolves (`workflows/<name>/<routine>/charter.qtm`). The extension is not new: `entries.ts` ranks `EXT = ['.qtm', '.md', '.njk']` and keeps the highest-priority base name, so the format slot is already reserved and already outranks both incumbents. The design fills a slot the engine anticipates.

### Anatomy

A `.qtm` document is markdown prose with XML islands — deliberately the same materials as the flight form, so source and output stay mutually readable:

```text
document       := frontmatter? block*
frontmatter    := YAML map: description, kind, params
block          := prose | free-marker | <workflow> | step-def | <probes> | use | with | commission
free-marker    := any XML element whose name is not reserved — body passes through verbatim
step-def       := <step name> (prose | commands)*
use            := <use fragment="name" arg="value" .../>
with           := <with param="lens" value="domain"> block* </with>
commission     := <commission workflow="okf/distill" params="mode=fix"> prose </commission>
commands       := <commands> (name: command line)*
```

Reserved vocabulary, complete: `workflow`, `step`, `cycle`, `condition`, `when`, `default`, `commission`, `fragment`, `use`, `with`, `commands`, `probes`. Twelve words. The first six are the flight grammar, unchanged. The last six are authoring constructs that compile away. The plumber test: no indentation-sensitive nesting, no expressions, no close-tag mismatch survive the parser, and prose is legal almost everywhere.

### Params: the declared contract

Frontmatter declares the input contract. Four keys, no type algebra:

```yaml
---
description: Compiles one record folder into the wiki.
params:
  folder:
    doc: the record folder path — the work item of this compile
    need: true
  lens:
    doc: which distiller frame the commission flies
    values: [domain, concept]
---
```

References in prose use single braces: `{folder}`. This is the same register the engine already interpolates in command arguments (`{okf}`, `{adrs}` in the `cmds` resolver), which reveals the normalization: engine facts are just params whose provider is the engine. One reference syntax covers both, and the LSP resolves both statically.

What the declaration buys:

- The engine validates at leap time. A leap missing `folder` returns `isError: true` with a structured message naming the param, the accepted values, and the did-you-mean channel — never a rendered page that silently degraded.
- The compiled charter carries a `<needs>` block, so the worker no longer infers params from prose; `inline.md`'s "pass them under the names the charter asks for" gains an authoritative source.
- `loops` results can state accepted params per match; hover shows doc and values.

The `okf/distill` reload guard — "This charter requires a lens. Reload with `leap({ name: 'okf', routine: 'distill', params: { lens: 'domain' } })`" — becomes redundant machinery: the engine emits the structured equivalent before rendering. Hand-rolled validation in payload is deleted, not ported.

### Steps: addressable units, one document

Step definitions move into the document, after the `<workflow>` block. The `<workflow>` block keeps its exact flight grammar: `order`, `name`, `inline`, `halt`, `cycle` with `each`/`until`/`carry`/`resume`/`limit`/`overflow`, both `condition` forms. Inline step bodies stay in the block, verbatim. Dynamic steps stay self-closing in the block and their bodies live in the definitions:

```markdown
<workflow>
  <step name="compile" order="2"/>
  ...
</workflow>

<step name="compile">
Project the classification, then spawn the specialists. ...
</step>
```

Storage consolidates; delivery granularity is unchanged. The charter view elides definitions; the step view renders one definition. JIT is a property of the compiler's output, not of the file layout, and the compiler keeps them separate.

Each definition gains a delivery envelope the compiler derives from the document header:

```xml
<frame>
  One step of okf/compiler — compiles one record folder into the wiki.
  Mission: every changed page settled or halted with its findings verbatim.
  The charter governs what flies next.
</frame>
```

Three lines, no peeking (nothing about other steps), self-contained for standalone flight. `step.md`'s discipline — charter first for grounding, then the step — becomes optional rather than load-bearing: the step page now carries its own grounding. The envelope also serves the mid-flight case; re-feeding the mission at each step leap is the product's own reorientation mechanism, at roughly thirty tokens per leap.

Static reference checking moves the spec's loud failure earlier. "Missing instructions fail loudly rather than falling back to the body" is a runtime property today; in `.qtm` it is a compile-time diagnostic: a `<workflow>` step with no definition and no inline body is an authoring error, flagged before any flight.

### Fragments: parameterized composition

Fragments replace `{% set %}` + `{% include %}` with declared, statically resolvable calls. Fragment libraries live in `_`-prefixed files (the walker already skips those), project or bundled:

```markdown
<use fragment="handoff-preset" lens="changelog"/>
```

```markdown
<fragment name="handoff-preset" params="lens">
  <with param="lens" value="changelog">
  ...changelog artifact expectations...
  </with>
  <with param="lens" value="diagnosis">
  ...diagnosis artifact expectations...
  </with>
</fragment>
```

This is the `presets.njk` dynamic include (`{% set x = 'presets/' + lens + '.njk' %}{% include x %}`) rewritten as a declared dispatch table: same power, zero render-time computation, full static resolution. The LSP resolves `use` to its fragment and checks arity; the designer never sees string surgery. Composition is function calls, not inheritance — which the corpus never used anyway.

### Variants: one conditional, compile-time

`<with param="lens" value="domain">` is the language's only conditional, and it is not an evaluator. It selects content at render time from an exhaustive, declared value set; it never evaluates a charter-language guard. The two layers stay separate, exactly as the spec requires: `condition guard="..."` remains a checkable statement the flying LLM judges; `with` is compile-time content selection over declared params. No runtime logic enters the flight form.

`okf/distill`'s scattered branching — a three-way charter, per-`lens` forbidden bullets, lens-flavored step bodies — becomes shared skeleton plus `<with>` leaves:

```markdown
<forbidden>
  - Never re-classify — the classification is provided; never read unrouted record documents.
  ...
  <with param="lens" value="domain">
    - Never read outside the record handed to you, your root domain, and the knowledge graph index.
    - Never write outside `{okf}/domains/**`.
  </with>
  <with param="lens" value="concept">
    - Never read `{okf}/domains/**`.
    - Never write outside `{okf}/concepts/**`.
  </with>
</forbidden>
```

Compiler checks: every `with` names a declared param; branches are exhaustive against `values`; a param with no default and no exhaustive coverage is a diagnostic. The failure mode Nunjucks hides — the silent `{% else %}` in `one-test.md` that renders a third, un-vetted variant for any unexpected `kind` — becomes impossible to author by accident.

### Commands and probes: sidecars absorbed

`cmds.toml` and `probes.yaml` are data about steps and routines; they move into the document next to their owners. Commands into the step definition, probes at the document level:

```markdown
<step name="one-test">
  ...
  <commands>
    pass: pnpm exec nx test loop
    typecheck: pnpm exec nx run-many -t build
  </commands>
</step>
```

The `cmds` and `probes` leap forms keep their current contracts — first root wins, no merge, `{okf}`/`{adrs}` interpolation in args — but resolve from the document instead of the filesystem walk. One program, one file, one parser.

### Commissions: typed handoffs, optional

The corpus has a de-facto commissioning register: "Commission `okf/classify on <folder>`," "spawn the distill workflow ... `lens: domain`." A commission is an inter-workflow call — RPC in today's prose. The language makes the static part declarable:

```markdown
<commission workflow="okf/distill" params="lens=domain, folder={folder}">
the distill workflow once per leaf path, carrying that leaf's routed documents,
the target leaf path, and the projected classification
</commission>
```

Rule: static values are declared and checked; runtime values (the leaf path, the flags) stay in the body prose. The compiler validates that `okf/distill` declares `lens` and `folder`, and that every value here is legal there — cross-document type checking over the declared params. Rendering keeps the corpus register: body verbatim, then one machine-parseable signature line (`Commission: okf/distill { lens: domain, folder: ... }`). Declaration is optional; pure prose remains legal, preserving the freedom constraint. This is the seam remote agents plug into later.

## Compilation

The engine's render step becomes a small compiler with four views per document:

| View    | Served by                              | Contents                                                                                                        |
| ------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| charter | `leap { name, routine, params }`       | prose and markers with params substituted, `<needs>` block, `<workflow>` with inline bodies, definitions elided |
| step    | `leap { name, routine, step, params }` | envelope frame plus one resolved definition                                                                     |
| cmds    | `leap { cmds: ... }`                   | the step's `<commands>` lines, facts interpolated                                                               |
| probes  | `leap { probes: ... }`                 | the document's probe lines                                                                                      |

Every view resolves `{param}` references and `<with>` branches against the leap's params and the engine facts, expands `<use>` fragments, strips declarations, and validates the contract before rendering. The output of every view is exactly what flies today: markdown plus XML markers, readable by the cockpit unchanged.

Boundary: the charter view never contains step bodies, and the step view never contains the workflow block. JIT is preserved by construction, not by convention. The `seek()` candidate arrays, root precedence, `did you mean` recovery, and the MCP schemas are untouched; the only protocol-visible additions are the `<needs>` block and structured param errors on the existing `isError` channel.

## Constraint Compliance

| Constraint                                          | How the design meets it                                                                                                                                                                                                                                     |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Output is a prompt (markdown + XML, cockpit-served) | Every compiled view is markdown plus XML; the cockpit's three instruments are untouched; authoring constructs compile away before delivery                                                                                                                  |
| JIT delivery is the USP                             | Charter and step views are disjoint by construction; the step bodies physically cannot leak into the charter page; delivery stays per-leap and stateless                                                                                                    |
| LSP now, visual designer later                      | One document, twelve reserved words, all references static (step names, params, fragments, commissions) — a tree-sitter grammar over markdown with XML and YAML islands is sufficient; the `<workflow>` block is the designer's graph, stored declaratively |
| Markers stay free, prose stays free                 | Free markers pass through verbatim; prose bodies are opaque to the compiler; `with` is compile-time selection, never an evaluator of charter language                                                                                                       |
| Easy for the workflow writer                        | One file per routine; no inheritance hierarchy to hold; no template logic; twelve reserved words; the source reads nearly as the flight form                                                                                                                |
| Params visible to the engine                        | Declared in frontmatter, validated at leap, rendered in `<needs>`, searchable, hoverable                                                                                                                                                                    |

## Tooling: LSP and the Visual Designer

The static grammar is the entire LSP case. Diagnostics the parser can already emit:

| Diagnostic                                                              | Caught                                       |
| ----------------------------------------------------------------------- | -------------------------------------------- |
| undeclared param reference (`{lens}` with no declaration)               | authoring time, before any flight            |
| workflow step with no definition and no inline body                     | authoring time (today: runtime loud failure) |
| duplicate step name, `order` collision                                  | authoring time                               |
| `cycle` nested in `cycle` (spec's MUST NOT)                             | authoring time                               |
| selecting `condition` without `default`, guarding form carrying `when`  | authoring time                               |
| `<with>` non-exhaustive against `values`, or naming an undeclared value | authoring time                               |
| fragment arity mismatch, unknown fragment                               | authoring time                               |
| commission target unknown, or param not declared by the target          | authoring time, cross-document               |
| params rejected at leap                                                 | flight time, structured `isError`            |

Hover: over a step name, the compiled step page (the compiler already produces it); over a param, its doc and values; over a commission, the target's description and accepted params. Go-to-definition and rename work because every reference is static — renaming a step updates the `<workflow>` block, the definition, and cross-document commissions. The outline is the document; the file count collapse makes navigation nearly unnecessary.

The visual designer edits the `<workflow>` block, which is already a declarative graph in the document. Bidirectional sync is trivial because the graph is not distributed across prose; the LSP validates on every designer mutation. Refinement operations the corpus already performs by hand — `core/workflow`'s "renumber `order` around the gap" on a removed step — become mechanical.

## Forward: Hooks and Remote Agents

Hooks, when they arrive, are declared providers, not inline code: a step names a capability it needs, the engine resolves the provider at render time and injects the result as a param. The workflow stays data; the resolution is dependency injection at the control plane. Nothing in the grammar needs to change — `params` already models inputs whose provider is engine-side (`{okf}` is the existing precedent).

Remote agents extend commissions. A declared, param-checked commission is transport-agnostic: locally it renders as a signature line for the worker to leap; remotely the same declaration dispatches to another agent runtime. The corpus already passes structured messages between workflows (the Index Delta JSON contracts in `okf/distill/steps/output.njk`); formalizing those payloads is the same declare-validate-render move params made, and it is a later, independent step.

## Migration

The extension hook makes adoption per-routine, with no big-bang:

- Phase 1 — the engine learns `.qtm`: a parser/compiler module in `src/core/`, `leap` renders views when the resolved entry is a `.qtm`, `scan()` contributes step sub-entries (routine + one entry per step definition, each carrying a synthesized description line for `loops`), and the `cmds`/`probes` resolvers read from documents. Legacy `.md`/`.njk`/`.toml`/`.yaml` keep working; `EXT` precedence means a dropped-in `charter.qtm` simply shadows `charter.njk` in the same directory.
- Phase 2 — the LSP over the same parser.
- Phase 3 — designer, hooks, remote commissions.

One engine behavior must change rather than extend: `seek()` for a step currently requires a `steps/<name>` file to exist. With `.qtm`, the step resolves inside the document; the resolver gains a document-internal path. That is the only resolution-layer change in the whole design.

The dx surface simplifies with the file count: the loopback and the manifest hash one file per routine instead of up to thirteen, and the sync-status "files pending promotion" unit becomes the routine rather than the fragment. Proposed, not verified: this reduces the manifest to one entry per routine.

## What This Design Deliberately Does Not Do

- No template inheritance. The corpus uses none (`extends`, `block`, `macro`, `import`: zero occurrences). Composition via parameterized fragments and `with` variants covers the observed patterns; an inheritance hierarchy would reintroduce the making-sense-of-it problem in a new form.
- No expressions, filters, or loops in the source language. `{folder}` is a total reference; `<with>` is exhaustive selection; there is no string surgery, so every reference resolves statically.
- No runtime evaluator. Guards remain charter-language statements the worker judges; the spec's "There is no evaluator" holds at both compile time and flight time.
- No server-side run state. Execution remains the worker's reading of the flight form; the server stays a stateless-per-call compiler and pager.
- No prose parsing. The compiler never looks inside sentences; markers are labels, not semantics.

## Worked Example

`okf/compiler` is translated in full under `examples/04-distributed-systems/`:

- `charter.qtm` — the whole routine as one document: declared `folder` param, forbidden and mission markers, the nine-step `<workflow>` block (settle cycle, guarding and selecting conditions, halt-free), and the six step definitions, verbatim from today's pages.
- `rendered/charter.md` — what `leap { name: 'okf', routine: 'compiler', params: { folder: ... } }` returns: the charter view.
- `rendered/step-compile.md` — what the step leap returns: envelope frame plus the resolved compile definition.

Read the rendered files against the cockpit: they are indistinguishable in kind from today's delivery. Read `charter.qtm` against the seven original files it replaces: the whole workflow is one scroll, every reference checkable, every contract declared.

## Open Questions

- The step envelope is proposed as always-on. Alternative: render it only for standalone entry, at the cost of a leap flag and a second delivery form. The always-on cost is roughly thirty tokens per step leap; the reorientation value mid-flight is the product's own thesis, but the trade is unmeasured.
- Commission strictness: proposed optional (prose remains legal). A per-family strict mode — all commissions declared — would maximize cross-document checking at some cost in prose freedom; the okf family's register is regular enough to try.
- Fragment library placement and precedence: project `_fragments.qtm` versus a bundled library, following the existing root precedence (project, home, bundle). The bundled `_os` fragments suggest the pattern, but the resolution rules for fragment name collisions are unwritten.
- `markdown.ts` `meta()` parses flat string frontmatter; `.qtm` needs the nested `params` map. The parser owns this — legacy `.md` keeps `meta()` — but the two frontmatter semantics coexisting in one walker deserves a conscious decision.
- Naming: `.qtm` already carries engine priority. Confirm that priority was placed for this purpose, so the format does not collide with a different intended meaning.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar: step, cycle, condition; nesting rules; no evaluator.
- `.agents/quantm/workflows/` — the live corpus; `okf/compiler`, `okf/distill`, `lean/code`, `lean/handoff`, `core/workflow`, `lab` cited.
- `apps/loop/src/tools/loop/` — `leap.ts`, `entries.ts`, `schemas.ts`, `loops.ts`, `kind.ts`.
- `apps/loop/src/core/` — `renderer.ts`, `prompts.ts`, `datafile.ts`, `markdown.ts`, `ranker.ts`.
- `apps/loop/src/prompts/skills/qtm/references/step.md` — the run-one-step discipline.
- `.agents/skills/qtm/references/inline.md` — the cockpit.
