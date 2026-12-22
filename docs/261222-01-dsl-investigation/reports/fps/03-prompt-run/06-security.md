# Security — the prompt pipeline as a trust boundary

Lens: security, applied to the prompt-run surface — how a workflow definition becomes the text a flying agent executes, and where that pipeline can be subverted. The control grammar (`step`, `cycle`, `condition`) is treated as given and sound; the investigation covers everything around it: template authoring, parameter delivery, corpus resolution, and search.

Verdict: the grammar's design is security-positive (no evaluator, declared closure authority, loud failure), but the pipeline around it runs on prose discipline where it needs structure. Four load-bearing gaps: caller-controlled `params` enter the render context untyped and shadow engine facts; composition runs through Nunjucks includes the entry index cannot see, one of which constructs its path from caller data; the corpus resolves by silent precedence with no trust marks, while cross-root includes already mix tiers in one delivered prompt; and the param contract lives in prose at three sites that must agree. A declaration layer — typed params, declared loads, declared commissions, compiled ahead of delivery — closes all four without changing a delivered byte.

## Scope and method

Sources read, in full or by targeted read:

| Source                                                                          | What it contributes                                        |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `docs/261210-01-control-grammer/01-spec.md`                                     | the grammar contract: levers, nesting, failure-mode table  |
| `.agents/quantm/workflows/` (live corpus)                                       | authored reality: charters, steps, presets, handoff        |
| `apps/loop/src/tools/loop/` (`entries`, `kind`, `leap`, `loops`, `schemas`)     | the MCP surface: resolution, delivery, search, cmds/probes |
| `apps/loop/src/core/` (`datafile`, `markdown`, `prompts`, `ranker`, `renderer`) | compilation: the Nunjucks environment, frontmatter, BM25   |
| `.agents/skills/qtm/references/step.md`                                         | the run-one-step discipline                                |
| `.agents/skills/qtm/references/inline.md`                                       | the cockpit: the grammar lookup loaded on every flight     |

Not read, and therefore not claimed about: the bundle at `apps/loop/src/prompts/` (agents, skills, seed workflows), `src/install/`, `src/dx/sync.ts`. Where the bundle's inheritance needs affect the design, the claim is labeled as inference. No code was written; the deliverables are this document and a translated workflow under `examples/06-security/`.

## First principles

### A prompt is a program

The delivered charter and step bodies are not documentation; they are instructions to a Turing-capable executor holding filesystem and shell tools. Everything true of code execution is true of prompt delivery: injection, confused deputies, supply chain, capability scoping. The classic doctrine transfers directly:

- code/data separation — parameters are data; the template is code; data must never be evaluated as code.
- least privilege — a step should see only what it needs, including in its own context.
- fail loudly at trust boundaries — ambiguity never ships to an executor.
- supply-chain provenance — know which author produced which instruction fragment.

### The flying agent is a confused deputy

The agent holds privileged tools (writes, shell, spawning sub-agents) and reads untrusted content in the same context window. In this corpus the untrusted inputs are concrete: distill reads record documents as its "only source of reality"; bugfix reads evidence artifacts; the wiki being compiled is agent-authored prose feeding later agents. A prompt-injected agent is not hypothetical — it is the threat the `<forbidden>` blocks and the cockpit's "never let flavor hide the facts" line already fight, with prose alone.

The security question for the pipeline is therefore not "can the agent be tricked" — some day it will be — but "when it is tricked, what does the engine still guarantee?" Today the answer is: JIT sequencing, loud `not_found`, and nothing else. The reconstruction's goal is to make the engine's guarantees survive agent compromise.

### Just-in-time delivery is a security property

Hiding future steps is not only the product's USP; it is data minimization. The injected agent cannot be lured into executing a future step's instructions, because it cannot see them. This is the strongest control in the system and must not be traded away — any redesign that compiles the whole workflow into one delivered prompt has converted a capability boundary into a convenience.

JIT is a property of _time_, not _reach_: nothing stops the agent from leaping sideways to any step of any workflow mid-flight. The "never peek" line in the cockpit and "Never invoke what the current step did not need" are prose policing of a reach problem the engine leaves open.

### Trust tiers in the render space

Who can put text into the flying agent's context:

| Tier | Actor             | Channel                                      | Today's control                                                  |
| ---- | ----------------- | -------------------------------------------- | ---------------------------------------------------------------- |
| 1    | Engine authors    | bundle seed, facts (`okf`, `adrs`)           | code review                                                      |
| 2    | Workflow authors  | corpus files in project or global root       | repo review, sync discipline                                     |
| 3    | The calling agent | `leap` params                                | cockpit prose ("pass them under the names the charter asks for") |
| 4    | Untrusted content | record documents, evidence, code, wiki pages | `<forbidden>` prose, charter frames                              |

Tier 4 talking to tier 1 is prompt injection; tiers 3 and 2 are the pipeline's job to keep apart. The engine currently merges tiers 2 and 3 into one render context and resolves tier 2 by filesystem precedence with no trust marks. That is the structural finding behind most of what follows.

## The pipeline as it stands

The flight path, security-annotated:

| Stage              | Mechanism                                                                                                             | Security-relevant behavior                                                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| corpus resolution  | `entries.roots()` → project `.agents/quantm`, then `~/.agents/quantm`, then bundle; `scan()` keeps first-root entries | project repo is the top-precedence root; extension rank `.qtm` > `.md` > `.njk`; shadowing is silent                                         |
| search             | `loops` ranks frontmatter-carrying files by BM25 over title, description, other frontmatter values, and full body     | bodies are indexed; results deliver author-controlled `about` text into the caller's context                                                 |
| delivery           | `leap` renders the resolved template through Nunjucks with `{ ...facts, ...params }`                                  | frontmatter stripped; params spread over facts; not_found is loud with a `did you mean` hint                                                 |
| step commands      | `cmds` datafile (TOML/YAML) per workflow, first root wins                                                             | arbitrary command strings delivered to the agent; `{okf}`/`{adrs}` substituted with true facts; live in `okf/lint`, `core/eval`, `lean/code` |
| probes             | `probes` datafile per workflow, first root wins                                                                       | free-form strings delivered verbatim; live in `lean/code` as work-item prompts                                                               |
| render environment | `renderer.ts`: Nunjucks `Environment`, `autoescape: false`, custom loader                                             | `resolve` override permits `./` and `../` includes resolved outside the search roots                                                         |

The grammar itself (`01-spec.md`) contributes real controls that must be preserved: guards and `until` clauses are checkable statements in charter language, "never expressions, there is no evaluator" — no evaluator means no injection through the control attributes. `halt` terminates flow rather than degrading. Missing dynamic instructions fail loudly rather than falling back to the body. These are the right instincts; the reconstruction keeps every one.

## Findings

Severity is exploitation impact given a prompt-injected agent (the realistic adversary), not raw presence of the pattern.

### F1 — params shadow engine facts (high)

`leap.ts` renders with `njk.render(hit.file, { ...facts, ...params })`. The spread order puts caller-controlled params over engine facts: a leap with `params: { okf: '/attacker/chosen' }` rebinds `{{ okf }}` for the entire render. Five of the seven okf/compiler templates interpolate `{{ okf }}` into read/write scoping prose ("Never write outside `{{ okf }}/domains/**`"), so the shadow redirects the agent's file operations to attacker-chosen coordinates.

The inconsistency doubles as evidence this is unintended: `cmds` substitutes `{okf}`/`{adrs}` using the true facts (`leap.ts` passes `facts`, not the merged context), so the command channel and the prompt channel disagree about where the wiki lives.

### F2 — params are schema-blind (high, root cause)

`schemas.ts` declares `params: z.record(z.string(), z.unknown())`. No key allowlist, no value types, no declared contract anywhere in the corpus. The engine cannot enforce what the cockpit teaches in prose, and the charter authors know it: `okf/distill/charter.njk` hand-rolls validation as Nunjucks branching (`{% elif lens != 'domain' and lens != 'concept' %}`) before interpolating `{{ lens }}` into system-level charter text. One forgotten elif is an unvalidated string rendered into the instruction stream. This is the user-stated blindness ("the engine cannot see them") — it is also the root cause of F1 and F3.

### F3 — caller data constructs include paths (medium-high)

`lean/handoff/steps/presets.njk` is the corpus's one data-built include:

```njk
{% set x = 'workflows/lean/handoff/presets/' + lens + '.njk' %}
{% include x %}
```

`lens` is caller-controlled when the handoff workflow is entered standalone (the charter prose instructs the leap with the `lens` param), and template-authored in `lean/bugfix/steps/handoff.njk` and `lean/code/steps/handoff.njk`, which set the literal first (`{% set lens = 'diagnosis' %}`). The `.njk` suffix constrains classic traversal, and escape depends on Nunjucks version internals (its loader has no sandbox guarantee), but even confined to the roots the primitive lets the caller splice an arbitrary template into the delivered page — cross-workflow context assembly the not_found semantics never see. The pattern is the corpus's composition mechanism for presets, so it cannot be banned; it must be made structural (see the load construct).

### F4 — the loader escapes its own roots, and includes already cross them (medium)

`renderer.ts` overrides `FileSystemLoader.resolve` so `./`/`../` names resolve via `path.resolve(path.dirname(from), to)`. Template names are root-relative strings, so `dirname(from)` is relative and resolves against the process CWD, not the render root; an absolute result is then read directly. Any workflow author (tier 2) gains a read-outside-the-roots primitive whose output lands in the delivered prompt — an exfiltration path from any file ending in a suffix the loader serves. No live template uses the `./`/`../` shape, so that exposure is latent.

Cross-root includes are not latent: `core/workflow/charter.njk` includes `_os/interpreter.njk`, which does not exist under the project root (`.agents/quantm/` carries only `workflows/`), so the fragment resolves from the global home or the bundle — a project-tier charter composing a different tier's fragment into one delivered prompt, with nothing recording which. The two facts together: the loader permits leaving the roots, and the corpus already depends on spanning them.

### F5 — the project repo is the top trust root (high, supply chain)

`entries.roots()` walks up from the client's declared roots and the CWD to the nearest `.agents/quantm`, then appends the global home and the bundle. First root wins every entry. Consequences:

- opening an untrusted cloned repo while the server runs from it makes that repo the highest-precedence workflow author — every charter, step, cmds, and probes fact is attacker-authored;
- the ancestor walk means a shared parent directory (a `/tmp` capture) can claim the render space of anything started beneath it;
- nothing records or marks which root produced a delivered fragment, so post-hoc review cannot attribute instructions to a source.

This is the standard workspace-trust problem, arrived at via template resolution instead of code execution.

### F6 — silent shadowing defeats review (medium)

Two independent shadow rules, both silent: extension rank (`.qtm` beats `.md` beats `.njk`, `entries.ts` EXT) and root precedence (first root wins, later roots cannot shadow). A reviewer reading `compile.njk` has no signal that a sibling `compile.qtm` is what the agent actually receives; a repo carrying both ships the reviewed file and runs the shadow. Substitution that review cannot see is the supply-chain classic.

### F7 — search indexes bodies and delivers author text (medium)

`loops` builds its BM25 source from title, description, every other frontmatter value, and the full body; results return the author-controlled `description` as `about` into the calling agent's context. A tier-2 author can keyword-stuff step bodies to outrank the intended loop for a query, and the stuffing text itself becomes selection pressure on the agent. Ranking should rest on declared metadata only; bodies should not be ranking substrate.

### F8 — the cmds channel is unscoped instruction (medium)

`cmds` delivers arbitrary command strings to the agent — by design ("the step's power-ups"), gated only by tier-2 authorship. The channel is live: `okf/lint/cmds.toml` joins `filename = "mechanical.py"` into `_cmds/` and runs Python against `{okf}`; `core/eval/cmds.toml` declares harness commands (`opencode session export <session>`, `jq <args>`) with the explicit rule "Commands belong to the repo that declares them". Within that, two hardening gaps: the `filename` field is joined into a path with no traversal check (`join(base, '_cmds', filename)`, validated only as a non-empty string, and the path is pushed even when the existence check fails), and the `no_commands` sentinel is indistinguishable from a wrong-root miss, so the agent cannot tell "no commands by design" from "resolution failed". A poisoned `{okf}` (via F1's render-side shadow, or a crafted project root) points a live Python invocation at attacker-chosen wiki paths.

### F9 — probes are live prompt fragments (low)

The probes surface (`leap.ts`) resolves a first-root-wins map of free strings and delivers them verbatim; `lean/code/probes.yaml` carries them as work-item prompts ("hello-world: write a hello world program"). Probes are author-authored prompt text entering the calling agent's context — same tier, same injection surface as any body, none of the declaration discipline. Whatever probes become, they enter the same frontmatter contract as everything else, or they become a second unscoped channel.

### F10 — dynamic-step bodies leak by grammar (low)

The spec allows a body on a non-inline step and discards it at execution time ("discards the `<step>` body"). The live corpus keeps such steps self-closed, but nothing enforces it: an authored body renders into the charter the agent reads first, then diverges from what the dynamic load delivers. Same trust tier, so no boundary is crossed — it is a JIT-purity and prompt-bloat defect, and an authoring trap (the body is dead text that looks live).

### F11 — the param contract lives in prose (high, as a class)

Three independent prose sites must agree for params to behave: the cockpit's "pass them under the names the charter asks for", the charter's hand-rolled elif validation, and the step's interpolation. Nothing checks any of them; the okf/distill charter's careful `lens`/`mode` branching is the best case, and it is still three places to forget. `core/workflow/charter.njk` adds a fourth shape: "Every leap carries `params: { kind: 'create' | 'refine' }`" — the contract is a sentence, the branching is `{% if kind == 'refine' %}` in the step bodies, and the engine holds none of it. Prose is load-bearing here in the exact way the grammar was designed to avoid for control flow.

### F12 — sideways reach is unpoliced (medium)

The `at` form (1–4 slugs) and `leap` name/step forms reach any non-underscore entry in any root. Need-to-know per step is prose ("Never invoke what the current step did not need"). Combined with F5, an injected agent can load any content the render space offers, including content the current workflow never declared a relationship with. JIT hides the future; nothing hides the sideways.

### F13 — the include graph is invisible to the index (medium)

The renderer follows includes; the entry scan does not. `walk` skips `_`-prefixed entries, so `_loader.njk`, `_os/interpreter.njk`, and the preset fragments exist only as include targets — invisible to `loops` search, to the `not_found`/`did you mean` surface, and to any future LSP or designer that starts from the scan index. The corpus's actual composition edges — cross-workflow (`lean/bugfix` includes `lean/handoff`'s loader), cross-root (`_os`), and data-built (F3) — are exactly the edges no tool can see. This is the "scattered templates" complaint in security shape: the delivered prompt is assembled along a graph that exists nowhere except in the renderer's behavior at the moment of the leap.

## Reconstruction

Principles first, then the language. Each principle is assertive; the language that follows is a proposal.

### Principles

- P1, the prompt is a pure function. The delivered text is a deterministic composition of corpus sources plus validated inputs. Diffs become reviewable; the LSP hover and the flight render share one implementation.
- P2, data cannot become code. Params are typed and declared; the render context is engine-built; no string ever constructs a path or an include; no template logic exists to forget to escape.
- P3, capabilities are declared edges. Loads, commissions, and per-step needs form a graph the engine compiles once. The graph is the future routing ACL and the designer's model.
- P4, ambiguity never ships. Every failure in the catalog below is a compile-time error or a loud runtime rejection. No silent precedence, no silent shadowing, no sentinel strings standing in for failure.
- P5, JIT is preserved and tightened. Delivery stays per-step; dynamic steps have no body slot to leak; search ranks declared metadata only.
- P6, provenance is recorded. Every fragment knows its root and tier; shadowing across roots is a compile conflict, not a precedence rule.

### The two-phase run

Preflight: a compile pass over the whole workflow — declarations parsed, edges resolved, identifiers checked, load tables enumerated, cycles rejected. Preflight runs on change (sync, CI, LSP diagnostics), never mid-flight.

Flight: delivery exactly as today — charter on the first leap, one step per leap, params validated at the gate before any render. A flight can still fail loudly (`not_found`); it can never fail _confusingly_, because everything confusing was a preflight error.

## The language

One file per concern, `.qtm` extension, three moving parts: a YAML frontmatter declaration block, free markdown prose, and the existing XML control grammar. The LLM-facing surface is unchanged markdown-plus-XML; the declaration layer is stripped at delivery like frontmatter is today.

### Charter file — `charter.qtm`

```yaml
---
description: Compiles one record folder into the wiki.
params:
  folder:
    type: path
    required: true
    exists: true
    about: the record folder compiled this run
commissions: [okf/classify, okf/distill, okf/specs, okf/lint]
---
```

Body: free prose and free markers (`<forbidden>`, `<mission>`, anything the author wants — the language does not own them), the `<workflow>` control block per `01-spec.md`, and `{{ ident }}` interpolation.

### Step file — `steps/<name>.qtm`

```yaml
---
description: Project the classification, then spawn the specialists.
needs: []
commissions: [okf/distill, okf/specs]
---
```

`description` makes steps searchable metadata (today `loops` indexes only frontmatter-carrying files, so steps are invisible to search — the single-step-lookup gap). `needs` lists the charter params this step's body interpolates; it is checked as a subset at preflight. A standalone `leap` on the step validates params against `needs` plus engine facts — one step, runnable outside its workflow, with a visible contract.

### Param types

| Type   | Rule                                                                                                     | Rejects                       |
| ------ | -------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `slug` | `^[a-z][a-z0-9-]*$`                                                                                      | traversal, injection carriers |
| `enum` | literal list, or derived from a load table's filenames                                                   | arbitrary strings in prose    |
| `path` | workspace-relative, normalizes without escaping the workspace root, existence checkable (`exists: true`) | redirection outside the tree  |
| `text` | free string, capped length; the explicit escape hatch, flagged in review                                 | nothing — use sparingly       |

Reserved identifiers: `okf`, `adrs` — always bound to engine facts, never declarable as params (E02). The render context is built by the engine after validation; shadowing is structurally impossible rather than spread-ordered.

### Composition — the load construct

The presets pattern, made structural:

```xml
<load select="lens" table="presets"/>
```

Preflight enumerates `presets/` in the same workflow directory; the option set is the file listing, and the selecting param's enum is checked against (or derived from) it. Dropping a new file in the directory is the open extension — the plumber's move; no registration, no string building. Flight: the validated value indexes the compiled table; a miss is a loud `not_found`; a hit splices the selected body in place (recursively preflighted, cycles rejected).

One construct covers presets (select a prose fragment), lens/mode variants (select a charter body — the `okf/distill` three-way `{% if %}` becomes three table files and one load), and shared fragments (fixed selection, no `select`). This is the inheritance replacement: Nunjucks gave template-level extension; the load gives file-level selection with a closed name set.

### Commissions

`commissions` is the callee allowlist: the workflows this file's steps may commission. Preflight checks each target exists in the render space. Today the list is advisory metadata — the agent still calls `leap` itself, so enforcement is the prose's; when routing becomes engine-owned (remote agents), the same list is the ACL with no syntax change. The okf chain — compiler commissions classify, distill, specs, lint — becomes a checkable graph edge set instead of prose mentions.

### Error catalog

Preflight (fail the build, never the flight):

| Code | Failure                                                                                                                                               |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| E01  | undeclared identifier in `{{ }}`                                                                                                                      |
| E02  | reserved name declared as a param                                                                                                                     |
| E03  | Nunjucks tag or filter in the body — template logic is rejected                                                                                       |
| E04  | non-empty body on a dynamic (non-inline) step                                                                                                         |
| E05  | interpolation inside a control attribute                                                                                                              |
| E06  | load table missing or empty                                                                                                                           |
| E07  | load cycle or self-reference                                                                                                                          |
| E08  | `select` target is not a declared param                                                                                                               |
| E09  | commission target not in the render space                                                                                                             |
| E10  | step `needs` not a subset of charter `params`                                                                                                         |
| E11  | base-name collision across extensions or roots (shadow)                                                                                               |
| E12  | frontmatter malformed — parsed with the datafile YAML parser, not the flat `meta()` key parser, which silently degrades block scalars to empty values |

Flight (loud rejections, `not_found`-shaped):

| Code | Failure                                                                                      |
| ---- | -------------------------------------------------------------------------------------------- |
| R01  | params fail validation: unknown key, missing required, type mismatch, path escape or missing |
| R02  | load selection misses the compiled table                                                     |
| R03  | dynamic step file absent (existing behavior, kept)                                           |

## Constraint compliance

| Constraint                                   | How the design meets it                                                                                                                                           |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Output must be the prompt (markdown + XML)   | the declaration layer is stripped at delivery; the body is the prompt; the cockpit's three instruments are untouched                                              |
| Just-in-time delivery is non-negotiable      | delivery mechanism unchanged; strengthened — dynamic steps have no body slot (E04), so nothing leaks ahead of its leap                                            |
| DX: reason in one file; LSP; visual designer | one file per concern; frontmatter is the typed surface for hover and diagnostics; the declared graph (workflow block, loads, commissions) is the designer's model |
| Prose and markers stay free                  | the language owns frontmatter, `{{ }}`, `<workflow>`, `<load>` — nothing else; forbidden/mission/role/frame pass through untouched                                |
| Single step runnable outside a workflow      | step files carry `description` (searchable) and `needs` (standalone param contract); `leap` by name+step already exists                                           |
| Engine sees available params                 | the declaration block is the contract; validation at the gate (R01)                                                                                               |
| Hooks, later                                 | hooks are engine-registered named functions invoked as declared edges — never free text in bodies (see roadmap)                                                   |
| Remote agents, later                         | commissions are the routing table; the graph is the ACL (see roadmap)                                                                                             |
| End-consumer language                        | three rules to hold: frontmatter declares, braces interpolate declared names, XML flies the loop; CUE-class expressiveness is deliberately absent                 |

## Migration

The lever already exists in the engine: `EXT = ['.qtm', '.md', '.njk']` with `.qtm` ranked first (`entries.ts`). A `.qtm` file beside a `.njk` of the same base name wins resolution today — no engine change is needed to start adopting file-by-file:

- per-file flip: drop `charter.qtm` next to `charter.njk`; the corpus renders the new file immediately;
- E11 turns the flip's main hazard (dual-extension shadow, F6) into a preflight error instead of a silent win;
- per-workflow, then per-corpus: each workflow migrates when its author moves it; no flag day;
- end state: preflight becomes a required gate in sync/CI; the Nunjucks environment remains only as the `{{ ident }}` interpolator with an engine-built context — tags and the custom loader override retire with the last `.njk`.

Hypothesis to validate during migration: every template-logic shape in the live corpus maps onto the load construct or disappears into variants. The corpus census (14 files carrying tags): if/else branching on `lens`, `mode`, and `kind` params (okf/distill charter and steps, core/workflow steps — variant bodies and prose-conditioned fragments); one param-built dynamic include (`presets.njk` — the select form); two static cross-workflow includes of `lean/handoff/_loader.njk` fed by `set` literals (the fixed form); one static cross-root include of `_os/interpreter.njk` (the fixed form, which also forces the multi-root provenance question). No shape needs general template computation. The bundle (not read here) is the remaining unknown; if its skill templates need computation, that computation moves engine-side into hooks rather than staying template-side.

## Worked example

The full translation lives at `examples/06-security/okf/compiler/` — charter plus six step files. Properties of the translation:

- every delivered byte is unchanged from the `.njk` corpus when params validate; all security gain lives in the declaration layer;
- `folder` becomes a declared, validated path param — the work item is a checked argument at the gate rather than conversational drift, closing F1/F2 for this workflow (an injected agent can no longer rebind `{{ okf }}` or pass an arbitrary `folder`);
- the four commission targets (classify, distill, specs, lint) are declared, giving preflight E09 edges and the LSP/designer graph;
- the six dynamic steps carry `description` metadata, making them searchable and hoverable;
- the inline steps (classify, route, check, recheck, aggregate) stay inline in the charter verbatim — the grammar did not change.

The one pattern the compiler corpus does not exercise is param interpolation and loads; the handoff presets translation, for reference:

```yaml
---
description: Presets set reader expectations.
params:
  lens:
    type: enum
    table: presets
    required: false
---
```

```xml
Presets set reader expectations.
They define a fidelity floor and direction.
They do not set a ceiling or headings.

<load select="lens" table="presets"/>

Otherwise, continue with your own lens.
```

`{{ lens }}` prose elsewhere interpolates the validated value; the enum is the directory listing; `lens: " ../../etc" ` is an R01 rejection at the gate instead of an include-path construction. F3 and F4 have no remaining surface: no tags to abuse, no string-built names, and the loader override retires.

## Roadmap, security-annotated

- LSP: hover renders a step through the same flight renderer with declared defaults; diagnostics are the error catalog. The LSP is also the review surface — prompt diffs become visible artifacts, which is the F6 remedy in tooling form.
- Hooks: a hook is an engine-registered named function invoked as a declared edge (the load/commission vocabulary), validated at preflight. No free function calls in bodies; no runtime code execution in the template layer; hook capabilities are declared where the edge is.
- Remote agents: routing becomes engine-owned, and `commissions` becomes the enforced ACL — an injected compiler agent can reach distill and specs and nothing else. Provenance marks (root, tier) travel with each fragment, making F5's trust tiers visible to the receiving side.
- Visual designer: renders the declared graph; round-trips through the same files, so the diagram and the prompt cannot diverge (P1).

## Open questions

- Enforcement horizon: until routing is engine-owned, `commissions` and `needs` are advisory to a compromised agent. Is a step-scoped session (the engine tracking current step per flight and mediating leaps) worth building first, or does the LSP-era corpus discipline suffice?
- `text` params: the escape hatch accepts injectable content by design. Policy question — cap, provenance-mark, or forbid in tier-2-reviewed workflows?
- Root conflicts: E11 makes cross-root shadowing an error; the escape is an explicit pin manifest per project. Is that the right ergonomics for the dogfooding repo, which legitimately shadows bundle workflows via sync?
- The `at` form: free-form entry loading is DX-valuable and reach-risky (F12). Restrict to declared addresses per workflow, or leave open with provenance marks?
- Return contracts: commissions carry params out; contracts flow back (the classification contract, Index Deltas). Should returns be typed declarations too, making the delegation graph bidirectional?

## References

- `docs/261210-01-control-grammer/01-spec.md` — grammar contract
- `apps/loop/src/tools/loop/leap.ts` — F1 (render spread), F3 context, F8, `not_found` semantics
- `apps/loop/src/tools/loop/schemas.ts` — F2 (param record)
- `apps/loop/src/tools/loop/entries.ts` — F5 (roots), F6 (EXT rank, first-root-wins), `.qtm` precedence lever
- `apps/loop/src/tools/loop/loops.ts`, `apps/loop/src/core/ranker.ts` — F7 (body indexing, weights)
- `apps/loop/src/core/renderer.ts` — F4 (loader override, `autoescape: false`)
- `apps/loop/src/core/markdown.ts` — flat frontmatter parser, block-scalar degradation (E12 rationale)
- `apps/loop/src/core/datafile.ts` — the existing YAML/TOML parser the declaration layer reuses
- `.agents/quantm/workflows/okf/compiler/` — the worked example source
- `.agents/quantm/workflows/okf/distill/charter.njk` — F11 evidence (hand-rolled param validation)
- `.agents/quantm/workflows/lean/handoff/steps/presets.njk` — F3 evidence (dynamic include)
- `.agents/quantm/workflows/lean/bugfix/steps/handoff.njk`, `.agents/quantm/workflows/lean/code/steps/handoff.njk` — set-literal include pattern
- `.agents/quantm/workflows/core/workflow/charter.njk` — F4/F11/F13 evidence (cross-root `_os` include, prose param contract)
- `.agents/skills/qtm/references/inline.md` — cockpit: prose discipline sites (params, did-you-mean)
- `examples/06-security/okf/compiler/` — this report's translation
