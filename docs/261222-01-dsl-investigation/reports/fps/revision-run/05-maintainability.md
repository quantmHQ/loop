---
title: Maintainability — the grammar's carrier
description: First-principles diagnosis of the workflow template scatter; a proposal for one parseable routine document.
---

# Maintainability: the grammar's carrier

## Verdict

The control grammar is not the maintenance problem. `step`, `cycle`, and `condition` are a sound protocol for an agent-flown loop: three constructs, charter-language guards, no evaluator, failure modes answered by levers. The grammar should survive any rework of the system around it.

The problem is the carrier. The grammar travels as opaque text inside Nunjucks templates; its addressing rides on filename conventions; and every concern that grew around it — step-scoped commands, probes, presets, params — landed in its own file format with its own resolution rule. One routine in the corpus is twelve files across four formats. The engine that serves all of it parses none of it: it renders, strips frontmatter, and returns text.

The numbers settle the template-engine question. Across the 2596-line corpus, Nunjucks usage totals 24 conditionals, 4 includes, 3 sets, and five distinct variable names (`okf`, `adrs`, `lens`, `kind`, `mode`). There are zero `{% for %}`, zero `extends`, zero blocks, macros, or filters. The inheritance capability that motivated Nunjucks is realized as four include statements. The system pays for a general-purpose template language and uses substitution, equality branches, and fragment inclusion.

Proposed: one parseable routine document per routine, on the `.qtm` extension the engine already reserves and prefers. YAML frontmatter carries the machine contract (params, commands, probes, commissions). A markdown body carries agent prose in conventional sections. One fenced XML block carries the grammar skeleton, unchanged. Step bodies live as named sections of the same file. The engine parses what it serves; just-in-time delivery, hover-render, step search, and param advertisement all fall out of that single decision.

## Sources and method

Read in full: the control grammar spec; the live workflow corpus under `.agents/quantm/workflows/`; the engine's MCP surface under `apps/loop/src/tools/loop/`; the compilation core under `apps/loop/src/core/`; the run-one-step reference; the minimal grammar reference the engine loads.

The corpus was audited with frequency counts over XML tag names, Nunjucks tags, and substituted variables. No engine code was written; this report is design, not implementation.

## First principles: what a routine is

Strip the history and a workflow in this system is seven concerns. Each has a consumer, a failure mode, and a demand on whatever format carries it.

| Concern           | What it is                                   | Primary consumer               | If it goes wrong                      |
| ----------------- | -------------------------------------------- | ------------------------------ | ------------------------------------- |
| Contract          | identity, forbidden, mission                 | agent, at charter leap         | improvised behavior, scope creep      |
| Control skeleton  | sequence, selection, repetition, termination | agent, interpreting the flow   | skipped work, drift, spin             |
| Step instructions | the body flown at each step                  | agent, at step leap            | over-fetch, gamification, peek-ahead  |
| Attachments       | commands, probes                             | engine resolves, agent invokes | wrong invocation, missing tooling     |
| Variants          | the params one routine renders under         | engine validates, agent passes | silent empty renders, prose contracts |
| Reuse             | fragments shared across routines             | engine expands                 | copy drift, broken private reaches    |
| Addressing        | family, routine, step name                   | every caller                   | not_found, wrong loop, blind search   |

Three readers touch these concerns. The author — mostly the `core/workflow` loop, an LLM — writes the whole routine in one pass. The maintainer — human or agent — edits locally: a step's node, its body, its commands, its param needs must be visible in one view. The tool builder — engine, language server, future designer — needs every concern except prose to be machine-readable.

The delivery invariant that rules them all: just-in-time. The charter may show the map, but step bodies must not travel with it. Any format that colocalates bodies with the charter must be strippable by machine. Today that is enforced by file placement — bodies live in separate files, so the charter render cannot leak them. That is the one thing the current carrier does structurally right, and it survives only because nobody has to parse anything to achieve it.

## Audit: what the corpus carries today

### The templating footprint

Every Nunjucks feature used anywhere in 15 routines across 4 families:

| Mechanism                           | Count | Where it actually appears                               |
| ----------------------------------- | ----- | ------------------------------------------------------- |
| `{% if %}` / `{% endif %}`          | 17    | param-equality branches: `kind`, `mode`, `lens`         |
| `{% else %}`                        | 15    | default branches of the same tests                      |
| `{% elif %}` / `{% elseif %}`       | 6     | `okf/distill`, `lean/code` one-test, `core/workflow`    |
| `{% include %}`                     | 4     | `_os/interpreter.njk`, `lean/handoff/_loader.njk` chain |
| `{% set %}`                         | 3     | dynamic include paths for presets                       |
| `{{ okf }}` / `{{ adrs }}`          | 37    | engine facts, path substitution                         |
| `{{ lens }}` + 1 inline conditional | 3     | the only real param ever substituted                    |

The corpus needs substitution, equality branches, and fragment inclusion. It does not need loops, inheritance, macros, or filters — none appear. The one sophisticated construct in use, a dynamically computed include path for presets, exists only because the format has no way to say "this content depends on a param".

### The format inventory

| Concern                 | Carrier today                                    | Lives in           | Engine sees it?              |
| ----------------------- | ------------------------------------------------ | ------------------ | ---------------------------- |
| Contract                | XML markers or `##` sections, per-routine choice | charter body       | no — rendered as prose       |
| Control skeleton        | `<workflow>` XML inside the charter              | charter body       | no — opaque text             |
| Step instructions       | `steps/<name>.md` or `.njk`                      | separate files     | as templates, unindexed      |
| Commands                | `cmds.toml` / `.yaml`, `[step]` tables           | sidecar file       | yes — cmds resolver          |
| Command implementations | `_cmds/*.py`                                     | workflow directory | no — path strings only       |
| Probes                  | `probes.yaml` / `.toml`                          | sidecar file       | yes — probes resolver        |
| Presets                 | `presets/*.njk` + `_loader.njk`                  | workflow directory | as templates, unindexed      |
| Params                  | prose contracts, hand-written guards             | everywhere         | merged blind into the render |
| Identity                | directory names, filename conventions            | filesystem         | yes — entries scan           |
| Kind                    | flat-string frontmatter                          | charter            | yes — kind lookup            |

The scatter, counted: 15 routines; 2 charter section styles plus 1 mixed and 1 prose-only; 2 step extensions; 3 sidecar kinds; 1 script directory with a 520-line Python linter, its test, and an untracked `__pycache__` sitting in the live tree; 1 preset library with a loader chain. The XML tag census counts 60+ distinct tag names, of which exactly six belong to the grammar (`workflow`, `step`, `cycle`, `condition`, `when`, `default`). The rest — `forbidden`, `mission`, `rung`, `frame`, `checklist`, `expectations`, `objectives` — are content markers the engine never reads and no two routines use identically.

## Where the maintainability went

### Two branching systems in one file

The charter carries two control languages with different semantics at different times. Nunjucks branches at render time on params; the grammar branches at flight time on charter-language guards. `okf/distill/charter.njk` is the canonical wound: `{% if mode == 'fix' %}` selects one entire `<workflow>` block, `{% elif lens != 'domain' ... %}` renders a hand-written param error, and inside the selected block `<condition guard=...>` does runtime selection. A reader must hold both systems, both timescales, and their interaction to know what any line does. A tool cannot.

### Structure the engine cannot see

`leap` renders a template, strips frontmatter, and returns text. Nothing in `tools/loop` or `core` parses the grammar — the imports are filesystem, path, zod, nunjucks, toml, and yaml. The consequences compound:

- Step bodies are addressed by filename convention. `<step name="compile" order="2"/>` resolves only if `steps/compile.njk` exists, and the mismatch surfaces at flight time as `not_found` — after the loop was entered.
- `loops` indexes only pages with frontmatter, and step pages carry none by rule. The searchable surface is the 15 charters. A step is discoverable only by reading its charter; the discipline document (`step.md`, three lines: leap the charter, leap the step, run one step, stop) is the human-written shim for a missing engine capability.
- Guards, `until`, `carry`, and `overflow` statements — the load-bearing prose of every cycle — are attributes inside text. No lint can check that a `resume` names a real internal step, because nothing knows what the internal steps are.
- The visual designer on the roadmap has nothing to consume. A flowchart needs a graph; the engine has prose.

### The param contract in prose

`leap` accepts `params` as an unstructured record and merges it into the render context. What a routine needs is declared nowhere. The corpus compensates by hand at every consumption site:

| Site                          | Hand-written guard                                                        |
| ----------------------------- | ------------------------------------------------------------------------- |
| `okf/distill/charter.njk`     | `lens != 'domain' and lens != 'concept'` → "This charter requires a lens" |
| `okf/distill/steps/draft.njk` | same test, own error message, duplicated                                  |
| `lean/code/steps/one-test.md` | three-way `kind` branch with a default error objective                    |
| `core/workflow/charter.njk`   | `kind` else-branch rendering "Re-leap with `params: { kind: ... }`"       |

The renderer runs Nunjucks with defaults, so an undeclared or typo'd variable substitutes as an empty string, not an error. Every guard above is defense against the format's own silence. The revision's third problem — the engine is blind to available params — is not a missing feature; it is the daily tax of this one.

### The private reach across routines

`lean/code/steps/handoff.njk` sets a lens and includes `workflows/lean/handoff/_loader.njk`, which computes a path and includes `presets/<lens>.njk`. One routine reaches into another's private fragments by absolute template path. When that path breaks, Nunjucks raises "template not found", which `leap` classifies as a miss and reports as `not_found` with a did-you-mean computed for the outer charter entry — a suggestion for the wrong thing, pointing away from the actual break.

### The spec's double life

The grammar spec lives in `docs/261210-01-control-grammer/01-spec.md` and, near-verbatim, again as `core/workflow/steps/spec.njk`, because the authoring loop must serve the spec just-in-time to the LLM writing a new routine. The two copies have already drifted in comments. The grammar definition is duplicated into the corpus with no sync check.

### The one-routine file fan-out

To reason about `okf/lint`'s `net-state` step a maintainer opens: the charter (flow), `steps/net-state.njk` (body), `cmds.toml` (the command), and `_cmds/mechanical.py` (what the command runs). Four files, three formats, one step. This is the revision's DX complaint — "making sense of a step means opening another file" — at its regular size.

## Reconstruction requirements

Derived from the revision constraints, the corpus audit, and the delivery invariant:

| #   | Requirement                                                                                                                                           | Source                                                                                |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| R1  | One artifact per routine; a step's node, body, commands, and params in one view                                                                       | the DX complaint, the maintainer reader                                               |
| R2  | Just-in-time delivery preserved exactly: one leap, one page; bodies hidden until their step flies                                                     | the engine's USP                                                                      |
| R3  | The grammar unchanged: three constructs, their levers, charter-language guards, no evaluator — the engine parses structure, never evaluates semantics | the spec's design center                                                              |
| R4  | Params declared, validated, and advertised; no silent empty renders                                                                                   | the params-blindness problem                                                          |
| R5  | LLM-authorable in one pass; markdown and XML delimiters preferred                                                                                     | "most workflows will be designed by LLMs themselves"                                  |
| R6  | Machine-parseable end to end, so a language server can serve it                                                                                       | the LSP wish                                                                          |
| R7  | The flow maps losslessly to a graph and back                                                                                                          | the visual designer roadmap                                                           |
| R8  | Rendered output is markdown the agent reads well; the renderer is the single source of prompts                                                        | "as long as the DSL can output to a prompt, its form does not matter to the consumer" |
| R9  | Incremental migration; the corpus keeps flying during conversion                                                                                      | 15 live routines                                                                      |
| R10 | A declared extension surface for hooks and remote agents                                                                                              | the roadmap                                                                           |

Nunjucks fails R1 (structure scattered across files), R4 (no declarations), R6 (a template engine is not a structure parser), and R7 (the grammar is opaque text). YAML or TOML alone would satisfy R6 but destroy R8 — prose and charter-language statements do not survive being data. The middle ground is a document that is markdown where the consumer is an agent, data where the consumer is the engine, and XML exactly where the grammar already lives.

## Proposed: the routine document

Proposed: a single file per routine at `.agents/quantm/workflows/<family>/<routine>.qtm`. The engine's extension table already ranks `.qtm` first; the format claims the reserved slot. The path stays the identity — `okf/compiler.qtm` is `leap({ name: 'okf', routine: 'compiler' })` — so addressing changes not at all.

The document has three zones and five mechanisms:

| Zone        | Content                                                                                           | Consumer |
| ----------- | ------------------------------------------------------------------------------------------------- | -------- |
| frontmatter | the machine contract: description, kind, params, commands, probes, commissions                    | engine   |
| body        | markdown prose in conventional sections; `## step <name>` sections; `::: when` variant containers | agent    |
| flow        | one fenced XML block: the grammar skeleton, verbatim from the spec                                | agent    |

### The machine contract (frontmatter)

Real YAML, structured, replacing the flat-string parser. Fields:

```yaml
---
description: Distills one record into domain or concept pages, by lens.
kind: agent # omit for default; `inline` opts out, as today
params:
  lens:
    values: [domain, concept]
    required: true
    about: the slice this distiller writes
  mode:
    values: [distill, fix]
    default: distill
commands:
  net-state:
    lint:
      command: python3
      filename: mechanical.py
      args: ['--wiki', '{okf}', '--changed']
probes:
  hello-world: write a hello world program
commissions: [okf/classify, okf/distill, okf/specs, okf/lint]
---
```

`commands` keys are step names; values take today's two forms — a string, or the `command`/`filename`/`args` table with `filename` resolving against the routine's `_cmds/`. The output contract is unchanged: the cmds resolver's `name: command` lines, `{okf}`/`{adrs}` substitution included. `probes` is the probes map verbatim. `commissions` names the routines this one spawns; it is the declaration of what today is prose like "Commission `okf/classify on <folder>`", and it is what the designer draws as edges and the engine validates as entries.

### The prose body

Conventional sections, in the order the authoring loop already teaches: `## identity`, `## forbidden`, `## mission`, then free sections as execution needs. The H2 level is the document's address space; deeper structure inside a section uses H3 and below. Content is markdown. An author may still wrap a list in a named XML marker — the corpus does, agents read it well — but markers are prose from the format's point of view: never parsed, never validated, never given engine meaning. That is the answer to "the XML delimiters are arbitrary": the grammar keeps its six tags; everything else is free.

The charter sections the corpus marks inconsistently — XML tags in nine routines, `##` headings in five, prose in one — collapse to one convention.

### The flow skeleton

One section, `## flow`, holding one fenced ` ```xml ` block. Inside the fence: the grammar exactly as specified — `step`, `cycle`, `condition` with their levers, `when`/`default` children, nesting rules. Two constraints the fence adds:

- Content only where the spec already puts it: the bodies of `inline="true"` steps. Dynamic steps are self-closing; their bodies live in step sections.
- Nothing but grammar elements. No authoring markers, no templating.

The fence gives editors an embedded XML region — highlighting, bracket matching, and eventually the LSP's grammar diagnostics, for free. The grammar spec, its failure-mode tables, and the runtime reference (`inline.md`) carry over without edits.

### Step sections

Each dynamic step gets one `## step <name>` section, named exactly as its node in the flow. The section is everything until the next H2. Its content is the step instruction — prose, checklists, code blocks — with inner structure at H3 and below. The rule is bidirectional and load-checked: every self-closing `<step name="X">` has exactly one `## step X`; an inline step has none.

### Variant content and substitution

Three mechanisms replace all Nunjucks usage in the corpus:

- `{{ name }}` substitutes a declared param or an engine fact (`okf`, `adrs`). No other name may appear; the parse rejects it.
- `::: when param = value` opens a variant container; a following `::: when` or `::: else` starts the next branch; a lone `:::` closes the group. Equality and else only — the entire corpus is covered, negation is the else branch, and the check is trivially lintable against the param's `values`.
- `{{> fragment }}` includes a named shared fragment at the position it stands, replacing the `_os` include and the preset loader chains. Presets become `::: when lens = changelog` blocks inside the step that needs them.

Selection time stays explicit and split, which repairs the two-branching-systems confusion: `when` is bake-time, engine-evaluated, param equality only; `guard` is flight-time, agent-judged, charter language. Two constructs, two names, two semantics — visible on the page.

### Render semantics

| Leap call                       | Rendered output                                                                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `leap({ name, routine })`       | body with when-branches resolved and fragments expanded; the flow XML in place, fence markers stripped; every `## step` section removed; frontmatter removed |
| `leap({ name, routine, step })` | that one step section's content, heading stripped, substitutions applied                                                                                     |
| `leap({ cmds: { ..., step } })` | the frontmatter command lines for that step, today's output format                                                                                           |
| `leap({ probes: { ... } })`     | the frontmatter probe lines, today's output format                                                                                                           |

Just-in-time delivery is preserved by construction: the charter render deletes step sections before delivery, exactly as file placement deletes them today. The boundary moves from the file system to the parser — the same guarantee, now checkable. A step leap remains one page; the charter-first discipline (`step.md`) remains the flight protocol; nothing about delivery changes for the agent.

### Load-time validation

The parse gives the lint surface the corpus has never had:

| Rule                                                                                                                               | Failure it kills                                      |
| ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| every self-closing step has exactly one matching section; inline steps have none                                                   | rename drift, orphan pages                            |
| `{{ name }}` and `::: when name =` reference declared params or facts                                                              | the silent empty substitution                         |
| `when` values are in the param's `values`                                                                                          | typo'd branches that never render                     |
| flow obeys the spec: no cycle within a cycle, condition forms unmixed, `order` present and unique among siblings, kebab-case names | grammar violations at authoring time, not flight time |
| `{{> fragment }}` and `commissions` entries resolve                                                                                | broken private reaches, phantom commissions           |
| at leap: required params present, unknown params rejected                                                                          | the hand-written guard blocks, deleted                |

## The three named problems, resolved

### Step lookup and single-step runs

The parse makes steps indexable: `loops` gains the step sections — routine, step name, and body text as the source, the step leap as the match's call. A search for "mechanical lint" returns the `net-state` step of `okf/lint`, not only its charter. A single step then runs outside a workflow the same way it runs inside one: a step leap with the routine resolved, now meaningful because the param contract travels with the result. `step.md` shrinks from a discipline shim to what it should be — the flight protocol for one leap at a time.

### Params the engine can see

Declared in frontmatter, validated at parse and at leap, advertised at search and hover. The four hand-written guard blocks in the corpus are deleted; the engine's failure message renders the param contract (`lens: one of domain, concept — the slice this distiller writes`), which is strictly more information than the prose guards ever carried. Optional params — the revision's exact complaint — become visible: `values` plus `default` plus `about` is the whole story, in data.

### The hover-render DX

The renderer is a library call the language server reuses. Hover on `<step name="compile" order="2"/>` renders `## step compile` with the current facts and the routine's default params — the same text the agent will receive, which is the definition of WYSIWYG for prompt design. Hover on `{{ lens }}` shows the declaration. Diagnostics are the validation table above. The DX complaint — making sense of a step means opening another file — is answered by making the step, its node, and its render one view over one file.

## The future surfaces

The language server is the parse plus the renderer-as-library: symbols for sections, steps, and params; hover renders; diagnostics; quick-fixes for the mechanical rules (rename a step and its section together).

The visual designer consumes the same graph the grammar already is: steps as nodes, `order` as sequence edges, conditions as branch nodes, cycles as grouped loops with `limit` and `overflow` as properties. Round-trip is the fence: the designer regenerates the XML block in place; prose sections and frontmatter are untouched panes.

Hooks land in the frontmatter — a command table with a lifecycle point (`at: pre-flight`, `at: post-step`) is a declaration the engine already knows how to resolve, and the LSP already knows how to check. Remote agents land in `commissions` — an entry with a target instead of a local routine name. Both are extensions of the declared contract, not new file kinds; that is R10 answered by construction.

## Keep, drop, defer

| Decision | Item                                                                                                                                                                                                                                      |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| keep     | the grammar — constructs, levers, both condition forms, no-evaluator; JIT one-leap-one-page; charter-first flight protocol; engine facts; family/routine path addressing; commands and probes output contracts; the authoring loop itself |
| drop     | Nunjucks as carrier (98% unused); XML content markers as a convention (free prose now); `cmds.toml`/`probes.yaml` sidecars; `presets/` + `_loader.njk` chains; hand-written param guards; the flat-string frontmatter parser              |
| defer    | template loops (zero corpus use); expressions beyond param equality; parameterized fragments; remote wire formats; hook lifecycle vocabulary                                                                                              |

The dropped inheritance story deserves the honest close: the corpus's reuse needs are shared runtime fragments and param-selected presets, both covered by `{{> fragment }}` and `::: when`. Full template inheritance — `extends`, block override — is unused, and its cost is the root diagnosis: a second language interleaved with the grammar. YAML and TOML were rejected for lacking it; the routine document keeps what Nunjucks was actually doing and drops what it was charging.

## Migration

1. Engine gains the `.qtm` parse (frontmatter, sections, fence, validation). The extension table already prefers `.qtm`; `.md`/`.njk` keep resolving — both formats coexist, routine by routine.
2. Convert per routine, mechanically: the flow XML moves verbatim into the fence; charter sections rehead (`<mission>` → `## mission`); step files concatenate as `## step <name>` sections, inner H2s demoted to H3; `cmds.toml` and `probes.yaml` map to frontmatter; presets and loaders become `when` containers; param guards are deleted in favor of the engine's contract failure.
   Per-routine difficulty, audited against the corpus:

   | Routine                                               | Mechanical | The one thing it carries                                                                                                                                     |
   | ----------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
   | `okf/classify`, `okf/indexer`, `okf/specs`            | yes        | XML sections rehead; steps concatenate                                                                                                                       |
   | `okf/compiler`                                        | yes        | the settle cycle and both condition forms, verbatim into the fence                                                                                           |
   | `okf/lint`                                            | mostly     | cmds and `_cmds/mechanical.py` move to frontmatter; `__pycache__` leaves the tree                                                                            |
   | `okf/distill`                                         | no         | the hardest: `mode` and `lens` become frontmatter params; the duplicated hand guards are deleted; the three-way charter branch splits into `when` containers |
   | `lean/bugfix`, `lean/pr`, `lean/merge`, `lean/commit` | yes        | charter-only or near-only; XML sections rehead                                                                                                               |
   | `lean/code`                                           | mostly     | cmds and probes move to frontmatter; the cross-include into the handoff presets becomes a `when` on `lens`                                                   |
   | `lean/handoff`                                        | no         | `presets/` and `_loader.njk` collapse into `when lens = changelog` and `when lens = diagnosis` containers; the mixed H2 + XML section style resolves to H2   |
   | `core/eval`                                           | yes        | cmds move to frontmatter; the prose commands block in `evaluate.md` stays prose                                                                              |
   | `core/workflow`                                       | no         | `kind` becomes a param; the `_os` include becomes a fragment directive; the spec step's copy of the grammar is the sync problem below                        |
   | `lab`                                                 | yes        | its prose-only flow gains the fence it always should have had                                                                                                |

3. `core/workflow` retargets: the pages step writes one `.qtm`; its lint step gains the validation table; the spec step keeps serving the grammar just-in-time.
4. Collapse the spec's double life: one canonical text, the docs record as authority, the corpus copy verified against it by lint rather than trusted by proximity.
5. Corpus-wide rewrite is one loopback and one eval, human-sanctioned — the repo's own discipline; renders change shape slightly (headings, stripped fences), and the eval is where agent-side regressions would surface.

## Risks and open questions

- Parser strictness against LLM authoring drift. Proposed posture: diagnostics-first, hard-fail only on delivery blockers (missing step section, undeclared name, missing required param).
- Single-file size. The largest routine lands near 400 lines — comfortable. The escape for a routine that outgrows the file is splitting variants into their own routines, not reintroducing external step pages.
- Two notations remain on the page — markdown and the fenced XML. Contained by the skeleton-only rule; the fence marks the boundary visibly.
- Equality-only `when` is a ceiling, not a floor. If a future routine needs a computed template, the format has no story — deliberately. Add the construct when a real workflow demands it.
- The engine takes on a real parser (frontmatter, sections, XML). Implementation cost is unscoped here; this report is the design.
- The fragment namespace spans roots with existing precedence. Name collisions across `_os` and project fragments need one resolution rule before the first project-authored fragment.

## Worked example

`examples/05-maintainability/` carries `okf/compiler` in the proposed format and its renders:

| File                      | What it is                                                              |
| ------------------------- | ----------------------------------------------------------------------- |
| `compiler.qtm`            | the whole routine — contract, flow, and all six step bodies in one file |
| `renders/charter.md`      | the output of `leap({ name: 'okf', routine: 'compiler' })`              |
| `renders/step-compile.md` | the output of the `compile` step leap                                   |
| `renders/step-index.md`   | the output of the `index` step leap, `{{ okf }}` substituted            |

What to verify against the sources: the flow XML is verbatim from `okf/compiler/charter.njk`; the step bodies are verbatim from `steps/*.njk`; the charter render contains no step body (JIT preserved); `okf/compiler` has no params, commands, or probes, so its frontmatter shows only description and commissions — the distill and lint snippets above carry those illustrations.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar spec
- `.agents/quantm/workflows/` — the live corpus: `okf/`, `lean/`, `core/`, `lab/`
- `apps/loop/src/tools/loop/` — `entries.ts`, `leap.ts`, `loops.ts`, `schemas.ts`, `kind.ts`
- `apps/loop/src/core/` — `prompts.ts`, `renderer.ts`, `datafile.ts`, `markdown.ts`, `ranker.ts`
- `apps/loop/src/prompts/skills/qtm/references/step.md` — the run-one-step reference
- `.agents/skills/qtm/references/inline.md` — the minimal grammar reference the engine loads
