---
title: DSL Investigation — Prompt Engineering & Token Economics
description: First-principles breakdown of the workflow page format through the token lens, and a reconstruction proposal for the .qtm format.
---

## Scope

This report owns one lens: prompt engineering and token economics. It asks what a workflow page costs each consumer — the BM25 ranker, the flywheel agent, the writer, the control plane — and what format lets each consumer pay only for what serves it.

It assumes the architectural breakdown (parser placement, compiler ownership, migration operations) lands in sibling reports. Syntax sketches here are illustrations of semantics, not proposals of surface.

Sources read for this report: the control grammar spec, the live workflows under `.agents/quantm/workflows/`, the engine surface under `apps/loop/src/tools/loop/`, and the compilation core under `apps/loop/src/core/`.

## First Principles

### One file, three consumers

A workflow page is read by three machines with incompatible appetites:

| Consumer                  | Reads                                | Pays with             | Wants                                                  |
| ------------------------- | ------------------------------------ | --------------------- | ------------------------------------------------------ |
| The ranker (`loops`)      | raw file text, frontmatter plus body | index precision       | terse signal: title, description, discriminating terms |
| The agent (`leap` output) | rendered body, frontmatter stripped  | context window tokens | just-in-time instruction, semantic structure           |
| The writer                | everything, plus sidecars            | cognition per edit    | one parseable thing that says what it says             |

The current format serves all three from the same undifferentiated bytes. The ranker indexes Nunjucks syntax it cannot execute. The agent receives pages whose assembly logic was already erased. The writer holds the only copy of the whole truth, in a shape no single parser accepts.

### The token ledger

Corpus measured across `.agents/quantm/workflows/`:

| Measure                           | Value                                                                                                                             |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Files (excluding `__pycache__`)   | 83 — 54 `.njk`, 23 `.md`, 3 `.toml`, 2 `.py`, 1 `.yaml`                                                                           |
| Total text                        | 98,140 chars ≈ 24.5k tokens                                                                                                       |
| Nunjucks syntax across the corpus | 1,701 chars ≈ 425 tokens                                                                                                          |
| Nunjucks share of `.njk` bytes    | 2.4% (1,701 of 71,472)                                                                                                            |
| Control-grammar elements          | 117 `step`, 23 `workflow`, 20 `condition`, 10 `default`, 9 `when`, 4 `cycle`                                                      |
| Control-grammar attributes        | 147 `order`, 124 `name`, 51 `inline`, 21 `guard`, 14 `halt`, 7 each `overflow`/`limit`/`carry`, 4 each `until`/`each`, 1 `resume` |
| Prose attention tags              | 14 `forbidden`, 8 `objective`, 7 `frame`, 6 `mission`, 3 `identity`, 1 each `tone`/`pages`                                        |

Two facts dominate this ledger. The runtime language — the control grammar — is heavily used: roughly 350 elements and 380 attributes across 77 page files. The compile-time language is barely used at all: 16 `if`, 3 `elif`, 16 `else`, 4 `include`, 3 `set`, zero `extends`, zero `block`, zero `macro`, zero `for`, in a corpus the template engine was chosen to govern.

### Just-in-time is token economics

The engine's premise is a context-discipline mechanism: future steps are hidden, each step's instruction loads at the moment of use. Every lever in the control grammar spec is a token lever. `inline` seals a body as the whole instruction, preventing over-fetch. Dynamic steps discard their charter body and fail loudly on a missing page, preventing silent fallback. `halt` stops post-abort token spend. The grammar was designed from delivery economics.

The compile-time layer has no such discipline. It exists to spend writer cognition, index precision, and engine compute — and it has no budget of its own. The thesis of this report: the DSL is the instrument that gives the compile-time layer a declared budget.

### The two-language theorem

Every page in this system is two programs at once.

The first program is compile-time: Nunjucks conditionals, interpolations, includes, resolved by the server inside `leap` before delivery. The second program is runtime: the control grammar, carried verbatim into the agent's context, interpreted by the agent itself — the spec is explicit that conditions are checkable statements and there is no evaluator.

This split is not a defect. It is the architecture. The runtime language is deliberately non-executable, which is exactly what makes delivery portable: nothing at the agent's side needs an engine to run the page. A condition is a statement the agent verifies against the world, not a boolean the server computes.

The defect is that the split is accidental. The boundary between the two languages is nowhere declared — it is wherever `{%` happens to sit. No parser, no linter, no language server can see the whole file, because the file has no whole.

### The payer-declaration principle

Boundary: every byte in a workflow page has exactly one payer — the writer, the ranker, the agent, or the control plane — and the format must make that payer machine-checkable.

Metadata exists to feed the ranker and never reaches the agent (frontmatter is stripped by `meta()` before delivery). Assembly logic exists to transform delivery and must never reach the agent either — it is erased at render. Prose and grammar exist to reach the agent and must never be executed at the server. The current format honors these boundaries by convention, in a file layout where nothing marks which zone is which.

## The System As It Exists

### Five representation systems in one corpus

| System                 | Where                                                 | Payer          | Delivered to agent                 |
| ---------------------- | ----------------------------------------------------- | -------------- | ---------------------------------- |
| Control grammar XML    | `<workflow>` blocks in charters and steps             | agent          | yes, verbatim                      |
| Attention-tagged prose | `<forbidden>`, `<frame>`, `<mission>`, `<objectives>` | agent          | yes, verbatim                      |
| Nunjucks               | `{% if %}`, `{{ lens }}`, `{% include %}`             | writer, engine | no, erased at render               |
| Frontmatter            | `---` blocks, flat `key: value`                       | ranker         | no, stripped                       |
| Data sidecars          | `cmds.toml`, `probes.yaml`, `_cmds/*.py`              | engine, agent  | flattened on `cmds`/`probes` calls |

Six if the `.md`/`.njk` extension split counts as a sixth — a social convention that says "this file has logic" — and it is already broken in both directions, as the next section shows.

### What one flight delivers

Delivery math on `okf/distill/charter.njk` (3,800 chars, ≈950 tokens authored): frontmatter ≈87 chars, stripped before delivery; the `mode=fix` branch 869 chars (≈217 tokens); the missing-lens `elif` 236 chars (≈59 tokens); the distill branch 2,608 chars (≈652 tokens). The branches are mutually exclusive, so a flight delivers between 23% and 69% of the file and never the whole.

A full `lens=concept` distill flight — charter branch plus the six step pages delivered one at a time — totals roughly 17.3k chars ≈ 4.3k tokens, about 17% of the entire 24.5k-token corpus. That ratio is the just-in-time premise working: authored size and delivered size are already decoupled by branch selection and step paging.

`core/workflow/charter.njk` exposes the structural cost the format hides. It carries 3,164 chars of shared prose before its `{% if kind %}` — the `<engine>` teaching section, `<pages>`, `<forbidden>`, `<tone>` — delivered on every flight, plus the resolved `_os/interpreter.njk` fragment (unmeasured here; outside this report's read scope). The variants add 917 (`create`), 995 (`refine`), or 199 (missing kind) chars.

Consequence: when `kind` is missing, the corrective sentence rides in on roughly 800 tokens of shared preamble. Placing prose before the conditional means every branch pays for it; placing it inside means duplication is required to share it. The format offers no construct for "shared except on short-circuit" — the writer resolves a token-economics trade by file layout, and nothing records the decision.

### What the ranker sees

The `loops` index reads the raw file, not the render. Every branch is indexed whether or not any flight can deliver it: a query matching the fix-commission text finds the distill charter even while a `lens=concept` flight never sees those bytes. Nunjucks syntax joins the corpus at 1,701 chars. The index also inherits two format constraints: `meta()` parses flat `key: value` lines only — block scalars degrade to empty values (the `markdown.ts` contract), forcing one-line descriptions — and the `kind` field (`agent`/`inline`) that `loops` reports comes from frontmatter keys the delivery never sees.

None of this is broken. Discovery arguably wants the undelivered branches findable. The point is that index terms and delivered terms are the same bytes by accident of format, and the DSL is where the two become separately declarable.

### The interleave: one page, two interpreters, no reader

`okf/distill/charter.njk` is the canonical exhibit. Its outer skeleton is Nunjucks: `{% if mode == 'fix' %}` selects a repair commission; `{% elif lens != 'domain' and lens != 'concept' %}` emits a corrective re-leap instruction; the `{% else %}` branch holds the distiller prose. Inside the branches, `<forbidden>` lists are conditional per lens, interpolate engine facts (`{{ okf }}/domains/**`), and close over a `<workflow>` block of six dynamic steps.

To answer "what does the agent see when this flies with `lens=domain`" you must mentally execute Nunjucks with two unknown bindings, track which XML elements survived, and know that frontmatter disappears. To answer "what happens when `lens` is missing" you must notice the `elif` branch is a delivered instruction, not an error. Every maintenance edit on this file is a two-interpreter simulation.

The extension boundary does not hold the convention either: `lean/code/steps/one-test.md` is a markdown file whose entire body is one `{% if kind %} / {% elif %} / {% else %} / {% endif %}` conditional — three variant objectives selected by a `params` kind passed in from the charter's `classify` step. The renderer treats `.md` and `.njk` identically (`leap` renders every entry through the same Nunjucks environment), so the split is a label the filesystem applies and nothing enforces.

### Two spellings for the same semantics

The charter section vocabulary — identity, forbidden, mission, frame, objectives — is written as XML tags in some charters (`okf/lint/charter.njk`: `<frame>`, `<forbidden>`, `<objectives>`) and as markdown headings in others (`lean/code/charter.md`: `## identity`, `## forbidden`, `## mission`). Same semantics, two encodings, no rule says which or when.

The `cmds` sidecar has the same disease in worse form. The resolver looks up `map[step]` and then iterates entries of that table, accepting a string value (`cmd: "pnpm ..."`) or an object value (`{command, filename, args}`). Consequence: three spellings of one fact all decode correctly — `[one-test]` with `pass = "..."` (flat), `[net-state.lint]` with `command = "python3"` (dotted step+command, arriving as a nested table the resolver flattens by double interpretation), and `[net-state]` with `lint = {command, filename, args}` (table body). The live corpus uses two of the three. A reader cannot tell which level a TOML header addresses without mentally executing the resolver.

### The four-place agreement

A dynamic step's name must agree in four places: the charter's `<step name="...">` element, the `steps/<name>.njk` or `.md` page, the `cmds.toml` table key, and the leap schema's slug grammar. The first edge is checked — the engine fails loudly on a missing step page (`not_found`, `isError`, plus a Levenshtein did-you-mean over the entry scan). The other edges are checked by nothing. An orphaned `cmds` table and a renamed step drift silently; the resolver's warn path is a console error on the server, invisible to the writer.

### Sidecars: a second interpolation micro-language

Cmds args interpolate engine facts with `{okf}` / `{adrs}` string replacement (`value.replaceAll('{okf}', context.okf)` in `leap.ts`). Pages interpolate the same facts with Nunjucks `{{ okf }}`. Two syntaxes, same two identifiers, two code paths. The sidecar layer also carries its own precedence language — TOML shadows YAML at the same base name, the first root with a file wins, no merge — documented only in resolver comments.

### Patterns that must survive

The format's problems are representational; its prompt engineering is sound. These patterns are load-bearing and any successor must express them first-class:

| Pattern                                | Where                                                                                                                                                          | Why it matters                                                                                                                                               |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Conditional delivery                   | `core/workflow/charter.njk` `{% if kind == 'create' %}`                                                                                                        | unselected branches cost zero agent tokens — the strongest token lever in the system                                                                         |
| Parameter errors delivered, not raised | `okf/distill/charter.njk` missing-lens `elif`; `core/workflow/charter.njk` final `else`                                                                        | a compile-time miss becomes a corrective instruction that teaches the agent to re-leap with the right `params` — self-correction without a server round trip |
| Attention tags                         | 14 `<forbidden>`, 7 `<frame>`, 6 `<mission>`                                                                                                                   | semantic delimiters structure model attention better than prose paragraphs; the delivered form should keep them                                              |
| Fail-loud with did-you-mean            | `leap` `not_found` + Levenshtein `nearest`                                                                                                                     | a miss costs one round trip and names the nearest entry; errors are navigable, not dead ends                                                                 |
| Frontmatter is free                    | `meta()` strips it before delivery                                                                                                                             | metadata can grow for the ranker without taxing the agent's context                                                                                          |
| Fragment composition                   | `lean/handoff/steps/presets.njk` dispatches `{% set x %}{% include x %}` over `presets/<lens>.njk`; `_loader.njk` interpolates a param into two lines of prose | the actual inheritance mechanism in use — selection plus inclusion, not template inheritance                                                                 |

### Failure modes the format itself creates

| Failure mode                             | Root cause in the format                                                                                                     |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| edits require two-interpreter simulation | compile-time and runtime languages share the file with no boundary                                                           |
| no whole-file tooling                    | no single parser accepts prose, XML, Nunjucks, frontmatter, sidecar references at once                                       |
| silent step-name drift                   | the four-place agreement is uncheckable from any one file                                                                    |
| representational divergence              | same semantics spellable as XML tags, markdown headings, flat TOML, dotted TOML                                              |
| extension conflation                     | `.md`/`.njk` distinction is convention; renderer ignores it                                                                  |
| second interpolation language            | `{okf}` replacement in sidecars duplicates `{{ okf }}` in pages                                                              |
| index pollution                          | the ranker tokenizes Nunjucks syntax and branch bodies that never deliver                                                    |
| cache-hostile rendering                  | dynamic includes (`{% set x %}{% include x %}`) and `noCache: true` make render output a function of runtime string assembly |

## Requirements From First Principles

### Axioms

- Budget axiom: compile-time constructs are never delivered; runtime constructs are never evaluated. The boundary is declared, not inferred from `{%` placement.
- Determinism: same source, same facts, same params, byte-identical delivery. Determinism is what makes render caching, index freshness, and LSP diagnostics possible.
- Single parse: one grammar accepts the whole page and yields one tree. Every downstream tool — compiler, ranker feed, language server — consumes that tree.
- Addressability: the file tree remains the leap address space. The `name()` inversion (`workflows/<wf>/steps/<step>` ↔ `{name, step}`) is the engine's public contract and survives unchanged.

### Derived requirements

| #   | Requirement                                                                                                   | First principle it follows from                                            |
| --- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| R1  | Zones: metadata, assembly, flow, prose are syntactically distinct regions                                     | payer declaration                                                          |
| R2  | The expression surface is closed — comparison, conjunction, string concat, selection, inclusion; nothing else | determinism, single parse; the census shows this covers 100% of live usage |
| R3  | Params and facts are declared bindings, typed where cheap (enum of spellings)                                 | missing-param behavior becomes a compile-checkable contract                |
| R4  | A missing-param branch is a first-class construct — the corrective-instruction pattern, not an error path     | parameter errors delivered, not raised                                     |
| R5  | Cmds, probes, and hook scripts attach to the step that uses them                                              | single source of truth for the four-place agreement                        |
| R6  | One interpolation syntax for facts, everywhere                                                                | one language, one payer                                                    |
| R7  | The compiler emits a symbol manifest alongside delivery pages                                                 | makes step-page-cmds agreement a compile error instead of runtime drift    |
| R8  | Delivered output preserves attention tags and the control grammar verbatim                                    | the runtime language is the product; the DSL never rewrites it             |

| Failure mode               | Lever that prevents it                                      |
| -------------------------- | ----------------------------------------------------------- |
| two-interpreter simulation | R1 zones declare the interpreter boundary                   |
| uncheckable agreement      | R5 + R7 manifest makes the step graph a compile artifact    |
| divergence of spellings    | R2 closed surface has one spelling per fact                 |
| untyped params             | R3 declaration makes the else-branch exhaustive or rejected |
| cache-hostile rendering    | R2 closure plus determinism make output a pure function     |

### Non-requirements

- No evaluator for guards. The spec is explicit — conditions are checkable statements and there is no evaluator. The DSL adds no condition evaluation, no boolean coercion, no truthiness. A guard that names its authority stays a string with lint rules.
- No delivery-time logic. A compiled page carries zero assembly — no rendering at `leap` time beyond binding facts and params. Anything the agent receives was decided at compile.
- No new control-grammar semantics. `step`, `cycle`, `condition` and their levers are a settled product decision (ADR-261210-01). The DSL transports that grammar; it does not revise it.
- No prose-markup unification. Attention tags are delivered as written. The DSL does not parse `<forbidden>` into structure and re-serialize it — byte fidelity of prose is a requirement, not a nicety.

## Reconstruction

### Three units, not one

Proposed: the format separates the authoring unit, the delivery unit, and the indexing unit, and a compiler draws the boundaries.

- Authoring unit: the page file the writer edits. Carries zones; may reference fragments and declare step-scoped resources.
- Delivery unit: the compiled page the agent receives — assembly resolved, facts and params bound, attention tags and grammar intact.
- Indexing unit: the compiled metadata the ranker consumes — declared fields plus tokenized prose, free of syntax noise and undelivered branches.

Today the file is all three units at once, and only the runtime strip of frontmatter separates any of them.

The delivery unit inherits the engine's existing contract unchanged: `leap` renders the resolved entry, strips frontmatter, and returns the body — `not_found` plus a Levenshtein did-you-mean on a miss. The compiler replaces what happens before that contract, not the contract.

### Zones

Proposed zone layout for a `.qtm` page, illustrated against `okf/distill/charter.njk`:

```text
--- qtm
description: Distills one record into domain or concept pages, by lens.
---

@params mode: fix | distill
@params lens: domain | concept

@branch mode = fix
You are the okf distiller on a fix commission. ...
<forbidden> ... </forbidden>
<workflow> ... </workflow>

@branch mode = distill and lens unset
This charter requires a lens. Reload with the lens param:
`leap({ name: 'okf', routine: 'distill', params: { lens: 'domain' } })`.
Nothing else follows.

@branch otherwise
You are the okf {{ lens }} distiller. ...
<forbidden>
  ...
  @include fragment: write-bounds.{{ lens }}
</forbidden>
<workflow>
  <step name="draft" order="1"/> ... <step name="output" order="6"/>
</workflow>
```

Semantics, not surface, is the proposal. `@params` declares the call contract the way the charter's prose now implies it. `@branch` is the if/elif/else the corpus already writes, with the missing-binding case forced into the open — the corrective-instruction pattern becomes the only spelling of a param default. `@include` with a param-segmented path is the presets dispatcher, promoted from a string-concatenation trick to a declared, statically resolvable reference. The prose zones carry attention tags unchanged; the flow zone carries the control grammar unchanged.

### The closed expression surface

The census fixes the size of the compile-time language: equality and inequality between bindings and string literals, `and`, string concatenation, inline conditional (`'domain' if lens == 'domain' else 'pattern'`), branch selection, variable binding, inclusion of static and param-segmented fragments, interpolation of facts and params into prose. That is the entire surface — zero `for`, zero macros, zero filters, zero arithmetic in live use.

Choice: the DSL closes the surface there. A closed language is what a language server can fully resolve, what a compiler can evaluate to a deterministic tree, and what a validator can check exhaustively. Nunjucks' unused generality — full JS expressions — is precisely the property that makes it untoolable. The 2.4% of bytes that are syntax do not justify an open language.

### The compile pipeline

Proposed pipeline, replacing the render-at-leap-time path for `.qtm` pages:

```text
page.qtm + fragments + sidecar declarations
  → parse (one grammar, one tree)
  → resolve (branches selected, includes inlined, facts/params bound)
  → emit: delivery page · index fields · symbol manifest
```

The manifest is the new artifact. It records, per workflow: declared steps and their levers, resolved step-page references, cmds and probes tables per step, hook script paths, fragment provenance. `leap`'s missing-page check becomes a manifest lookup; the four-place agreement becomes a compile error with a file and line. The `loops` ranker consumes emitted index fields instead of raw file text — the BM25 field weights (title 4, desc 2.5, path 2, body 1, capped at 2/3/2/5) stay as they are; the corpus feeding them gets cleaner.

Facts (`{adrs, okf}`) stay per-connection bindings, resolved at compile time per render space, not baked at build time — they are paths that differ per client. Determinism holds per (source, facts, params); that is the cacheable unit.

### Step-scoped resources

Proposed: `cmds`, `probes`, and hook references move into the flow zone, attached to the step that consumes them — one spelling, one place.

Today a step's commands live in `cmds.toml` under a table key that must equal the step name, in one of three acceptable spellings, in a file the resolver discovers by walking roots. The DSL replaces the discovery walk with a declared reference and the three spellings with one. Hook scripts (`_cmds/mechanical.py`, a 520-line Python file referenced by filename in `okf/lint/cmds.toml`) become declared, named references validated at compile time — the engine already warns when a `filename` target does not exist; the promotion turns that console warning into a compile error.

One interpolation syntax covers facts everywhere: the `{okf}`/`{{ okf }}` pair collapses into the DSL's single binding syntax, resolved by the same compiler pass.

### Language server

The closed surface is what makes the language server cheap. Proposed stack: a tree-sitter grammar for zone and expression syntax (small — the census bounds it), the compiler's manifest as the symbol table, and LSP served over the same transport the MCP server already speaks.

Capabilities that follow directly: diagnostics for the four-place agreement (step declared, page present, cmds table present), go-to-definition from a `<step name>` to its page and back, rename that edits the charter element, the page filename, and the cmds key in one operation, semantic tokens that visually separate delivered prose from compile-time zones, and hover on `@params` showing the call contract. Fragments resolve statically because `@include` paths are declared references, not runtime string assembly — the presets pattern stops being invisible to tooling.

### Hooks and remote agents

The runtime grammar's non-executability is the portability argument: a delivered page needs no engine at the agent's side, because nothing in it evaluates. Remote agents receive the compiled delivery unit — self-contained, all includes resolved, facts bound — and fly it as-is. The control plane remains the callback channel: `leap` for the next step, `cmds` for hook execution, which stays engine-side because hooks execute on the machine that owns the files they reference (`mechanical.py` reads the OKF store by path). The DSL changes none of this; it removes the server-side logic that today makes delivery un-cacheable and un-shippable.

### Why not the structured-config families

| Family           | Verdict through this lens                                                                                                                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| YAML             | anchors give composition, block scalars hold prose, but conditionals do not exist — a preprocessor is needed, and two languages return. Prose quoting and indentation hazards persist. The house frontmatter parser already degrades block scalars to empty values. |
| TOML             | no anchors, no adequate block scalars for prose, and the corpus's own ambiguity (`[step]` vs `[step.cmd]`) is TOML nesting meeting a second addressing convention. Dead for prose-heavy pages.                                                                      |
| CUE              | rejected upstream and this lens agrees: unification is a builder's tool; a plumber automating a task needs one spelling per fact, not a constraint solver. No prose story.                                                                                          |
| Stay on Nunjucks | keeps an open expression language with no language server, no zones, no manifest, string-built includes. Pays LSP-lessness for generality the census shows is unused.                                                                                               |

### The landing slot

The engine already reserves the migration path. `entries.ts` walks with `EXT = ['.qtm', '.md', '.njk']` and prefers `.qtm` per base name — a live `charter.qtm` beside a legacy `charter.njk` wins the entry with no engine change. No `.qtm` file exists in the corpus today; the slot is open.

Proposed adoption shape: the DSL lands file-at-a-time in live workflows (`.agents/quantm/workflows/`), the legacy file stays until the compiled manifest shows parity, then is deleted. The loopback discipline governs the seed promotion: live workflows flow up to `apps/loop/src/prompts/workflows/` only after a sanctioned eval, which is unchanged by this proposal — the eval gate is the right place to prove the compiled output is byte-equivalent to the Nunjucks render before the seed switches.

## Costs, Risks, Open Questions

Costs are real and one-sided: a grammar to specify, a compiler to write and maintain, a language server to build, and a dual-format period where the corpus speaks both. The census bounds the grammar and compiler small; the language server is the largest single investment.

- Risk: compile-time behavior drift — the Nunjucks render and the DSL compile disagree on an edge (whitespace control, else-branch selection). Mitigation: the parity check above, byte-equivalence before seed promotion.
- Risk: the closed surface is too closed — a future workflow needs a loop or filter the census never showed. Mitigation: the census is the evidence, not the law; widening the surface is a versioned grammar change, visible in every file that opts in.
- Risk: zones add ceremony to small pages (a 7-line `reproduce.njk` becomes a longer file). Mitigation: zones are optional except where the payer actually differs — a prose-only page is one zone.

Open questions this lens cannot settle: parser placement in the process tree and whether the compiler runs at `sync` time, `leap` time, or both; manifest persistence and staleness; whether the DSL is one file per page or one file per workflow compiled to pages (the three-unit argument favors source granularity following delivery granularity, but the whole-workflow view favors consolidation — an authoring-experience call, not a token call).

## Verdict

The investigation's premise — that a middle ground between Nunjucks and config formats is missing — is confirmed, but the ground is narrower than the premise suggests. The compile-time language actually in use is 425 tokens of syntax: branch selection, binding interpolation, fragment inclusion. The runtime language is the real language, already well-designed, already token-disciplined, and already agent-legible. What is missing is not power; it is a boundary.

Recommendation: build the `.qtm` page format as a zoned, closed-surface DSL with a compiler that emits delivery pages, index fields, and a symbol manifest, and serve it with a language server over the manifest. Preserve the control grammar and attention tags verbatim in delivery, preserve the corrective-instruction pattern first-class, and adopt file-at-a-time through the `.qtm` extension slot the engine already prefers.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar: step, cycle, condition; levers and failure-mode tables.
- `.agents/quantm/workflows/` — the live corpus; exhibits cited: `okf/distill/charter.njk`, `core/workflow/charter.njk`, `lean/code/charter.md`, `lean/code/cmds.toml`, `lean/code/probes.yaml`, `okf/lint/cmds.toml`, `okf/lint/charter.njk`, `lean/handoff/steps/presets.njk`, `lean/handoff/_loader.njk`, `lean/code/steps/one-test.md`.
- `apps/loop/src/tools/loop/` — `leap.ts` (render, cmds/probes resolvers, did-you-mean), `entries.ts` (address space, extension precedence), `schemas.ts` (leap contract), `loops.ts` (BM25 search surface).
- `apps/loop/src/core/` — `renderer.ts` (Nunjucks environment), `markdown.ts` (frontmatter strip), `ranker.ts` (BM25 weights and caps), `datafile.ts` (sidecar precedence).
