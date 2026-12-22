# 02 Language Design: QTM, a Prompt-Shaped Workflow Language

## Summary

The control grammar — `step`, `cycle`, `condition` — is sound. Its host is not. This report proposes QTM, a markdown document dialect that makes the grammar machine-real while the rendered prompt keeps the shape the flying LLM reads today. One file, three registers: frontmatter for data, free prose with free markers for the LLM, one strict `<workflow>` block for the machine. Params become declared, steps become searchable, commissions become checkable, and every page stays hover-renderable by a language server.

Proposed name: QTM. The extension is already reserved — `EXT = ['.qtm', '.md', '.njk']` in `apps/loop/src/tools/loop/entries.ts:23` outranks both current dialects and is unused today.

## The Problem in the Corpus

Grounded in the allowed sources; every claim carries its witness.

- The engine never parses the grammar. `leap` renders a file through nunjucks, strips frontmatter, and delivers text (`apps/loop/src/tools/loop/leap.ts:245-247`). No parser for `step`/`cycle`/`condition` exists anywhere under `apps/loop/src/tools/loop/` or `apps/loop/src/core/`. The grammar is a prompt convention the flying LLM interprets, guided by the cockpit (`.agents/skills/qtm/references/inline.md`).
- Steps are unsearchable. `loops` indexes only files with frontmatter — "bare files (steps, notes) are never indexed" (`apps/loop/src/tools/loop/loops.ts:35`). No step file in the corpus carries frontmatter. The only step-lookup support is the agent-side discipline in `.agents/skills/qtm/references/step.md`: leap the charter, leap the step page, run one step, stop.
- Params are invisible to the engine. The leap schema accepts any record — `params: z.record(z.string(), z.unknown())` (`apps/loop/src/tools/loop/schemas.ts:12`). Nunjucks renders an undefined variable as empty text, so a missing param fails silently. `okf/distill/charter.njk:23-24` hand-rolls a validation branch ("This charter requires a lens. Reload with the lens param…") — a runtime type check written as template prose.
- Authoring is scattered across six surfaces. Markdown charters with H2 conventions (lean, core), nunjucks charters with XML markers (okf), step bodies in both extensions, `cmds.toml` sidecars, `probes.yaml` sidecars, and shared fragments (`lean/handoff/_loader.njk`, `lean/handoff/presets/`). Two dialects coexist inside one workflow: `lean/handoff` has `charter.md`, `steps/presets.njk`, and `steps/lens.md`.
- Corpus templating is a narrow subset. Grep across `.agents/quantm/workflows/` finds exactly three template constructs in use: `{{ param }}` / `{{ fact }}` interpolation, `{% if param == 'literal' %}` branching, and `{% set %}` + `{% include %}` dynamic includes. No filters, no loops, no macros, no extends, no blocks.

## First Principles

### Two Audiences, One Document

A workflow file is read by two readers with opposite needs. The flying LLM reads the rendered text and needs markdown prose with XML markers — formats it understands natively, with full freedom of phrasing. The engine and its tooling need a model — steps, order, params, edges — that can be validated, indexed, and rendered on hover.

Today only the first reader is served. Every maintenance failure in the brief — scattered templates, no step lookup, param blindness, no hover — is the second reader being absent.

### What a Workflow Is

Decomposed from the corpus, a workflow is five concerns:

| Concern                                   | Carried today by                                      |
| ----------------------------------------- | ----------------------------------------------------- |
| Charter prose (mission, forbidden, frame) | free XML markers in okf, H2 sections in lean/core     |
| Control structure (ordered flow)          | the `<workflow>` XML convention, LLM-interpreted      |
| Instruction payloads (step bodies)        | `steps/*.md` / `steps/*.njk`, delivered just-in-time  |
| Interface (params, facts, cmds, probes)   | leap schema, engine facts, `cmds.toml`, `probes.yaml` |
| Composition edges (workflow → workflow)   | commission prose with an emergent backtick syntax     |

The scatter is not too many concerns in one place — it is one concern split across many places, and structure expressed in conventions no machine holds.

### The Root Cause: Convention Without a Model

All four stated problems share one cause. The engine knows files, not workflows: it can resolve `workflows/okf/compiler/steps/compile` to a template, but it does not know that `compile` is a step of `okf/compiler`, that it is order 2 of 9, that the settle cycle must not nest, or that `lens` is a required enum of `okf/distill`. Every capability the roadmap wants — step search, single-step runs, param advertisement, hover rendering, a designer — requires the engine to hold the grammar as data.

Boundary: the fix must not move structure out of the prompt. The rendered charter must keep carrying the full `<workflow>` block, because the cockpit teaches the LLM to fly it, and just-in-time delivery of step bodies depends on the LLM asking for one step at a time.

### What the Machine Judges, What the LLM Judges

The grammar spec already draws the right line: guards are "checkable statements in charter language, never expressions. There is no evaluator" (`docs/261210-01-control-grammer/01-spec.md:10`). The LLM judges truth; the machine can judge shape. The language boundary follows that line exactly — machine-checkable where the machine can check (names, orders, limits, enums, file existence), prose where the LLM judges (guards, `until`, `carry`, `halt` reasons, all charter prose).

## Requirements

| Stated problem                            | Requirement                                        | Where addressed          |
| ----------------------------------------- | -------------------------------------------------- | ------------------------ |
| Templates scattered, maintenance horrible | one document model covering all five concerns      | Registers, Sidecars      |
| No step search or single-step run         | steps are indexed, addressable, runnable           | Step Files, Engine Model |
| Engine blind to params                    | params declared, validated, advertised             | Params                   |
| Markers must stay free                    | prose never parsed strictly, never fails the build | Registers, Commissions   |

Hard constraints from the brief, restated as tests the design must pass:

- The rendered output is itself a prompt — markdown and XML markers the flying LLM reads directly, compatible with the cockpit loaded on every flight.
- Just-in-time delivery is untouched — the engine still delivers the charter first and one step body at a time.
- The grammar enables an LSP (hover = rendered prompt) and later a visual designer.
- The plumber test: writable by an end consumer who wants to automate, not a type-system user; CUE was rejected for exactly this audience.

## Design Space

### Envelope Formats: YAML/TOML

An envelope (`flow.yaml` + prose files) gives structure but loses the document: prose in YAML block scalars is unreadable, the file stops being the prompt, rendering becomes generation, and inheritance is absent. Rejected.

### CUE

CUE's unification is the wrong primitive for prose-bearing documents. A plumber writing a workflow thinks in pages and steps, not schemas and closed attributes; the corpus's guards are natural-language statements, which CUE cannot type anyway. Rejected upstream; no part of this design reintroduces expression evaluation.

### Disciplined Nunjucks

Keep nunjucks, lint the soup. This preserves rendering but produces no model: `{% if lens == 'domain' %}` is opaque to any tool, the grammar stays a convention, and hover-rendering is impossible because nothing static is known. The scatter remains — the linter would just complain about it. Rejected.

### The Middle Ground

A closed language on a markdown host. Take the corpus's actual template subset — interpolation, param-keyed branches, parametric includes — and promote each to a first-class, statically enumerable construct. Everything else the LLM reads stays free prose. The cost is giving up general-purpose template logic in `.qtm` files; the gain is that every renderable prompt is enumerable offline.

## QTM: The Language

### Registers

A `.qtm` file is one document in three registers:

| Register  | Content                                                                 | Parsed  | Failure mode  |
| --------- | ----------------------------------------------------------------------- | ------- | ------------- |
| data      | frontmatter: flat keys plus `params:` lines                             | strict  | build fails   |
| prose     | markdown, free XML markers, `{{ }}` interpolation, backtick commissions | lenient | warnings only |
| structure | one `<workflow>` block                                                  | strict  | build fails   |

Lenient prose, strict structure. Prose never fails the build; structure does.

### Reserved Words

Inside `<workflow>`: `step`, `cycle`, `condition`, `when`, `default`. Document-wide: `workflow`, `variant`, `include`, `step-card` (rendered only). All other marker names — `mission`, `forbidden`, `frame`, `objectives`, anything an author invents — remain free prose markers with no semantics. The corpus's free markers collide with none of the reserved names.

A free marker that uses a reserved name is a validation error: the flying LLM would misread it as grammar, because the cockpit teaches these tags as instruments.

### Params

Params are the typed interface between the commissioning caller and the workflow. Work items stay in conversation prose; params carry the small selectors the templates branch on. Corpus evidence: `lens`, `mode`, `kind` travel as params; the record folder path travels as the work item.

Declared in frontmatter, one line per param:

```yaml
---
description: Distills one record into domain or concept pages, by lens.
params:
  lens: required, one of domain|concept — the distillation lens
  mode: optional, one of fix — a repair commission; absent means distill
---
```

Line grammar: `name: (required|optional)[, one of v1|v2|…] — description`. No enum means a free string. This is the whole surface; it parses with one pattern.

The declaration renders into the charter prompt as a block, so the interface is declared once and delivered as prose — the cockpit already instructs the agent to pass params "under the names the charter asks for, on every leap that needs them" (`.agents/skills/qtm/references/inline.md:42`):

```xml
<params>
- `lens` — required, one of domain|concept. The distillation lens.
- `mode` — optional, one of fix. A repair commission; absent means distill.
</params>
```

Engine rule: a leap that renders a `.qtm` entry missing a required param, or carrying a value outside the enum, fails loudly before render. The error names the param, the enum, and the retry form. This deletes `okf/distill/charter.njk:23-24` — the hand-rolled guard becomes engine behavior.

### Variants

A variant is a param-keyed conditional region, replacing `{% if param == 'x' %}` soup. It may wrap charter prose, a step body, or elements inside the `<workflow>` block — the block resolves to exactly one tree per delivery.

Corpus before — `lean/code/steps/one-test.md`:

```njk
{% if kind == 'eval' %}
## objective

The flight is the test. …
{% elif kind == 'deterministic' %}
## objective

The commands run green, and a test exists that fails when the new logic breaks. …
{% else %}
## objective

A test exists that fails when the new logic breaks. …
{% endif %}
```

QTM after:

```markdown
<variant param="kind" value="eval">
## objective

The flight is the test. …
</variant>

<variant param="kind" value="deterministic">
## objective

The commands run green, and a test exists that fails when the new logic breaks. …
</variant>

<variant param="kind" default>
## objective

A test exists that fails when the new logic breaks. …
</variant>
```

Rules:

- The param must be declared; the value must be inside the enum when one exists.
- `default` matches any leftover case, including the param being absent.
- First matching value wins; at most one `default` per region.
- Variants may nest on different params; nesting on the same param is a validation error.
- `{% if mode == 'fix' %}`-style whole-charter branches (distill) become whole-charter variants — three wrapped regions instead of one if-chain.

Why variants over nunjucks conditionals: statically enumerable. The LSP lists every variant of `okf/distill`; the designer shows them as tabs; the engine validates each resolved tree. `{% if %}` gives none of that.

### Include

Include pulls a shared fragment into the document, optionally binding params for the fragment's scope.

Corpus before — `lean/code/steps/handoff.njk`:

```njk
{% set lens = 'changelog' %}
{% include 'workflows/lean/handoff/_loader.njk' %}
```

QTM after:

```xml
<include src="workflows/lean/handoff/_loader.qtm" with="lens=changelog"/>
```

Parametric paths are allowed — `lean/handoff/steps/presets.njk`'s dynamic include becomes:

```xml
<include src="presets/{{lens}}.qtm">
  Release again with a named lens to load the artifact expectations:

  - changelog
  - diagnosis

  Otherwise, continue with your own lens.
</include>
```

The child body is the fallback, delivered when the param is absent or the path does not resolve. When the path parameter is an enum, the LSP enumerates the target set; when it is a free string (handoff's `lens`), the include degrades to runtime resolution with the fallback as safety net.

### Commissions

Commissions — one workflow commissioning another — are already written in an emergent backtick micro-syntax across the corpus: `` `okf/classify on <folder>` ``, `` `okf/distill on <folder> lens: domain` `` (`okf/compiler/steps/compile.njk`), `` `okf/lint on <page path>` `` (`okf/compiler/charter.njk`).

Choice: adopt the micro-syntax as the language form. A commission line is a backticked span matching `workflow-slug on <work-item> [key: value…]`. The parser reads it leniently from prose; prose around it stays free.

Diagnostics, warnings only:

- target workflow does not resolve (typo: `okf/distil`)
- param not declared in the target (`lens: domaign`)
- value outside the target's declared enum

Commissions never fail the build and never block rendering. The prose is the instruction; the backtick is the contract. Strictness is deferred until remote agents make a commission a spawn point.

### Step Files

Step files gain one frontmatter line — `description`, the ranker's field (`apps/loop/src/tools/loop/loops.ts:13-23`):

```markdown
---
description: Project the classification, then spawn the specialists.
---

Project the classification, then spawn the specialists. A specialist sees only its slice — never the whole contract.
…
```

Frontmatter marks loop material (`loops.ts:35`), so a step with a description becomes indexed, searchable, and leapable directly — `leap({ name: 'okf', routine: 'compiler', step: 'compile' })` already resolves; now `loops` can find it and the step page carries its own grounding.

Step pages render with a one-line card, prepended by the engine:

```xml
<step-card workflow="okf/compiler" step="compile"/>
```

When the step's render references params, the card lists them: `<step-card workflow="okf/distill" step="draft" params="lens"/>`. The card states the workflow, the step, and the params to carry — the cockpit's "pass them on every leap that needs them" made visible on the page itself. This is the one deliberate change to a rendered step page; charter renders are unchanged for workflows that declare no params and use no variants.

### Sidecars

`cmds.toml` and `probes.yaml` remain TOML/YAML sidecars. TOML is the right tool for command tables — data, not prose — and `datafile.ts` already resolves them with defined precedence. The scatter complaint about sidecars is a visibility problem, not a syntax problem: the LSP treats the workflow directory as one document — charter, steps, `presets/`, `_cmds/`, `cmds.toml`, `probes.yaml` — so the sidecars appear in the same outline without moving into the prose.

Directory layout is unchanged. Locality is the current DX's one virtue — named steps beside their charter — and it is preserved.

### Typing Rules

Machine-checkable where the machine can check; prose where the LLM judges.

| Attribute                                            | Checked as                                                                       |
| ---------------------------------------------------- | -------------------------------------------------------------------------------- |
| `step.name`, `cycle.name`                            | slug; unique across the workflow, inline steps included (cmds lookup keys on it) |
| `step.order`, `condition.order`                      | integer; unique among siblings in the same container                             |
| `step.inline`                                        | literal `true` or absent                                                         |
| `step.halt`                                          | non-empty prose                                                                  |
| `cycle.limit`                                        | integer                                                                          |
| `cycle.each`, `until`, `carry`, `resume`, `overflow` | prose — one checkable statement each                                             |
| `condition guard`, `when guard`                      | prose — one checkable statement                                                  |

Structure validation, from the grammar spec, now enforced before delivery:

- exactly one `<workflow>` block per charter
- a cycle never nests within a cycle, directly or through a condition
- guarding conditions carry `guard` plus direct children; selecting conditions carry `when` children plus `default`; the forms never mix
- a step name resolves to `steps/<name>.*` or carries `inline="true"` with a body — today's loud runtime failure becomes a static check

## The Rendering Contract

What the flying LLM receives:

- Charter: frontmatter stripped; `<params>` block emitted when params are declared; variants resolved to the delivered param values; interpolation applied; the `<workflow>` block emitted as written. For workflows without params and variants, the rendered charter is the file text minus frontmatter — the same text nunjucks delivers today.
- Step page: the card line, then the resolved body.
- Interpolation: `{{ name }}` where name is an engine fact (`okf`, `adrs`) or a declared param. Facts come from the engine's render space (`leap.ts:13-17`); params come from the leap call. A declared param missing at render fails the leap loudly. An undeclared interpolation renders as today (empty) and warns in the LSP.

Failure modes the contract owns:

| Failure mode                         | Lever                                          |
| ------------------------------------ | ---------------------------------------------- |
| silent empty render on missing param | required params validated before render        |
| improvised branch forms              | structure validated against the grammar spec   |
| agent unaware of params              | `<params>` block and step card always rendered |
| prose breaking the build             | prose is lenient by construction               |
| future steps leaking                 | delivery path untouched — JIT is not traded    |

The cockpit stays valid: `step`, `condition`, `cycle` tags, attributes, and semantics are unchanged. The cockpit needs one added sentence for `<params>` and the step card — a seed edit in `apps/loop/src/prompts/`, separate from this proposal.

## The Engine Model

The engine gains a parse step in front of the render it already does:

- `.qtm` entries: parse → validate structure → resolve variants → interpolate → strip frontmatter → deliver.
- `.md` and `.njk` entries: today's path — nunjucks render, no parse. Blind mode is permanent, not deprecated: a workflow converts by renaming its files, and the extension precedence in `entries.ts` already puts `.qtm` first.

What the model buys:

- Step search. `loops` indexes step files carrying frontmatter; a query like "flatten domains to leaf paths" matches `compile` by its description, and the match leaps the step card directly.
- Single-step runs. The step page is grounded by its card — the discipline in `.agents/skills/qtm/references/step.md` (charter first, step next) becomes optional context, not the only way to make a step page usable.
- Param advertisement. `loops` matches can carry the param interface next to `about` and `kind` — the corpus's `lens` becomes discoverable before the first leap.
- Static quality. Duplicate step names, nested cycles, mixed condition forms, missing step files, and undeclared variant params are caught at parse time, not during a flight.

## Tooling: LSP and the Designer

The LSP parses the same three registers. Because variants and includes are closed constructs, every renderable prompt is enumerable offline.

| Feature                           | Backed by                                                                |
| --------------------------------- | ------------------------------------------------------------------------ |
| hover on `<step name="compile"/>` | the rendered compile page, resolved with engine facts and example params |
| hover on a commission backtick    | the target charter's description and param interface                     |
| go-to-definition                  | step name → `steps/<name>.qtm`; commission → target charter              |
| outline                           | the flow tree, variants nested under their param                         |
| rename                            | step name → file plus every reference across the corpus                  |

Diagnostics catalog:

| Diagnostic                                                   | Severity |
| ------------------------------------------------------------ | -------- |
| step name with no file and not inline                        | error    |
| duplicate step name within a workflow                        | error    |
| cycle nested within a cycle                                  | error    |
| condition mixing guarding and selecting forms                | error    |
| free marker using a reserved name                            | error    |
| variant referencing an undeclared param or out-of-enum value | error    |
| variant nesting on the same param                            | error    |
| enum value with no variant and no default                    | warning  |
| include target unresolvable (free-string param)              | warning  |
| commission target, param, or value not resolving             | warning  |
| undeclared `{{ }}` interpolation                             | warning  |

The designer is a view of the same tree: steps as boxes, conditions as branches, cycles as loops with their prose attributes as labels, variants as tabs. The round trip is lossless because prose is opaque — the designer edits structure and attributes; charter prose and step bodies stay in the editor.

## Forward: Hooks and Remote Agents

Hooks: custom functions the render may call, declared in frontmatter — `hooks: date, slugify` — and resolved by the engine at render time. Nunjucks already supports registered globals; the language contribution is the declaration, which keeps renders statically checkable (the LSP knows the registry). The engine owns the trust boundary for what a hook may touch.

Remote agents: commissions address workflows by slug, and slug addressing is already location-free. `roots()` resolves project, global, and bundled sources with first-root precedence (`entries.ts:49-55`); a remote root is a fetch-backed entry in the same list. When a commission becomes a spawn on a remote agent, the param interface is already the contract — this is the point at which commission checking stops being a warning.

## Migration

| Phase | Change                                                                                       | Risk                                                  |
| ----- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 1     | engine parses `.qtm`; params, variants, include, card, step indexing; `.md`/`.njk` untouched | render path adds a pre-step; legacy identical         |
| 2     | okf corpus converts — renames plus declarations; distill's hand-rolled guard deleted         | heaviest templating converts first, biggest payoff    |
| 3     | lean/core md corpus converts mechanically — renames plus step descriptions                   | optional; blind mode is permanent                     |
| 4     | cockpit gains the params/card sentence                                                       | seed edit in `apps/loop/src/prompts/`, human-approved |

## Worked Example: okf/compiler

The full translation lives in `examples/02-language-design/`. Its headline finding: `okf/compiler/charter.njk` contains no template syntax at all, so the charter translation is a file rename — every construct it uses is already QTM. Step files gain one frontmatter line each. `{{ okf }}` interpolations stay. The commission backticks the charter already carries become checkable without changing a word.

Charter excerpt — identical text to the source, extension aside:

```xml
<workflow>
  <step name="classify" order="1" inline="true">Commission `okf/classify on <folder>` with only the record folder path. Hold the returned classification contract intact; never forward it whole.</step>

  <step name="compile" order="2"/>

  <cycle name="settle" order="4"
         until="every changed page passes lint with empty findings — the linter owns closure"
         carry="per changed page: its lint session, standing findings, owning distiller session, and Index Delta"
         resume="at route — process only pages with standing findings; recheck resumes their existing lint sessions"
         limit="3"
         overflow="mark any remaining failing page halted, carry its standing findings verbatim for the report, exclude it from aggregation, and proceed with settled pages">
    …
  </cycle>
  …
</workflow>
```

What the machine newly knows about this workflow, from the same files:

- eleven steps, names unique, orders valid, the settle cycle nested only in a condition-free position
- `compile`, `reroute`, `index`, `curator`, `log`, `report` resolve to step files; the rest are inline
- two commission targets — `okf/classify`, `okf/distill`, `okf/lint` — each checkable against the corpus
- the compiler declares no params, so its charter renders exactly as it does today

The boring translation is the argument. The language is not a new way to write workflows; it is the current way, made parseable.

## Tradeoffs

- Closed language. `.qtm` gives up general-purpose template logic — no filters, no loops, no arbitrary expressions. The corpus uses none of these; the subset that is used becomes the language. Escape hatches come later as declared hooks, not as recovered template logic.
- The step card changes rendered step pages by one line. Charter renders are unchanged for param-less workflows. The cockpit needs one added sentence.
- Eight reserved marker names. The corpus collides with none; an author inventing a `<step>` marker outside the grammar was already confusing the LLM.
- Commissions stay lenient. The LSP warns but does not block; prose freedom wins until remote agents demand strictness.
- Nunjucks remains for `.njk`. Two template engines coexist during migration — the legacy one frozen, not extended.

## Open Questions

- Should `loops` matches carry the param interface inline, or is the charter's `<params>` block sufficient for discovery?
- Variant exhaustiveness for free-string params (handoff's `lens`): warn on unresolvable includes only, or also on values outside a known preset set?
- Multi-root shadowing under a parsed model: first root wins as today, but should the LSP surface shadowed duplicates from later roots?
- Hook registry shape and trust boundary — what a custom function may read and write inside the engine.
- Remote root fetch semantics and failure handling for commissions that spawn remotely.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar: step, cycle, condition semantics and nesting bounds
- `.agents/skills/qtm/references/inline.md` — the cockpit: grammar lookup loaded on every flight
- `.agents/skills/qtm/references/step.md` — the run-one-step discipline
- `apps/loop/src/tools/loop/leap.ts` — candidate resolution, render, cmds and probes resolvers
- `apps/loop/src/tools/loop/entries.ts` — roots, extension precedence, path-to-leap inversion
- `apps/loop/src/tools/loop/loops.ts` — BM25 search, frontmatter as index gate
- `apps/loop/src/tools/loop/schemas.ts` — the leap call contract
- `apps/loop/src/core/markdown.ts` — frontmatter and section splitting
- `apps/loop/src/core/datafile.ts` — sidecar resolution, TOML over YAML
- `.agents/quantm/workflows/okf/compiler/` — the translated workflow
- `.agents/quantm/workflows/okf/distill/charter.njk` — hand-rolled param validation, whole-charter branching
- `.agents/quantm/workflows/lean/code/steps/one-test.md` — whole-body param branching
- `.agents/quantm/workflows/lean/handoff/steps/presets.njk` — dynamic include with fallback prose
- `examples/02-language-design/` — the worked example
