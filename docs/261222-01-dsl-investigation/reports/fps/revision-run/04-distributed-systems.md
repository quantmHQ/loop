---
title: The Workflow DSL Through a Distributed-Systems Lens
description: Revision-run report — the engine is a pager, the pain is a denormalized store; one source document and a derived graph fix authoring, lookup, and params.
---

# The Workflow DSL Through a Distributed-Systems Lens

## The Claim

The engine never interprets a workflow. `leap` resolves one entry, renders it through Nunjucks, strips frontmatter, and returns text; no code under `src/tools/loop` or `src/core` parses the `<workflow>` element. The interpreter is the agent. The engine is a pager plus a directory.

Boundary: the DSL decision is an authoring-plane decision, not a runtime decision. The consumer is an LLM reading rendered markdown; it is indifferent to the source form. The source form must be chosen for the writer (human or LLM) and for tooling.

The maintenance pain is the store, not the language. Identity, policy, flow, step bodies, step commands, probes, and parameterized prose live across seven file kinds, five formats, and two dialects, with no referential integrity and no query plane over steps. Integrity failures surface at `leap` time, in front of the agent, instead of at author time, in front of the designer.

Proposed: one `.qtm` source document per workflow — markdown outside, the control grammar inside — which the engine splits at scan into the same delivery pages it serves today, plus a derived graph (structure only, never prose) serving step search, standalone step execution, param advertisement, hover-render, and the visual designer. Nunjucks leaves the workflow corpus; its used surface — five constructs corpus-wide — is absorbed by the grammar.

## Grounding

### The delivery plane

- `leap` (`src/tools/loop/leap.ts`) resolves an entry, renders it with the facts `{adrs, okf}` and the caller's `params` in the context, strips frontmatter via `meta().body`, and returns text. A miss returns `not_found` with a Levenshtein `did you mean` hint.
- Entries (`src/tools/loop/entries.ts`) resolve roots project → home → bundle, first root wins, no shadowing across roots. Extension precedence is `.qtm` > `.md` > `.njk`. No `.qtm` file exists in the corpus — the winning extension is reserved and unused.
- `loops` (`src/tools/loop/loops.ts`) BM25-ranks every scanned file that carries frontmatter. The module's own comment: "bare files (steps, notes) are never indexed." Step pages are bare bodies. Steps are dark to search.
- `cmds` and `probes` resolvers read `cmds.toml` / `probes.yaml` beside the charter; first root wins, no merge. `_cmds/` holds script assets; `{okf}` / `{adrs}` in args are fact-interpolated by the resolver.
- The renderer (`src/core/renderer.ts`) runs `noCache: true`, `autoescape: false` — the engine re-walks and re-renders on every call. Per-call work is the accepted cost model.

### The interpreter is the agent

- No cursor for `each`, no round counter for `limit`, no evaluation of `until` exists in the engine. Those levers are declarations the agent is taught to obey — the cockpit reference (`inline.md`) is the runtime.
- `carry` lives in the agent's context. `halt` is a discipline. The grammar spec's "the control plane owning the cursor" is honored in prose, not in code.
- Just-in-time hiding is therefore a property of file layout plus discipline: step bodies live in `steps/` files, the charter carries names and levers only, and the cockpit forbids peeking.

Choice: this is the engine's USP and it is preserved by construction. JIT lives in the delivery contract — one page per `leap`, charter skeleton, inline bodies sealed in the charter — not in the file layout the author maintains.

### The store is denormalized

| Concern                      | Where it lives                 | Format                                                                            | Integrity check                                |
| ---------------------------- | ------------------------------ | --------------------------------------------------------------------------------- | ---------------------------------------------- |
| identity, mission, forbidden | charter body                   | markdown, two dialects: XML markers in `okf/compiler`, H2 headings in `lean/code` | none                                           |
| flow skeleton                | `<workflow>` in charter        | XML-in-markdown                                                                   | none — order collisions and nested cycles pass |
| step instruction             | `steps/<name>.{md,njk}`        | md or njk, per-file choice                                                        | `leap` `not_found` at run time                 |
| step commands                | `cmds.toml`                    | TOML keyed by step name                                                           | resolver returns `no_commands`                 |
| smoke prompts                | `probes.yaml`                  | YAML                                                                              | none                                           |
| script assets                | `_cmds/*.py`                   | code files                                                                        | existence warning on the server console        |
| parameterized prose          | `presets/*.njk`, `_loader.njk` | Nunjucks includes                                                                 | render-time failure                            |

A step's name exists twice — as `<step name="compile" order="2"/>` in the charter and as `steps/compile.njk` on disk — with nothing tying the copies together. The grammar spec's fail-loudly table is enforced in front of the agent mid-run, the worst possible place.

### The templating surface actually in use

A corpus-wide grep across all 15 workflows gives the complete Nunjucks inventory:

| Construct           | Sites | Examples                                                                           |
| ------------------- | ----- | ---------------------------------------------------------------------------------- |
| fact interpolation  | 37    | `{{ okf }}` (32), `{{ adrs }}` (5)                                                 |
| param conditionals  | ~21   | `{% if lens == 'domain' %}`, `{% if mode == 'fix' %}`, `{% if kind == 'refine' %}` |
| param interpolation | 2     | `{{ lens }}`                                                                       |
| includes            | 4     | `_loader.njk`, `presets/*.njk`, `_os/interpreter.njk`                              |
| set                 | 3     | `{% set lens = 'changelog' %}`                                                     |

No macros, no filters, no loops, and — the decisive finding — no `{% extends %}` and no `{% block %}` anywhere. The inheritance pattern the engine adopted Nunjucks for is not the inheritance the corpus uses. What the corpus uses is parameterized composition: a fragment included under different param values, selected by param conditionals. That is a structure-level relationship, and a structured DSL expresses it better than string-level template inheritance: it is navigable, checkable, and renderable without executing a template engine.

## First Principles

### The context window is a finite cache

Instructions are data, the context window is a cache with hard capacity, and the corpus is the backing store. The engine's five failure modes are cache pathologies:

| Failure mode     | Cache pathology                            | Engine lever today                                   |
| ---------------- | ------------------------------------------ | ---------------------------------------------------- |
| cold start       | empty cache, no warm state                 | charter leaps first, policy and skeleton in one page |
| lossy compaction | eviction drops load-bearing state          | `carry` declared in the cycle, restated per round    |
| context rot      | stale replicated state diverges            | single source per step, no copies                    |
| context gravity  | hot entries attract unrelated work         | one step resident at a time, cockpit forbids peeking |
| prompt gaming    | executor follows cached letter over intent | `forbidden` policy, guards as checkable statements   |

JIT delivery is a cache-management policy: keep the resident instruction working set to one step. The charter is the page table — the map without the contents. This framing sets the design constraint: any proposal that changes what is resident, or when, is a runtime change and must justify itself against the USP. A proposal that changes only where the pages come from is free.

### The system, named

| Component     | Literal identifier                         | Distributed-systems role                                         |
| ------------- | ------------------------------------------ | ---------------------------------------------------------------- |
| MCP server    | `quantm`, `apps/loop/src`                  | name server and pager                                            |
| entry fetch   | `leap`                                     | demand-paged instruction fetch, one page per call                |
| discovery     | `loops`                                    | directory service over frontmattered files                       |
| charter       | `workflows/<name>/charter.*`               | page table plus policy document                                  |
| step pages    | `workflows/<name>/steps/*`                 | backing pages; inline steps are immediates in the page table     |
| commands      | `cmds.toml`, `_cmds/`                      | capability table with local code assets                          |
| probes        | `probes.yaml`                              | canary inputs                                                    |
| facts         | `{adrs, okf}` per connection               | resolved environment                                             |
| roots         | project → home → bundle, first wins        | namespace federation without merge                               |
| commissioning | `okf/distill` called from `compile`'s body | service-to-service calls, fan-out, declared concurrency in prose |

The commissioning case is the telling one: `compile.njk` declares a fan-out (one distill per leaf path, one per concept, a conditional specs call) and a concurrency protocol (parallel across distinct parents, sequential within a shared parent) — as prose. It is the densest operational contract in the corpus and it is invisible to every tool. A visual designer cannot draw it; a search cannot find it; an eval cannot check it.

### The three problems, restated

- Scattering is denormalization. The workflow's ground truth is smeared across seven file kinds; every consumer — agent, designer, future visual editor — assembles its own projection by hand. Two programming models (the XML control grammar and Nunjucks conditionals) overlap in one responsibility space with no boundary between them.
- No step lookup is a missing query plane. The two-part name (workflow, step) already exists; it is simply unindexed. Understanding one step requires N+1 file navigation — charter for the name, page for the body, `cmds.toml` for the commands.
- Params blindness is an undeclared request contract. `leap` accepts any record and passes it to the render; nothing advertises which names the charter expects. A typo'd param is a silent `undefined` in a template.
- The stated future — hooks and remote agents — is an undeclared plugin boundary and an unversioned namespace. Both need contracts before they can be exposed.

## Design Space

### Structured config (YAML/TOML) — rejected

Prose is the bulk of every page; multiline YAML strings make markdown bodies hostile to write, diff, and eyeball. TOML's array-of-tables nesting cannot express guarded branches without ceremony. Neither offers parameterized composition — the thing the corpus actually uses Nunjucks for.

### Status quo plus lint — rejected

Lint catches name mismatches and orphan files, but the store stays denormalized: no structure to query, no graph to draw, no params to advertise. Hover-render and the visual designer have nothing to consume. Two programming models remain, and the corpus keeps mixing them.

### General-purpose language (JS/TS, CUE) — rejected

CUE was rejected upstream for end-consumer ergonomics, and JS/TS config fails the same audience: a plumber automating a task, and an LLM writing workflows with minimal ceremony. Unbounded compute in templates moves failure from render time to arbitrary time and makes the language-server story a full language's story.

### Chosen: markdown outside, grammar inside

The revision constraints hand over the degrees of freedom: the consumer reads rendered markdown, most writers are LLMs, and the flow grammar is already specified and already taught. So the source is a markdown document — the form both audiences write best — and the flow keeps the control grammar's XML form, which is unambiguous to parse, carries attributes and nesting without ceremony, and renders to exactly what the runtime already expects.

The `.qtm` extension takes the slot `entries.ts` already reserves for it — first in precedence, used by nothing. No precedence code changes.

Choice: source ≈ render. The compiled charter is the source with dynamic bodies elided. Minimal translation distance is a feature — a designer can eyeball source against prompt, and an LLM can learn to write the source from the rendered prompt alone.

## The Reconstruction

### The source document

```markdown
---
workflow: okf/compiler
description: Compiles one record folder into the wiki.
kind: agent
version: 1
---

## params

- folder: path, required — the record folder this run compiles

## identity

## mission

## forbidden

## flow

<workflow>
  <step name="classify" order="1" inline> ...body... </step>
  <step name="compile" order="2">
    <call workflow="okf/distill" params="folder lens routed projection" fan="one per leaf path, one per concept"/>
    ...body...
  </step>
</workflow>
```

| Element         | Form                                                                                | Replaces                                                            |
| --------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| frontmatter     | workflow, description, kind, version — flat keys, the shape `meta()` already parses | today's charter frontmatter; `kind` is the same key `kind.ts` reads |
| params section  | one line per param: name, coarse type, required, one-line purpose                   | prose mentions like "load one-test with `params: { kind: ... }`"    |
| policy sections | fixed H2 vocabulary: identity, mission, forbidden                                   | the arbitrary XML markers, in either dialect                        |
| flow            | the control grammar, unchanged: step, condition, cycle and their levers             | itself — the grammar spec remains the runtime contract              |
| call edges      | `<call workflow params fan when>` children on a step                                | prose commissioning                                                 |
| cmds            | `<cmds>` child on the step, same line grammar as today's TOML tables                | `cmds.toml`                                                         |
| probes          | `## probes` section                                                                 | `probes.yaml`                                                       |

Params live in a body section, not frontmatter, because `meta()` parses flat keys only — nested blocks degrade to empty values. The section is one grep away from every consumer.

### Render-time selection versus run-time selection

The corpus's param conditionals (`{% if lens == 'domain' %}`) and the grammar's guards (`<when guard="...">`) look alike and are not. A param conditional is render-time: the engine knows the param when the page is fetched, exactly one branch should ship, and the choice is deterministic. A guard is run-time: the agent checks a charter-language statement mid-flight, branches must all be present, and closure authority is declared.

Boundary: the DSL keeps both and makes them visibly distinct. Render-time selection is `<if param="lens" is="domain">...</if>` inside a body — engine-evaluated, one branch delivered. Run-time selection stays `condition` / `when` / `default` — agent-evaluated, all branches delivered. Today both live in one template language with nothing marking the difference; the `distill` corpus already pays for this, mixing flow guards and lens conditionals in the same files.

### The closed expression language

| Construct                                    | Evaluation | Absorbs                                                                   |
| -------------------------------------------- | ---------- | ------------------------------------------------------------------------- |
| `{{ name }}` interpolation                   | render     | `{{ okf }}`, `{{ adrs }}`, `{{ lens }}`                                   |
| `<if param is>` blocks                       | render     | `{% if %}` / `{% elseif %}` / `{% else %}` and the one inline conditional |
| named fragments, `<use fragment="..." with>` | render     | `{% include %}` and `{% set %}`                                           |
| flow grammar                                 | run        | unchanged                                                                 |

Corpus-wide, these four cover every Nunjucks site found. Macros, filters, loops, and string arithmetic are not absorbed — they are forbidden. When a workflow genuinely needs computation, that is a hook, not a template filter.

### The split at scan

The `.qtm` document is the entry; `scan()` splits it into virtual entries — `workflows/<name>/charter` and `workflows/<name>/steps/<step>` — the exact `at[]` paths `seek()` resolves today. `leap` serves a section of the document instead of a file; the wire contract, the did-you-mean machinery, and root precedence are unchanged. The engine already re-walks roots and re-renders with `noCache: true` on every call; parsing one document per root walk is marginal against existing behavior.

Alternative, kept open: build-time compilation emitting today's file layout for third-party runtimes and cold-start latency. The repo's seed → build → link discipline absorbs it without new concepts. The primary path needs no derived copies to keep fresh, and loopback carries the `.qtm` verbatim.

### The graph

A derived, structure-only projection of the document: nodes (steps with levers and mode), containment (cycle and condition children), edges (order, branch, call), declared params, cmds, probes, and the source pointer. Never prose — the graph records shape; the text stays in the source, single-sourced.

Naming boundary: this is not "the manifest." The dx sync manifest (`src/dx/sync.ts`) stamps file hashes for loopback freshness; the graph records structure for queries. Separate concerns, separate names, no merging.

### The query plane

- Step search: `loops` indexes steps via the graph — name, levers, and body text read from the source at index time, the owning workflow as namespace. A hit carries the ready `leap` call, `{name: okf/compiler, step: aggregate}`.
- Standalone execution: the step page envelope (below) carries workflow, step name, and position, so a page landed on via search or did-you-mean is self-describing. The `step.md` discipline — charter first, step next, one step, stop — becomes engine-supported rather than remembered.
- Hover-render: the graph plus the source make every render deterministic without a session. An LSP or the visual designer renders any step's final prompt on demand — the DX fix the constraints ask for.
- The visual designer consumes the graph: nodes, containment, order and branch edges, call fan-outs. The concurrency protocol in `compile.njk`'s prose becomes a declared `fan` attribute and draws.

### Params at the boundary

The charter page head and every search hit carry the declared params. The step envelope echoes the values the engine actually received on the call. `leap` can reject a call whose params miss a required name — fail at the RPC boundary, not deep in a render where today's failure is a silent `undefined`. The envelope is four lines; over-fetching stays a named, bounded cost.

### Hooks: declared capabilities

`cmds` is already capability-shaped: named commands, fact-interpolated args, scripts in `_cmds/`, first root wins. The DSL co-locates the declaration with the step that grants it and keeps the resolver's semantics. Future custom functions enter through the same door — a declared hook with name, kind, and asset, resolved from a local-first registry. Code stays in files; the document declares grants.

Choice: renders stay pure — same source, same render, every time. This is what makes hover-render, evals, and the eventual designer trustworthy. The trade-off is owned: computation moves out of templates and into hooks, on purpose.

### Composition: fragments and variants

The handoff preset pattern — set `lens`, include a fragment — becomes a named fragment with param bindings: `<use fragment="handoff-loader" with lens="changelog"/>`. Fragments live in a `## fragments` section of the same document, or a shared library document resolved through the same roots. Structure-level composition is navigable (goto-definition), checkable (does the fragment exist), and renders deterministically. The presets' caller-facing behavior is unchanged: the caller passes `lens`, the render picks the branch.

### Federation: remote agents

The two-part name is already a namespace, and roots precedence is already a federation policy — project over home over bundle, first wins, no merge. A remote root is another provider resolved by the same order. Declared params and call edges make cross-agent commissioning checkable: the graph says `okf/compiler` calls `okf/distill` with (folder, lens, routed, projection); a registry can verify the callee's contract before the call flies. `version` in frontmatter gives the graph a comparison key across roots.

Boundary: no remote sessions, no engine-side agent state. The engine stays stateless; state stays in the agent's context. Federation extends naming and delivery, not execution.

### What changes and what does not

| Surface                                                                   | Status                                                                                                        |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| control grammar spec — step, condition, cycle and levers                  | unchanged; it remains the runtime contract                                                                    |
| cockpit reference (`inline.md`) and `step.md` discipline                  | unchanged                                                                                                     |
| `leap` wire forms — workflow, at, cmds, probes                            | unchanged                                                                                                     |
| JIT semantics — one page per call, charter skeleton, inline bodies sealed | unchanged                                                                                                     |
| engine statelessness, root precedence, extension precedence               | unchanged; `.qtm` already ranks first                                                                         |
| authoring surface                                                         | changed — seven file kinds become one document                                                                |
| integrity failure timing                                                  | changed — author-time diagnostics replace leap-time surprises                                                 |
| search coverage                                                           | changed — steps become indexable                                                                              |
| param handling                                                            | changed — declared, advertised, echoed, required-checkable                                                    |
| policy delivery paint                                                     | changed — two charter dialects normalize to one canonical form (H2 headings, as `lean/code` already delivers) |

Server code does change in slices two through four below — scan splits documents, `loops` reads the graph, `leap` checks required params. The wire contract and the paging semantics do not.

## Author-Time Failure Ledger

| Failure mode                                                         | Today                                           | DSL lever                          |
| -------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------- |
| orphan step — charter names it, no body exists                       | `not_found` mid-run, in front of the agent      | compiler diagnostic at author time |
| orphan body — file exists, flow never names it                       | silently dead weight                            | diagnostic                         |
| name collision — two steps, one name                                 | resolved by the agent's goodwill                | diagnostic                         |
| order collision                                                      | drift                                           | diagnostic                         |
| cycle nested in cycle (spec forbids)                                 | unchecked                                       | diagnostic                         |
| selecting condition without `default`; guarding form carrying `when` | unchecked                                       | diagnostic                         |
| param typo — caller passes `lense`                                   | silent `undefined` in the render                | declared names plus boundary check |
| cmds referencing a missing `_cmds` file                              | server-console warning, invisible to the caller | diagnostic plus runtime warning    |
| call to a workflow no root resolves                                  | discovered mid-run                              | diagnostic against the roots scan  |
| missing description                                                  | blank `loops` blurb                             | diagnostic                         |

The grammar spec's fail-loudly table moves left in the pipeline: the same failures, caught before anyone flies.

## Rollout in Slices

1. Split at scan: `.qtm` documents become entries; rendered pages match today's shapes. Corpus migrates mechanically — charter and step files concatenate.
2. Query plane: `loops` indexes steps via the graph; standalone step leaps become discoverable.
3. Language server: diagnostics, hover-render, goto-definition, rename — rename a step and every reference in the document updates; today that is a cross-file edit the engine cannot see.
4. Params at the boundary: advertisement and required-check in `leap`.
5. Hooks registry and remote roots, on the contracts above.

Each slice ships alone; no big-bang.

## Risks

- One-file size: the `okf/compiler` document runs ~210 lines — manageable. Five times that uses the extraction valve: a body over ~100 lines may move to `steps/<name>.qtm.md`, referenced by name, inlined at scan. Risk: authors over-extract and rebuild the scatter. Mitigation: extraction is per-body, never per-concern — the flow stays whole.
- Markdown-in-XML parsing: the parser must be fence-aware, the way `meta`/`split` in `src/core/markdown.ts` already tracks fences. Residual risk: prose containing tag-like text inside a body. A lint rule flags raw `<step` / `</workflow` sequences outside the flow.
- LLM authorship: LLMs write markdown best, and the fixed vocabulary is a smaller target than Nunjucks plus XML plus TOML plus YAML. The cross-file consistency bug class disappears by construction — there is one file to keep consistent.
- Lost templating power: the used surface is covered; unused power (macros, filters, loops) is deliberately gone. A future need for computation is a hook, by design. Trade-off owned, renders stay pure.
- Migration honesty: `distill`'s param conditionals need rewriting into `<if>` blocks, and the two charter dialects normalize to one paint. Mechanical, reviewable, per-workflow.

## The Worked Example

`examples/04-distributed-systems/` carries the full conversion of `okf/compiler`:

| File                        | What it is                                                                                                |
| --------------------------- | --------------------------------------------------------------------------------------------------------- |
| `okf/compiler.qtm`          | the source document — the whole workflow in one file                                                      |
| `rendered/charter.md`       | what `leap {name: okf/compiler}` returns — params advertised, dynamic bodies elided, inline bodies sealed |
| `rendered/steps/compile.md` | what `leap {name: okf/compiler, step: compile}` returns — envelope, params echoed, facts resolved         |
| `rendered/steps/index.md`   | a second step page — code fences pass through, facts resolve                                              |
| `graph.yaml`                | the derived structure-only projection — nodes, levers, call edges, params                                 |

What to check: the rendered charter against today's `charter.njk` (same skeleton, same inline bodies, plus the params block); `compile.md` against today's `steps/compile.njk` (same body, plus the envelope); the graph against `compile.njk`'s prose (the fan-out and the specs call, declared instead of narrated). The delta is the entire proposal.

### The navigation delta, measured

Answering "what does the settle cycle do, and what does the compile step command?" today requires opening four files across three formats and holding two dialects in mind:

| Question                                | Today: files opened                                     | Proposal: files opened                                |
| --------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------- |
| what does `compile` instruct?           | `charter.njk` + `steps/compile.njk`                     | the document, one scroll                              |
| what commands may a step run?           | `charter.njk` + `cmds.toml` + `_cmds/` listing          | the step's `<cmds>` child                             |
| what params does the workflow take?     | none — prose, or reverse-engineering `{{ lens }}` sites | the `## params` section, advertised at every boundary |
| what workflows does compile commission? | read `steps/compile.njk` closely                        | the `<call>` edges, and the graph                     |
| what happens after `settle` overflows?  | `charter.njk`, the `overflow` attribute                 | same — unchanged by design                            |

The last row is the point: the grammar's levers were already right. What was wrong was the store around them.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar
- `.agents/quantm/workflows/` — the live corpus; `okf/compiler/`, `lean/code/`, `lean/handoff/`, `okf/lint/` cited
- `apps/loop/src/tools/loop/` — `leap.ts`, `entries.ts`, `loops.ts`, `schemas.ts`, `kind.ts`
- `apps/loop/src/core/` — `renderer.ts`, `datafile.ts`, `markdown.ts`, `ranker.ts`
- `apps/loop/src/prompts/skills/qtm/references/step.md`; `.agents/skills/qtm/references/inline.md`
