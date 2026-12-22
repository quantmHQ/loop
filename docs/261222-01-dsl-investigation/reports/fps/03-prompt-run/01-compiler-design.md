---
title: Compiler Design — the flow language
description: First-principles breakdown of the Nunjucks-plus-control-grammar split, and a reconstruction of the prompt pipeline as an erasure compiler over a total source language.
---

## Summary

The live corpus interleaves two languages: Nunjucks as the macro language, the control grammar (`step`, `cycle`, `condition`) as the object language embedded inside it. Because the object language has no first-class status, no tool can parse, validate, index, or preview a workflow without executing templates. Every pain named in the investigation — scattered templates, no step lookup, invisible params, an LSP that cannot hover — is the same root cause wearing different hats.

The reconstruction keeps the delivery format and the just-in-time delivery model as they are — the one delivery addition is a machine-rendered `<params>` block on workflows that declare params — and replaces the authoring format. A workflow becomes one source file (`charter.qtm`) in a small, total language: the control grammar promoted to the source language, plus three constrained sublanguages — declarations, value interpolation, and variant dispatch. The engine compiles the source into the same charter and step pages the flying LLM reads today. Compilation is by erasure: declarations, variants, and fragment references vanish from the delivered page, the way types vanish from TypeScript output.

Just-in-time delivery survives because it is a delivery property, not an analysis property. The engine becomes omniscient at compile time — it sees every step, every param, every variant — while the flying agent stays blind to the future, one specialized page per leap. The asymmetry is the product.

## First Principles

### What the engine actually does today

The runtime pipeline in `apps/loop/src/tools/loop/leap.ts` is four moves:

- `seek` maps a leap call (`name`, `routine`, `step`) to candidate template paths under the template roots.
- Nunjucks renders the resolved template with facts (`okf`, `adrs`) and the call's `params` merged into one flat scope.
- `meta` strips frontmatter.
- The rendered text is returned. The LLM reads it and acts.

The engine never parses the `<workflow>` block. It cannot: the block is embedded in arbitrary template text and only exists after rendering. Interpretation of the control grammar is delegated entirely to the flying LLM, taught by the cockpit (`inline.md`). The engine's other surfaces follow the same pattern: `loops` ranks full text of files that carry frontmatter, `cmds` and `probes` resolve TOML/YAML datafiles beside the templates.

So the truth of the system: the control plane is a preprocessor and a page server, not a compiler. The structure of a workflow — the thing the product is about — is a runtime artifact that only the consuming LLM ever sees whole.

### What the corpus actually uses

Measured across `.agents/quantm/workflows/` (84 files: 54 `.njk`, 23 `.md`, 7 datafiles):

| Nunjucks feature                                | Occurrences | Where                                                               |
| ----------------------------------------------- | ----------- | ------------------------------------------------------------------- |
| `{{ okf }}` / `{{ adrs }}` fact interpolation   | 37          | 15 files                                                            |
| `{{ lens }}` param interpolation                | 2           | okf/distill                                                         |
| inline conditional expression                   | 1           | okf/distill                                                         |
| `{% if %}` chains (with `else`/`elseif`/`elif`) | 17 groups   | 23 files                                                            |
| `{% set %}`                                     | 3           | lean handoff consumers (2), presets (1)                             |
| `{% include %}`                                 | 4           | `_os/interpreter` (1), `lean/handoff/_loader` (2), dynamic path (1) |
| `extends` / `block` / `macro` / `for`           | 0           | —                                                                   |

The corpus never touches the inheritance machinery Nunjucks was chosen for. What it uses is: value interpolation, conditional dispatch over params, and fragment inclusion (one static, one parameterized, one dynamic). The maintenance pain is not coming from too little template power. It is coming from three axes of variation smeared across one general-purpose mechanism:

- structure variation — which steps exist (`okf/distill`: fix commission vs distillation; `core/workflow`: create vs refine)
- prose variation — which bullets and sentences render (`okf/distill`: lens-specific forbidden lists)
- value interpolation — paths and names (`{{ okf }}`, `{{ lens }}`)

### Three audiences, three blindnesses

| Audience            | What it sees                                                            | What it is blind to                                               |
| ------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------- |
| The workflow author | charter.njk + steps/*.njk + cmds.toml + probes.yaml, one file at a time | the whole — no single artifact describes the workflow             |
| The engine          | rendered text, one page per leap                                        | structure, steps, params, variants — it renders, it does not read |
| The flying agent    | one specialized page per leap                                           | the future — deliberately, that is the product                    |

The engine today is nearly as blind as the agent. Every capability the roadmap wants — step lookup, param visibility, hover, a designer — requires the engine to see. None of them require the agent to see more. The design goal follows: give the engine sight at compile time, keep the agent blind at delivery time.

## Diagnosis: a preprocessor, not a compiler

### Two interleaved languages

`okf/distill/charter.njk` is three charters in one file: a fix commission (`mode = fix`), a hand-written error page (no lens), and the distillation charter (lens domain or concept). The selecting conditionals are Nunjucks; the thing being selected is control-grammar structure. Neither language can be reasoned about alone:

- The XML cannot be extracted without executing the template.
- The template's semantics cannot be checked without knowing which XML it might produce.

This is the definition of an unanalyzable metalanguage. It is also why the templates "have become scattered": the only way to reuse anything is to move text between files by hand, because the metalanguage has no module system the object language can participate in.

### Structure exists only as a runtime artifact

Consequences, each one a named pain in the investigation:

- Steps are not searchable. `loops` skips files without frontmatter, and step pages carry none by rule. The only step discovery mechanism is the `step.md` discipline — prose instructions to the agent, not an engine capability.
- Params are invisible. `WORKFLOW_SCHEMA` accepts any record; the engine cannot enumerate what a workflow wants, so param discipline is prose in the cockpit ("pass them under the names the charter asks for").
- Nothing validates. A charter referencing a step page that does not exist, a cycle nested in a cycle, a condition mixing its two forms — all are discovered at flight time or never.

### Link errors surface at run time

The control grammar spec's own discipline — "missing instructions fail loudly rather than falling back to the body" — is enforced at `leap` time: the agent leaps, gets `not_found`, reports, stops. In compiler terms this is a link-time error being discovered by the executing program. The loudness is good; the timing is late. The same error is one `readdirSync` away at authoring time.

### Variant space is not enumerable

Because variants live in `{% if %}` over an untyped scope, the set of possible charters is not a set at all — it is a function of every possible params record. No tool can answer "what workflows does this file define?" without guessing param values. This single fact blocks the LSP (hover needs a page to show), the designer (a canvas needs a finite graph), and param validation (a schema needs declared keys).

### Sources are scattered

One routine — okf/compiler — is seven files: `charter.njk` plus six `steps/*.njk`. okf/lint adds `cmds.toml` beside its charter and steps; lean/code adds `probes.yaml`. Cross-workflow reuse exists as path-keyed includes (`lean/handoff/_loader.njk` from two sibling routines) that no tool can see. Making sense of a workflow means opening all of it, in your head, every time.

### Failure prose is hand-written

When okf/distill is leapt without a lens, the agent receives a charter whose entire body is "This charter requires a lens. Reload with the lens param…". That error page is authored content — a human wrote a template branch to do a type checker's job. The same is true of the hand-written "Every leap carries `params: { kind: 'create' | 'refine' }`" prose in `core/workflow/charter.njk`: a schema, rendered by hand.

### Undefined renders as empty

Nunjucks renders an unbound `{{ variable }}` as the empty string. A typo in a param name (`lenss`) produces a silently degraded page, not a failure — the exact "silent fallback" failure mode the control grammar spec exists to prevent, hiding inside the metalanguage.

## Constraints mapped to compiler requirements

| Constraint                                                          | Compiler requirement                                                                                                                |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Output is a prompt: markdown and XML markers the LLM reads directly | Codegen target is fixed: today's charter and step page shapes. The source language must erase into it.                              |
| Just-in-time delivery is the USP                                    | Compilation is analysis; delivery stays per-leap and stateless. The engine sees the whole; the agent sees one page.                 |
| LSP now (hover = rendered prompt), visual designer later            | The language must be total and declarative: every output computable without executing arbitrary logic.                              |
| Prose and its markers stay free                                     | Reserved vocabulary is closed and small. Free markers are passed through verbatim; the compiler is structure-aware and prose-blind. |
| Step lookup outside a workflow                                      | Steps need first-class identity: a registry derived from the source, addressable and searchable.                                    |
| Param visibility                                                    | Params need declarations: closed enums, summaries, per-route requirements — machine-checkable at leap.                              |

## The Reconstruction: the flow language

### The core move: compile by erasure

Proposed: the control grammar is promoted from output vocabulary to source language. The source document is markdown with a well-formed XML layer, exactly the shape the LLM already reads — plus declarations, plus variant markers, plus fragment references. The compiler:

- parses and validates the structure,
- selects variant branches using the leap's declared params,
- inlines fragments,
- interpolates values,
- strips every mechanism marker it used,

and emits the page the flying LLM would have received from Nunjucks today. TypeScript is the reference analogy: a typed source that erases to its target, adding static guarantees without changing the runtime format.

This is the middle ground the investigation asked for. YAML/TOML cannot express the document (prose slots, composition); Nunjucks cannot express the guarantees (totality, declarations). A small language that compiles to the existing delivery format expresses both.

### The source unit: one charter.qtm per routine

A routine's whole source is one file:

```text
workflows/okf/compiler/charter.qtm
```

The charter carries frontmatter declarations, free prose sections, and one flow tree whose step nodes carry their bodies inline. Step bodies, `cmds.toml`, and `probes.yaml` fold into this file; the engine's scanner already ranks `.qtm` above `.md` and `.njk` (`EXT` in `apps/loop/src/tools/loop/entries.ts`), so the source lands on a surface the engine was already prepared to prefer.

Choice: single source over charter-plus-step-files. The cost is diff locality (one file per routine) and a changed authoring loop for `core/workflow`, which currently writes one page per step. The benefit is the DX requirement itself — the whole workflow is one artifact, read top to bottom, with no dangling references possible: a step node without a body is a compile error, not a flight-time `not_found`.

### The reserved vocabulary

The compiler interprets a closed set of element names; every other tag is free prose and passes through verbatim:

| Reserved                                        | Role                                                   |
| ----------------------------------------------- | ------------------------------------------------------ |
| `workflow`                                      | the flow tree                                          |
| `step`, `cycle`, `condition`, `when`, `default` | the control grammar, unchanged from the spec           |
| `variant`                                       | param-keyed dispatch (new)                             |
| `include`                                       | fragment reference (new)                               |
| `commands`                                      | step-scoped command table, folded from cmds.toml (new) |

Attributes on reserved nodes stay the spec's own: `name`, `inline`, `halt`, `each`, `until`, `carry`, `resume`, `limit`, `overflow`, `guard`. New attributes: `on` on `variant`; `src` and `with` on `include`; `summary` on `step`.

`order` is the one spec lever the source drops, by force of the corpus: `okf/distill`'s `output` step appears in both routes — position 2 in the fix commission, position 6 in distillation — so a shared node cannot carry one literal order. Choice: source order is document position, and the compiler emits the explicit `order` attribute per container at delivery, numbered in the specialized sequence. The cockpit's "fly them in `order`" teaching is untouched; the spec's ordering-drift failure mode becomes impossible by construction instead of checked after the fact.

A free marker colliding with a reserved name is a diagnostic. The corpus has no such collision today (`when-it-breaks` is not `when`).

Parsing note: the lexer distinguishes real elements from angle-bracket prose (`okf/distill on <page path>`) by pairing — an open tag is an element iff its close exists in the enclosing scope; otherwise it is literal text. That is how a human already reads these files. The whole document must be well-nested, which the flow tree already required; free prose gains the same rule.

### The expression language

Interpolation stays `{{ name }}` and shrinks to a total language:

- ground facts: `okf`, `adrs`
- declared params of the enclosing workflow
- free variables of a fragment, bound at its include site

No filters, no operators, no literals, no conditionals. An expression that does not resolve to one of those names is a compile diagnostic, never an empty string. Word-level variation (`{{ 'domain' if lens == 'domain' else 'pattern' }}` in okf/distill) moves to variant content — it is prose variation, not value interpolation.

### Variant groups

A variant is a marker whose branch is selected by the engine at delivery:

```xml
<variant on="mode = fix">…</variant>
<variant on="lens = domain">…</variant>
<variant on="otherwise">…</variant>
```

Semantics:

- A group is a maximal run of consecutive `variant` siblings. First match wins. `otherwise` matches when no earlier sibling did, and must be last.
- The guard grammar is three forms: `param = literal`, `param unset`, `otherwise`. Literals must come from the param's declared `values`. No `and`, no `or`, no `!=` — the distill case needs none: `mode = fix` first, `otherwise` for the rest, nested `lens = domain` / `lens = concept` groups inside.
- Param requirements are derived, not declared. A route's requirements are the params its selected content interpolates, plus the params dispatching any variant group inside it that lacks an `otherwise` — a group that cannot match renders nothing, so the engine rejects the leap with `bad_params` instead of delivering an empty page. This reproduces the corpus exactly: `okf/distill` without a lens fails at the top level because the `otherwise` branch interpolates `{{ lens }}`; its `draft`, `filter`, `write`, and `audit` steps fail on their own non-total lens groups; `lint`, which references no param, flies without one.
- Groups nest freely: inside prose, inside step bodies, inside the flow tree wrapping node groups (structural variation), and inside other branches.
- Delivery is pure erasure: the selected branch's content renders as if the group markers were never written; unmatched groups vanish. The flying LLM never sees the word `variant`.

Because every guard names a declared param with a closed enum, the variant space is finite and the compiler enumerates it: every combination is checked (see the pipeline below), every step in every variant is registered, and the LSP can offer "preview as domain / as concept".

### Two guard worlds

The design's sharpest line, currently smeared together in `{% if %}` plus `guard="…"` prose:

|           | charter guards                                        | param selectors                |
| --------- | ----------------------------------------------------- | ------------------------------ |
| Where     | `guard="…"` on `condition` / `when`                   | `on="…"` on `variant`          |
| Language  | charter language — one checkable statement            | `param = literal`, closed enum |
| Evaluator | the flying LLM, at flight time                        | the engine, at delivery time   |
| Example   | "any page has standing findings from the prior round" | `lens = domain`                |

The control grammar spec's principle "there is no evaluator" is preserved for charter guards — the engine still never evaluates work-state claims. Param selectors are a different thing entirely: they compare the leap's own inputs, which are facts the engine owns. Giving them a separate syntax and a separate evaluator is what makes both analyzable.

### Fragments: include with binding

```xml
<include src="_os/interpreter"/>
<include src="lean/handoff/_loader" with="lens=changelog"/>
```

- `src` is a template-root-relative path, resolved across roots with the existing precedence. Underscore-prefixed fragments stay non-entries — the scanner's skip rule already provides the convention.
- `with` binds the fragment's free variables. Every free variable in a fragment must be bound at every include site, or the include is a diagnostic — the parameterized-fragment pattern (`_loader.njk` interpolating `{{ lens }}`) becomes explicit and checkable instead of dynamically scoped.
- The dynamic include in `lean/handoff/steps/presets.njk` (`{% set x = 'presets/' + lens %}`) does not survive as string building. It becomes a step whose body carries `lens` variant groups — the presets fold into the source as branches.

On inheritance: Nunjucks was chosen for `extends`/`block`; the corpus uses none of it. The composition needs actually present — shared fragment, parameterized fragment, variant content — are all covered by `include` + `with` + `variant`. Choice: composition over inheritance. Open-ended override points would re-import unanalyzability (which text wins is only answerable by executing the composition). If a future need demands extension points, the designed seam is a named-slot mechanism on fragments — a fragment declares holes, the includer fills them. It is deliberately not built now.

### Commands and probes fold in

`cmds.toml` becomes a reserved `commands` child on the step node, colocated with the body it serves:

```xml
<step name="net-state">
  <commands>
    lint: python3 ./_cmds/mechanical.py --wiki {okf} --changed
  </commands>
  …body…
</step>
```

The TOML command-table form (`command` + `filename` + `args`) collapses into one line: the `filename` indirection bought path resolution, which a routine-relative path in the line buys directly. `{okf}` / `{adrs}` placeholders and the `cmds` leap form keep their current resolution behavior, served from the registry instead of the datafile. `probes` are workflow-scoped and fold into frontmatter. The `commands` block is stripped from every delivered page — the agent still learns commands only through the `cmds` weapon, exactly as the cockpit teaches.

### The rendered params block

Declarations are machine-checkable; the charter teaches the contract to the agent. The compiler renders declarations into a delivered `<params>` block, replacing the hand-written "Every leap carries…" prose:

```markdown
<params>
  - `lens`: domain or concept — the distillation lens; routes the charter and every step page.
  - `mode`: fix — set to fly the repair commission instead of distillation.
</params>
```

The block renders before the `<workflow>` element, in the slot the house style already reserves for execution extras. The block lists only the params the selected route still uses — selectors already consumed by dispatch are omitted, and a route that uses none renders no block. An instance omits what its flow cannot hit: the spec's own principle, applied to declarations.

### The compile pipeline

| Phase      | Input                 | Output                                           | When      |
| ---------- | --------------------- | ------------------------------------------------ | --------- |
| parse      | `charter.qtm`         | document tree                                    | load      |
| validate   | document tree         | diagnostics                                      | load      |
| index      | validated trees       | step and param registry                          | load      |
| specialize | tree + facts + params | resolved document                                | each leap |
| emit       | resolved document     | charter page, step page, solo page, cmds, probes | each leap |

Validation is the spec's failure-mode tables turned into checks, plus the new ones: cycle nested in cycle, condition forms mixed, step node without a body, guard naming an undeclared param, literal outside the declared enum, `otherwise` not last, unbound interpolation, unbound fragment variable, free marker colliding with reserved vocabulary, `<commands>` entries malformed.

Specialization is deterministic and total: facts and params in, one page out, no ambient state, no clock. Same inputs, same page — which is precisely what an LSP hover needs and what Nunjucks rendering cannot promise.

Delivery shapes:

- charter page — the source minus frontmatter, minus non-inline step bodies (rendered self-closing), minus `commands`, minus variant markers, plus emitted `order` attributes and the rendered `<params>` block
- step page — the step's body, variants resolved, values interpolated; bare prose, as today
- solo page — the declared frame sections verbatim, the `<params>` block if the route uses params, the step page, one stop line

## Just-in-Time Delivery, Preserved

JIT is a delivery property: the agent receives the charter without step bodies and loads one page per `leap`, never seeing ahead. Compilation is an analysis property: the engine parses the whole source at load. Nothing in the pipeline ships the analysis to the agent:

- The registry answers queries the agent initiates (`loops`, `leap`), the way `loops` already returns descriptions, not bodies.
- The charter page is the same page Nunjucks would have rendered; the future stays absent from it.
- Solo mode (below) ships one step and the frame — no tree.

The engine becomes omniscient while the agent stays blind. Recency bias remains the control mechanism; the engine simply stops sharing the agent's blindness.

## The Two Missing Capabilities

### Step addressing: the registry and solo mode

The registry is the compile-time index of every step in every variant: workflow, routine, step name, `summary`, param needs. It fixes the two gaps directly:

- Search: `loops` ranks registry entries alongside charter entries. A step page today is invisible (no frontmatter, never indexed); a registry entry carries its summary, so "find the compile step" lands on `okf/compiler/steps/compile` with "Project the classification, then spawn the specialists."
- Lookup and single-step runs: the scanner's entry set becomes computed as well as walked — registry entries are leap-addressable by `name` + `routine` + `step` and by `at`, so a step is addressable without its parent charter being opened.

Solo mode makes the `step.md` discipline an engine mode. Today the discipline is three lines of prose: leap the charter first, leap the step page next, run one step, stop. Proposed: `leap({ name, routine, step, solo: true })` returns the assembly — declared frame sections verbatim, the `<params>` block, the step page, and a stop line — so a single step runs outside a workflow flight with its context attached and nothing else. The frame declaration names which free markers travel:

```yaml
frame: [mission, forbidden]
```

The compiler extracts those sections verbatim; it never interprets them. `step.md` shrinks to: leap with `solo`, run one step, stop.

### Param visibility

Params are declared in frontmatter with closed enums and summaries:

```yaml
params:
  lens:
    values: [domain, concept]
    summary: the distillation lens; routes the charter and every step page
```

Surfaces that become computable:

- `bad_params` — a leap missing a required param, or carrying a value outside the enum, returns a diagnostic naming the param, its legal values, and the route that needed it. The hand-written error charter in `okf/distill/charter.njk` is deleted; its job moves to the engine.
- the rendered `<params>` block — the flying agent reads the contract in the charter instead of inferring it from prose.
- `loops` structured output — matches can carry param needs, so a harness can pre-collect them.
- the LSP — hover on `{{ lens }}` shows the declaration; an unresolvable reference is a red squiggle at authoring time.

The cockpit's existing line — "optional `params`: pass them under the names the charter asks for, on every leap that needs them" — survives with one word grounded: "the names the `<params>` block carries."

## The Cockpit: Three Line Edits

The cockpit (`inline.md`, rendered from `_os/interpreter.njk`) is the ISA manual; the ISA is not changing, so it is not rewritten. Three lines move:

- the `leap` params line names the `<params>` block instead of "the charter asks for"
- `when-it-breaks` gains: a leap says `bad_params` — re-leap with the named param and a legal value, or ask the user for one
- the `leap` weapon gains the solo line: `solo` — the frame and one step page together; run one step, stop

## Tooling: the Language Server

### LSP surfaces

A language server is a thin client over the compiler library — possible only because the language is total:

- hover a step node — summary, param needs, and a preview: the specialized page, exactly as `leap` would deliver it, using the call-site's params or sample values for each declared variant
- hover `{{ lens }}` — the declaration
- diagnostics — the full validation list, at authoring time
- goto-definition — `include src` to the fragment; step name to the node
- rename — a step name rewrites the node, and the registry follows
- outline — the flow tree, with variant branches as collapsible children

### The visual designer

The designer reads the same registry: nodes are steps, edges are container sequence and nesting, variant groups are toggles. Round-trip is lossless because prose bodies are opaque payloads and the structure is already a tree. A designer over Nunjucks would be a template executor with a canvas attached; a designer over a total language is an editor.

## Extension Seams: Hooks and Remote Agents

Two seams are named now and designed later:

- Hooks. `<commands>` is already a declared-function mechanism: names bound to resolvable actions, interpolated with engine facts. The generalization path is a registry of named functions the engine resolves — shell today, registered custom functions later. The declaration shape survives the resolver swap.
- Remote agents. The delivery format is text over MCP and the registry is transport-neutral data. A remote dispatcher needs exactly what the registry holds — steps, summaries, param needs — to route a solo leap to a remote worker. The language never learns about transports.

## The Worked Example

The example set lives in `examples/01-compiler-design/` beside this report:

- `okf/compiler/charter.qtm` — the full source translation: all six step bodies folded into the flow tree, `frame` and `summary` declarations added, the settle cycle's conditions carried verbatim. No `order` attributes — document position is the truth; the compiled snapshot shows the numbering the emitter adds back.
- `okf/compiler/compiled/` — a snapshot of the delivery pages, compiled with facts `okf=.okfs` and `adrs=docs`, included so the final output can be read next to its source. In the product this snapshot would never be committed — derived content is build output; here it is the evidence.
- `okf/distill/charter.qtm` — the parametric companion: the corpus's hardest file (three charters in one, lens-varying prose and step bodies, hand-written error branches) translated with variants, all six step pages folded in.

What the compiler translation did, mechanically:

- bodies moved from `steps/*.njk` into the step nodes; the compiler strips them back out at delivery
- `order` attributes dropped from the source; document position carries sequence
- no-if-work: okf/compiler has no param variation, so its source contains zero variants — the language adds nothing a linear workflow does not need
- the delivered charter is shape-identical to today's rendered `charter.njk`; the delivered step pages are the bodies with facts resolved

What the distill translation did:

- the three Nunjucks branches became two variant branches (`mode = fix`, `otherwise`); the hand-written error page was deleted — the engine's derived `bad_params` replaces it
- the `output` step appears once, shared across both routes: the workflow tree wraps the per-route steps in variants, and `output` sits outside them, its body carrying its own `mode` group
- shared prose hoisted out of branches: `filter`'s opening line (duplicated in both Nunjucks branches) now appears once; the two mid-prose lens conditionals became nested variant groups; the word-level conditional expression became variant content
- the per-lens forbidden bullets became a variant group inside `<forbidden>`; `draft` and `filter` bodies kept their shared content outside their lens groups, exactly as the original else-branches wrapped them

## Migration

Proposed order, one routine per step, the engine dispatching on file extension (`.qtm` compiles; `.njk` renders) during the transition:

- rename and fold: `charter.njk` + `steps/*.njk` (+ `cmds.toml`, `probes.yaml`) into `charter.qtm`
- translate `{% if %}` chains over params into variant groups; delete hand-written error branches
- declare params that the conditionals referenced; declare `frame` and `summary` where the registry needs them
- plain `.md` charters (lean/code, core/eval, and siblings) migrate by renaming alone — validation applies, nothing else changes
- `core/workflow`'s authoring instructions change last: it writes one `charter.qtm` instead of a charter page plus step pages

Risks named in place: the authoring loop must be re-flown on its own output (it is dogfood, and it is the largest consumer of the old format); diff locality drops to one file per routine; loopback promotion must carry the format change from live to seed in one sanctioned eval, not piecemeal.

## Rejected Alternatives

- YAML/TOML workflows — structure without document shape: no prose slots, no composition, no markers. The output would still need a template engine somewhere, which re-creates the two-language problem one layer down.
- CUE — value unification is the wrong tool for prose-bearing flows; the end consumer (a plumber automating a task) gets a type system instead of a workflow. The 5% of CUE that earns its keep here — closed enums with summaries — is exactly what the params declaration carries.
- Nunjucks as-is — every capability in the roadmap requires static structure; no amount of tooling recovers it from a Turing-capable metalanguage.
- An HCL-style standalone grammar — a new syntax for authors to learn, and a second format between authoring and delivery; the markdown-plus-reserved-XML source keeps authoring, delivery, and the LLM reading one format family.

## Risks and Open Questions

- Well-nestedness in free prose is a new authoring constraint. The corpus satisfies it today; the diagnostic must be kind (point at the unpaired bracket, quote it).
- The parser's pairing rule (an open tag is an element iff its close exists) needs test coverage against prose that uses bracket-looking placeholders — the corpus carries `<folder>`, `<page path>`, `<root-slug>`.
- Params are re-passed by the agent on every leap, per the cockpit discipline. A fix-commission flight that forgets `mode` on a later `output` leap gets the distillation page (when a lens is also passed) exactly as it does today — the design hardens only the no-params case into `bad_params`. Making the engine sticky per session would fix the footgun and break statelessness; deferred.
- Variant groups make parametric workflows longer than their Nunjucks originals — every branch is visible text. Hypothesis: what repeats in branches is shared by moving it outside the group, and the visible total is the point (the author finally sees every variant); this is unvalidated until flywheel re-authors one.
- `summary` is optional in the registry; whether the authoring loop can always produce a good one is an open question the first re-flight will answer.
- The runtime cost of parse-at-load is expected to be irrelevant next to BM25 indexing already performed per `loops` call; unmeasured.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar: levers, nesting rules, failure-mode tables
- `.agents/quantm/workflows/okf/compiler/` — the worked example's source corpus
- `.agents/quantm/workflows/okf/distill/charter.njk` — the parametric case: three charters in one template
- `apps/loop/src/tools/loop/leap.ts` — seek, cmds, probes, and the render loop the design replaces
- `apps/loop/src/tools/loop/entries.ts` — roots, scan, the `.qtm`/`.md`/`.njk` precedence the design lands on
- `apps/loop/src/core/` — frontmatter stripping, the BM25 ranker, the Nunjucks renderer
- `.agents/skills/qtm/references/inline.md` — the cockpit: the ISA the delivery format must keep serving
- `apps/loop/src/prompts/skills/qtm/references/step.md` — the run-one-step discipline that becomes solo mode
