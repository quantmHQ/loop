---
title: DSL Investigation — Prompt Engineering & Token Economics
description: Prices the live prompt pipeline and proposes the qtm page format, a compiled middle ground between Nunjucks templates and data files.
---

## Lens

One question owns this report: what does a workflow file cost the model that flies it, and what format keeps that cost low?

The answer has two halves. Prompt engineering is the design of the delivered text: delimiters, anchors, contracts, and the grammar reference that teaches them. Token economics is the accounting of that text across a run: fixed layers, paged layers, round-trips, and failure surcharges.

The format proposed here follows from the accounting, not from syntax taste. Every construct in it pays rent as either a delivered-token saving, a round-trip saving, a failure prevented, or an authoring capability priced at zero runtime tokens.

## Evidence Base

Everything this report claims about the current format is measured, cited from the control grammar spec, or labeled `Proposed:` / `Hypothesis:`. Token counts are bytes/4 estimates, ±15%. No second-perspective agent was launched: this session exposes no agent-spawning tool, so cross-checking came from measurement instead.

Corpus shape, measured across `.agents/quantm/workflows/`:

| Measure                 | Value                                                          |
| ----------------------- | -------------------------------------------------------------- |
| Live workflow files     | 84 (54 `.njk`, 23 `.md`, 3 `.toml`, 1 `.yaml`, 2 `.py`)        |
| Charters                | 16                                                             |
| Step files              | 59                                                             |
| cmds / probes datafiles | 4 (plus one `_cmds/` script dir in `okf/lint`, 24KB of Python) |
| `.qtm` files            | 0                                                              |
| Steps per workflow      | 0 to 10 (lean/code 10, okf/lint 8, compiler/distill 6)         |

Template feature census across the live corpus:

| Nunjucks feature            | Files using it | Evidence                                                                                    |
| --------------------------- | -------------- | ------------------------------------------------------------------------------------------- |
| `extends` (inheritance)     | 0              | grep over all 84 files                                                                      |
| `macro` / `for` / `filter`  | 0              | same                                                                                        |
| `include`                   | 6              | `core/workflow/charter.njk` includes `_os/interpreter.njk`; lean/handoff loader and presets |
| `{% if %}` / `{% elseif %}` | 12             | param variants on `lens`, `mode`, `kind`                                                    |
| `{% set %}`                 | 4              | threading constants into includes                                                           |
| `{{ }}` substitution        | 3 output vars  | `okf` ×32, `adrs` ×5, `lens` ×2; `kind` and `mode` appear only inside tag expressions       |

Marker census, from closing tags across the corpus: 25+ distinct marker names. Only six belong to the spec'd control grammar (`step`, `condition`, `cycle`, `when`, `default`, `workflow`). The rest is folk vocabulary: `forbidden` ×15, `objective` ×8, `frame` ×7, `rung` ×7, `mission` ×6, `checklist` ×4, `exit` ×4, `identity` ×3, `tone` ×1, `rows` ×1, and more. `mission` appears in 6 of 16 charters.

The okf/compiler run, priced:

| Layer             | File                                      | Bytes | ~Tokens | Delivered                         |
| ----------------- | ----------------------------------------- | ----- | ------- | --------------------------------- |
| Grammar reference | `.agents/skills/qtm/references/inline.md` | 4042  | 1010    | once per flywheel session         |
| Resident map      | `okf/compiler/charter.njk`                | 2957  | 739     | once per run, attended every turn |
| Paged instruction | `steps/compile.njk`                       | 1942  | 486     | at step 2                         |
| Paged instruction | `steps/reroute.njk`                       | 1101  | 275     | at step 3                         |
| Paged instruction | `steps/index.njk`                         | 1572  | 393     | at step 6                         |
| Paged instruction | `steps/curator.njk`                       | 648   | 162     | at step 7                         |
| Paged instruction | `steps/log.njk`                           | 490   | 123     | at step 8                         |
| Paged instruction | `steps/report.njk`                        | 586   | 147     | at step 9                         |

Reference: `docs/261210-01-control-grammer/01-spec.md` for the grammar; `apps/loop/src/tools/loop/` and `apps/loop/src/core/` for engine behavior; the full source list is in `References`.

## The Run as a Memory Hierarchy

A workflow run is a program executed by a model whose only memory is the context window. Instructions are not addressable; they are executable only while resident in context. The engine is a pager: it copies instruction pages into context just-in-time and never before.

Three layers with different lifetimes:

| Layer                           | Analogy           | Lifetime                                  | Cost shape               |
| ------------------------------- | ----------------- | ----------------------------------------- | ------------------------ |
| Grammar reference (`inline.md`) | firmware          | one session, amortized over runs          | flat, once               |
| Charter                         | resident set      | whole run, read at every control decision | size × turns             |
| Step page                       | paged instruction | fetched at its step, resident after       | size × turns-after-fetch |

The charter must stay resident because the model evaluates guards from it: `condition` guards, `until` closures, and `overflow` decisions are charter-language statements the model checks at every boundary. The map is the control flow; the pages are the work.

Step bodies invert the lifetime. A body is read once, at its step; after execution its remaining value is zero because its effects live in the conversation and the artifacts. Its bytes stay resident anyway — dead weight the run pays until compaction. Just-in-time delivery aligns delivery with lifetime, which is the engine's core economy.

Two substitution systems already coexist, and the border between them is a prompt-engineering decision:

- Engine-time: `{{ okf }}`, `{{ adrs }}`, and runtime `params` substituted by nunjucks at render.
- Agent-time: prose slots like `<folder>` and `<page path>` that the model substitutes from conversation.

Rule worth adopting: everything the engine can bind, it should bind. A rendered value is one less thing the model must track across turns; a slot is a standing liability in the resident set.

Round-trips are the third cost the pager controls. Every `leap` is a tool call; the provider re-prefills the whole context each call. A leap that returns an error moves no instruction — a pure surcharge. The format's job: keep instructions paged, the map small, and every round-trip that happens one that moves instructions.

## The Cost Model

Four ledgers, kept separate:

- Prefill: each call after a page lands re-reads it. A page fetched with T calls remaining has a prefill footprint of tokens × T. Prompt caching converts this to cache-read price; it never removes it.
- Attention: long-context degradation. A late-run instruction is read against a longer prefix; recall of early instructions decays. Hypothesis, not measurement: the envelope and anchors below are priced against this term.
- Failures: a guessed param, a silent blank, a typo'd commission, a skipped step — each costs at least a wasted round-trip, at worst a run. A run that fails at step 8 of 9 pays the full prefill of eight steps for zero output.
- Authoring: source tokens. A different currency; free at runtime, paid in maintenance. The scatter of five syntaxes across one workflow is an authoring cost, not a delivered cost.

The dominant runtime term is the resident layer × turns. The reference and the charter are attended by every call of every run in the session; step pages are attended only after their fetch. So savings rank: fixed layer first, map second, page bodies last. Failure surcharges outrank all three when they fire.

## Pricing the Current Format

### The Fixed Layer

`inline.md` is ~1010 tokens, loaded per flywheel session. Decomposition, estimated from its sections: roughly a quarter teaches the control grammar (the cockpit block), roughly two-thirds documents the engine's tools and protocols (`weapons`, `when-it-breaks`, `report`), the rest is persona. The DSL can compress the grammar quarter; it cannot and should not touch the tools documentation. Expected saving: 100–200 tokens per session.

That number is small, and honesty about it matters: the format's value is not primarily raw delivered-token reduction. It is failure elimination and authoring capability, both priced below.

### The Resident Map

The charter is delivered whole at leap 1: role prose, mission, forbidden, and the complete `<workflow>` skeleton including every inline body. For okf/compiler that is 2957 bytes (~739 tokens). Roughly 2350 bytes are the workflow block: about 1000 bytes of inline step bodies and about 1300 bytes of skeleton structure — attribute noise (`name="..." order="..."`), tag open/close pairs, and two condition forms distinguished only by attribute presence, wrapping a nine-node graph.

The skeleton is the right design — the map must be resident — but its delivered form is the author's source form. Attribute noise, two condition forms distinguished only by attribute presence, and per-family marker vocabulary all ship to the model as-written. The reference must then teach flying metaphors to carry a shape that varies by author.

### The Paged Instructions

Step pages are delivered bare: `leap` returns `meta(text).body`, the rendered body with frontmatter stripped. No step name, no workflow name, no position, no param recap. The model's knowledge of where it is comes from conversation history alone — the first thing long-context decay erodes.

cmds cost a round-trip: a separate `leap` with the `cmds` form, fetched only when the step's prose tells the agent to ask. okf/compiler has no cmds; okf/lint does. Each cmds-using step pays one extra call.

### The Scatter Tax

One okf/compiler workflow spans 7 files in 3 syntaxes: markdown prose, XML markers with embedded charter-language attributes, and nunjucks expressions. Corpus-wide the count is 6+: markdown, XML markers, njk expressions, TOML datafiles, YAML datafiles, and Python scripts under `_cmds/`.

The scatter is an authoring cost, but it has a runtime shadow: every syntax boundary is a place a convention can drift, and drifted conventions are delivered as-is. The marker census above is the measured drift — 25+ marker names, 6 of them spec'd.

### The Param Tax

The engine passes `params` into the render context (`njk.render(hit.file, { ...facts, ...params })` in `leap.ts`), but nothing declares them. The plumbing exists; the contract does not. Three consequences, all measured:

- Silent blanks: nunjucks renders an undefined variable as an empty string, and `renderer.ts` sets only `autoescape` — no `throwOnUndefined`. A leap missing a param delivers a sentence with a hole. No error, no marker, a quietly degraded instruction. The spec's own rule for instructions — missing instructions fail loudly rather than falling back — is not extended to template variables.
- Hand-rolled guards: okf/distill authors write their own param validation, `{% if lens != 'domain' and lens != 'concept' %}This step requires the lens param. Reload with...{% else %}...` in at least five files (charter, audit, draft, filter, output). Authoring burden repeated per file, and the guard fires only after a wasted round-trip.
- Blindness: the engine cannot enumerate a workflow's params, cannot validate a leap call against them, cannot show them to a language server, and cannot answer "what does this workflow take." The only teaching is one line in `inline.md`: pass params under the names the charter asks for.

### The Invisibility Tax

`loops` indexes only files with frontmatter; bare files — steps — are never indexed, by design. A step cannot be found by search. `leap` with `name` and `step` renders any step standalone, but the delivered page carries no context contract: no params it needs, no position, no commands. The only support for running one step outside a workflow is the discipline in `step.md` — leap the charter, leap the step, run one step, stop — written for the agent, invisible to the tooling.

### The Inheritance That Never Was

Nunjucks was chosen for its inheritance. `extends` appears in zero live files. What the corpus actually composes with is the decidable fragment: substitution of three variables, param-keyed variants, static includes, and one hand-built param-keyed include (lean/handoff's `_loader` + `presets` pair, driven by `{% set %}` and a computed include path).

The middle ground the investigation is looking for already exists in the corpus as practiced behavior. A format that formalizes exactly this fragment — and rejects the rest — is sufficient for every live workflow and small enough to be served by tooling.

## What the Consumer Needs

The revision's constraint: the consumer is indifferent to the source form as long as the DSL outputs to a prompt. LLMs parse markdown and XML delimiters best. So all format freedom goes to the author and the tooling; all discipline goes to the rendered form.

The rendered form's requirements:

- Collision-free delimiters: tags must not collide with prose or code fences. XML-style tags qualify.
- One shape per construct: the model should meet exactly one delivered form of a condition, a cycle, a step — not two authoring forms distinguished by attribute presence.
- Position anchors: every delivered page names its workflow, its step, and its position. Today's bare pages rely on conversation history.
- Explicit contracts: params named, commands attached, requirements visible on the page.
- No future leakage: page bodies stay behind leaps. The map is visible; the territory is paged.

Standardized markers are learned-once vocabulary: the reference teaches the tag set once per session, and every workflow stops re-inventing its own delimiters. The saving is small in bytes; the reliability gain — the model meets the same shape every time — is the actual product.

## What the Author Needs

Most workflows will be designed by LLMs. The corpus already runs this loop: `core/workflow` is an LLM workflow whose steps write charters and pages and lint them against the spec. An LLM author converges when the error space is bounded and the feedback is mechanical:

- Few valid shapes, lexically distinct. The two condition forms — guarding `condition` with `guard` attribute and direct children, selecting `condition` without `guard` and with `when`/`default` — are the spec's own "form confusion" failure mode. Distinct tags make the form self-evident and mechanically checkable.
- Validation at author time: nesting rules (no `cycle` inside `cycle`), form rules, name slug rules, reference resolution — all already specified, all mechanical, all currently unenforced until run time.
- Render preview without the engine: hover is the author's compiler check.

The human end-writer — the plumber automating a task — reads tags like HTML and fills attributes like form fields. Prose stays prose. No expressions to learn beyond `{{ var }}`.

The refine path constrains the format further: `core/workflow`'s refine mode requires untouched regions to stay byte-identical while corrections land. A format with hidden state — inherited layout, computed includes — breaks diff-based refine. Explicit tags and static references keep refine honest.

## What the Tooling Needs

- Language server: parse to a tree (fixed tag set), validate (the control grammar's nesting and form rules), go-to-definition and find-references on step names and include targets, and hover. Hover is the DX fix named in the revision: hovering a step inside the flow renders what the prompt becomes for that step. Hover is possible only when render is a pure function of (file, facts, params) — which is exactly the decidable fragment. Nunjucks with computed include paths cannot promise this.
- Visual designer: the skeleton is a graph. Steps are nodes, `order` is rank, conditions are labeled branches, cycles are loop regions, commissions are cross-workflow edges. Charter-language guards stay labels — there is no evaluator, by design; the designer displays, never evaluates. Round-tripping through the designer requires every property to be explicit text; includes are nodes, inherited layouts are not.
- Search: step files gain frontmatter and pass the index gate `loops` already applies. "Find the step that does X" becomes one query; the standalone step render (the hover render) is its context contract.
- Hooks: the cmds table — string or `{ command, filename, args }` with `_cmds/` path resolution and `{okf}`/`{adrs}` substitution — is already a proto-hook. Generalizing it to named, declared invocations keeps the resolution engine-side, which is what makes remote resolvable later: a name is an address; the engine decides where it resolves.

## Reconstruction: the qtm Format

`Proposed:` the format takes the name and extension the resolver already ranks first and no corpus file claims: `.qtm`. Charter stays `charter.qtm`, steps stay `steps/<name>.qtm`, in the same directories the resolver already walks.

### Design Rules

1. Structure is tags, prose is markdown, logic is none. The only template behavior is substitution and variant selection on declared params — the corpus's measured fragment.
2. Declare every param once. Free params (paths, names) render as visible slots when unbound; enum params (`lens: domain | concept`) fail the render loudly, naming valid values. Nothing ever renders as a blank.
3. Fixed core vocabulary, open rim. Engine-known tags: `mission`, `forbidden`, `params`, `workflow`, `cmds`, `probes` at charter level; `step`, `if`, `choose`, `when`, `default`, `cycle`, `commission`, `include` inside `workflow` and step files. Any other tag passes through verbatim as a plain marker — the folk vocabulary stays legal, it just gets no compiler semantics.
4. Lexical split of the condition forms: `<if guard="...">` for guarding, `<choose>` with `<when>`/`<default>` for selecting. Semantics unchanged from the spec.
5. The compiler emits the delivered form; the author never writes it. The rendered charter is a numbered plan; the rendered step page is an envelope plus body. Attribute noise and authoring variety compile away.
6. Envelopes: every delivered page opens with one line naming workflow, step, position, and bound params. Roughly 15–25 tokens; the cheapest insurance in the system against position drift.
7. Step descriptions live in the step file's frontmatter, written once. The charter plan shows them, search shows them, hover shows them. Single source.
8. cmds colocate with the step that uses them, in the step file. One fewer round-trip per cmds-using step; scripts stay on disk under `_cmds/`, only invocation lines ship.
9. Commissions are declared edges: `<commission name="okf/distill">` wrapping the commissioning prose. The tag compiles away — the model reads the prose, the tooling reads the edge, the compiler validates the target exists.
10. Includes are static or param-keyed tables, never computed paths. `<include ref="_os/interpreter"/>`; `<include by="lens" root="presets"/>` resolves to `presets/<lens>.qtm`. Inheritance is not replaced by anything — it was never used. Composition by include is the corpus's own pattern.

### The Charter File

```xml
---
description: Compiles one record folder into the wiki.
---

Lead prose: the role, as today.

<mission>…</mission>
<forbidden>…</forbidden>

<params>
- folder: the record folder path to compile
</params>

<workflow>
  <step name="classify" order="1" inline="true">…body ships with the map…</step>
  <step name="compile" order="2"/>
  <cycle name="settle" order="4" until="…" carry="…" resume="…" limit="3" overflow="…">
    <if guard="…" order="1">…</if>
    <choose order="2">
      <when guard="first round">…</when>
      <default>…</default>
    </choose>
  </cycle>
</workflow>
```

Frontmatter stays flat (title, description, kind) — the shape `loops` and `kind` already read. Structured declarations live in body tags because the flat frontmatter parser cannot hold them.

### Step Files

```xml
---
description: Project the classification, then spawn the specialists.
---

Prose body, unchanged in kind.

<commission name="okf/distill">…commissioning prose…</commission>

{{ okf }}/index.md — facts substitute at render.
{{ folder }} — declared params substitute at render.
<page path> — runtime-discovered values stay slots.
```

The border between engine-time and agent-time substitution becomes a rule: values known at kickoff are params, rendered by the engine; values discovered mid-run stay prose slots.

### The Rendered Forms

The charter render (leap 1) is lead prose, mission, forbidden, a params block showing bindings or asks, and the plan — a numbered runbook in one normalized shape:

```text
<charter workflow="okf/compiler" params="folder=…"/>

<plan>
1. classify — Commission `okf/classify on …` …
2. compile (page) — Project the classification, then spawn the specialists.
4. settle — cycle, limit 3
   until: … / carry: … / resume: … / overflow: …
   each round, in order: … one of, first match: …
9. report (page) — Report the compilation result.
</plan>
```

`(page)` marks a leap; inline bodies ship in the plan. The step render (leap N) is the envelope plus body:

```text
<step workflow="okf/compiler" name="compile" n="2 of 9" params="folder=…"/>

…body, params and facts substituted…
```

The grammar reference shrinks to a table: fly the plan in order; `(page)` means leap it; `only when` means guard; `one of, first match` means choose; cycles repeat until `until` or `limit`. The metaphor layer, if it stays, is persona — a product choice, not grammar teaching.

### Composition Without Inheritance

`_`-prefixed fragments stay undelivered (the resolver's existing convention). `_os/` remains the platform fragment namespace. The lean/handoff pattern — `{% set lens = 'changelog' %}` plus a loader that computes an include path — becomes `<include by="lens" root="presets"/>`, statically resolvable per param value, enumerable for the designer, and renderable for hover.

### Compatibility and Migration

The resolver already prefers `.qtm` over `.md` and `.njk` for the same base name, and one entry per base name is kept. A workflow can migrate file-by-file: `charter.qtm` lands beside `charter.njk` and shadows it; the old file is deleted when the new one is confirmed. Render compatibility is narrower: `{{ var }}` substitution is nunjucks-compatible today, while `<include>` and the compiled plan need the engine's compiler. That compiler is the subject of the compiler-design report in this run, not of this one.

## The Economics, Priced

| Change                              | Delivered tokens                              | Round-trips                        | Authoring                            |
| ----------------------------------- | --------------------------------------------- | ---------------------------------- | ------------------------------------ |
| Envelope per page                   | +15–25 per page                               | prevents position-drift failures   | none                                 |
| Step description line in plan       | +8–12 per step                                | none                               | one line, reused by search and hover |
| Compiled plan vs XML skeleton       | −15–20% of map structure, offset by the above | none                               | none — compiler emits                |
| Fixed vocabulary, normalized shapes | −100–200 per session (reference)              | prevents form-confusion failures   | markers validated                    |
| cmds colocation                     | 0 — same lines, moved                         | −1 per cmds-using step             | one fewer file                       |
| Param declaration                   | 0                                             | −1 failed leap per forgotten param | guard prose deleted                  |
| Commission tags                     | 0 — compile away                              | prevents mid-run `not_found`       | one line per target                  |
| Step frontmatter                    | 0 — compile away                              | steps become searchable            | one line per step                    |

Measured in the worked example: the rendered charter is 2994 bytes against 2957 delivered today — the map is byte-neutral. Structural savings from the compiled plan (~15% of the map) are fully offset by what the format adds to the map: the envelope, the bound folder value, and one-line descriptions for six dynamic steps (~80 tokens, the DX fix). Step pages run +5–8% (envelope plus bound values replacing slots). The session saves ~100–200 reference tokens. The net delivered-token change is approximately zero, and the report claims no byte win.

The point is the failure ledger. A failed round-trip costs a full context pass. A wrong-order execution or a guessed param costs a run. The format's fixed vocabulary, declared params, lexical form split, and validated references move these from run time to author time, where they cost hundreds of tokens in a validation loop instead of runs in production.

## Just-in-Time Delivery, Preserved

Nothing in the format breaks the pager:

- Step bodies stay in separate files, fetched by `leap name + step`, one page per round-trip.
- The charter remains the only upfront delivery, and it carries the map, not the territory.
- Inline bodies still ship with the map — the author's lever for trivial steps, unchanged from the spec. The lever is now priced visibly: inline costs size × turns from turn 1; a page costs size once. A hover cost panel makes the tradeoff an authoring decision instead of folklore.
- Step bodies are compaction-safe: after execution, their value is zero and a compacting harness may drop them; the effects live in artifacts and the report.

## Failure Modes and Levers

| Failure mode                         | Lever                                                                                                                 |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Silent param blank                   | Declared params; unbound free params render as visible slots, unbound enum params fail the render naming valid values |
| Position drift after compaction      | Envelope carries workflow, step, and position on every page                                                           |
| Round-trip surcharge on cmds         | cmds colocate in the step page                                                                                        |
| Forgotten param round-trip           | Params block in the charter render; envelope echoes bindings                                                          |
| Typo'd commission found mid-run      | Commission edges validated at author time                                                                             |
| Form confusion (two condition forms) | Lexical split `<if>` / `<choose>`                                                                                     |
| Marker drift across families         | Fixed core vocabulary validated by the compiler; rim markers pass through                                             |
| Reference re-teaching per workflow   | One normalized delivered shape, taught once                                                                           |
| Step invisibility to search          | Step frontmatter passes the `loops` index gate                                                                        |
| Designer/LSP opacity                 | No inheritance; includes are explicit, enumerable nodes                                                               |
| Over-fetch on trivial steps          | `inline` lever unchanged, priced in hover                                                                             |

## What This Report Does Not Settle

- Reliability claims (numbered plans outperform XML skeletons for control decisions; envelopes reduce drift) are inferences from shape uniformity. The repo's eval loop exists to settle them; running it is out of scope here.
- Vocabulary versioning: the core tag set needs an owner and a version once the compiler validates it. Unresolved.
- Routine charters (`name` + `routine`): the format treats them as charters in their own right; the exact directory contract for routines is unchanged but unverified against every family.
- Remote agents and hooks: the format provides names and declarations only. The resolution and authority model — which names may resolve where, and who vouches for a remote hook — is an engine design question, not a format question.
- MCP tool-schema costs (the bytes of the `leap` and `loops` tool definitions themselves) are outside the readable sources and unmeasured.
- The persona layer in `inline.md` is a product identity choice. This report prices it; deleting it is not proposed.

## The Worked Example

`examples/03-prompt-engineering-token-economics/` holds okf/compiler rewritten in the proposed format, plus every prompt it renders to:

- `workflows/okf/compiler/charter.qtm` and `steps/*.qtm` — the source files.
- `rendered/charter.md` — the leap 1 output.
- `rendered/step-*.md` — the leap output for each dynamic step, with sample facts bound.

Sample bindings are marked in the example's README. The example is designed for reading, not execution: the point is that the rendered prompts can be reasoned about as delivered text, side by side with the sources that produce them.

## References

- `docs/261210-01-control-grammer/01-spec.md` — control grammar spec
- `.agents/quantm/workflows/okf/compiler/` — the specimen workflow
- `.agents/quantm/workflows/` — corpus measurements (counts, census, marker census)
- `apps/loop/src/tools/loop/leap.ts`, `entries.ts`, `loops.ts`, `kind.ts`, `schemas.ts` — engine MCP surface
- `apps/loop/src/core/renderer.ts`, `prompts.ts`, `markdown.ts`, `datafile.ts`, `ranker.ts` — compilation and ranking
- `apps/loop/src/prompts/skills/qtm/references/step.md` — run-one-step discipline
- `.agents/skills/qtm/references/inline.md` — the grammar reference
