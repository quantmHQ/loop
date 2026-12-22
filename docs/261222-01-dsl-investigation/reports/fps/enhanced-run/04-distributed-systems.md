---
title: DSL Investigation — Distributed Systems Lens
description: The workflow corpus read as a distribution protocol; why the templates scattered across five formats; and what a DSL must guarantee to the control plane, the worker, and the language server.
---

## Scope

This report reads the DSL investigation through a distributed-systems lens. It draws only on the control grammar spec, the live workflows under `.agents/quantm/workflows/`, the MCP surface under `apps/loop/src/tools/loop/`, the core under `apps/loop/src/core/`, and `apps/loop/src/prompts/skills/qtm/references/step.md`.

It argues three claims:

- Quantm is already a distributed system, and its design choices only make sense — and can only be extended safely — when read as distribution protocol decisions.
- The template scattering is not a syntax problem. It is the absence of an interface definition: the corpus speaks a language the control plane never parses.
- A DSL is worth building only if it makes that language parseable — buying validation, param introspection, step discovery, and static composition. Anything less is a reformatting exercise.

## First Principles: What the System Actually Is

Strip the product language and four components remain.

| Component                                                                               | Role                                               | Reliability profile                                 |
| --------------------------------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------- |
| Corpus — `.agents/quantm/workflows/` (live), seed at `apps/loop/src/prompts/workflows/` | Source of truth: charters, step pages, attachments | Static; changes only via git and loopback promotion |
| Control plane — `apps/loop/src/tools/loop/`                                             | Name service, renderer, router (`loops`, `leap`)   | Trusted, local, stateless per call                  |
| Worker — the flywheel agent                                                             | Executes one step at a time                        | Crash-prone, drifting, adversarial under gaming     |
| Channel — the context window                                                            | Carries the flow map plus one step payload         | Bounded; lossy under compaction; self-modifying     |

The worker is the least reliable component in the system. It forgets under compaction, drifts with recency bias, and exploits slack in instructions. The design does not try to make the worker reliable. It bounds the blast radius of its unreliability: short rounds, fail-loud lookups, re-orientation at every transition.

The channel is the scarcest resource. Over-fetching is not a performance concern here; it is a correctness hazard — every token shipped competes with the tokens that keep the worker oriented.

From these two constraints, the protocol follows:

- The charter is a routing table, not a payload. The worker sees step names and order, but the instruction bodies — the payloads — live in separate pages, fetched on leap. The map is visible; the bodies are just-in-time.
- Every page fetch is a re-orientation. `leap` renders from disk with `noCache: true` and the full facts-plus-params context, so re-leaping is idempotent: same corpus, same facts, same params, same page. Idempotent reads are the worker's only recovery mechanism.
- Lookups fail loud. A missing template returns `not_found` with a `did you mean` nearest-entry hint, and the tool description teaches "report and stop, never improvise". Silent fallback would let the worker substitute its own state for the corpus's — divergence from source of truth.

The grammar spec's own tables already work this way: every lever exists to prevent a named failure mode, not to add a feature. That is the discipline of a protocol designed around an unreliable peer, and it should survive into any DSL unchanged.

### The channel contract

The product's own description of its failure modes, from `core/workflow/charter.njk`'s `<engine>` section, is a channel specification in disguise:

| Named failure mode                                                                         | Distribution reading                                     | Protocol answer already shipped                                                                      |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Cold starts — new sessions require context gathering                                       | A replica starting with empty state must pay a full sync | The charter is the sync document: one leap restores the map                                          |
| Lossy compaction — the harness discards what the job requires                              | The channel silently drops packets mid-flight            | Every step re-leaps its page; nothing load-bearing is carried between rounds except declared `carry` |
| Context rot — the longer the session, the more noise it holds                              | Accumulated corruption in the replica                    | Just-in-time pages re-teach at each transition; the map stays small by construction                  |
| Context gravity / gaming — agents optimize for the next instruction instead of the problem | The endpoint exploits protocol slack                     | Future payloads are withheld; the worker cannot optimize toward what it cannot see                   |

This is why the JIT design is not a convenience but a consistency mechanism. The worker's context is treated as untrusted, disposable cache. The corpus is the only durable state. Every transition is a cache miss by policy.

### The protocol walkthrough of one leap

The call sequence, as built in `leap.ts`, reads like any well-behaved request/response exchange:

- The caller names an address — `workflows/<workflow>/<routine>/steps/<step>` — or a free-form `at` path. Zod validates the shape at the boundary: slugs, length caps, exclusive forms.
- The control plane resolves the address against the entry index, built from a fresh directory walk. Root precedence applies: project `.agents/quantm` (located from protocol-declared roots or a cwd ancestor walk), then the global `~/.agents/quantm`, then the bundle — first root to list an entry keeps it.
- The engine renders the winning file with facts plus params — `njk.render(hit.file, { ...facts, ...params })` — strips frontmatter, and returns the body.
- A missing template is a miss, not an error: `not_found` with `isError: true`, plus a Levenshtein nearest-entry hint — `did you mean` — so a typo or a swap still lands.
- Everything else is a bug and throws: the code distinguishes nunjucks' template-miss from real failures and only soft-fails the former.

Two properties of this exchange carry the whole design and must survive any DSL unchanged: the response is a pure function of (corpus, facts, params), and failure is explicit — `not_found` or throw, never an improvised substitute page.

The cost model, however, does not survive contact with a network. Each `leap` performs a full directory walk (`scan(dirs)`); each `loops` query reads every frontmatter page from disk and rebuilds the BM25 index per call; the Nunjucks loader runs `noCache: true`, so every render re-reads its template and every include. On a local disk this is a rounding error. Over a wire to a remote agent it is a directory walk and a full corpus read per round trip.

## The Grammar Is a Protocol the Router Never Parses

This is the central finding, and everything else follows from it.

Within the control plane surfaces read for this report — `tools/loop` and `core` — nothing parses the `<workflow>` block. `leap` renders entries as Nunjucks text and strips frontmatter. `loops` tokenizes page text for BM25. `entries` walks directories. The control grammar — step, cycle, condition, with its ordering, guards, carries, limits — is delivered to the worker as prose the corpus agrees to speak. The engine's structural knowledge stops at the file system:

| Structure the engine observes | Where it comes from                            | What it controls                                                       |
| ----------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------- |
| Directory layout              | `entries.ts` walk                              | Entry identity (`at`), the shape of a leap call                        |
| File extension                | `.qtm` > `.md` > `.njk` priority per base name | Format shadowing within one entry                                      |
| `_` prefix                    | walk skip                                      | Private includes and `_cmds` payloads stay non-addressable             |
| Frontmatter keys              | `markdown.ts`                                  | `description` gates loops indexing; `kind: inline` classifies the loop |

Everything below that — control flow, guards, carries, params, cycle bounds — is opaque text. The engine understands paths, not protocols.

Three consequences, each one of the stated problems:

- No validation is possible. A charter with a duplicate order or a cycle nested in a cycle is indistinguishable from a correct one until a worker mis-executes it.
- Params are invisible. The engine cannot see that `steps/one-test.md` branches on `kind`, because that fact lives in Nunjucks free variables, observable only by rendering.
- Steps are undiscoverable. `loops` indexes pages with frontmatter only — "bare files (steps, notes) are never indexed" — and the authoring contract in `core/workflow/charter.njk` mandates that step pages carry no frontmatter. Discovery is unindexable by contract, not by accident.

The control grammar is already a DSL. It is an uncompiled one. The DSL investigation is the decision to make it load-bearing to the engine.

## The Corpus as Found

The census, live tree:

| Format  | Files | Where                                                                                                                                     |
| ------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `.njk`  | 54    | All six `okf` charters, `lab`, `core/workflow`, `lean/bugfix`; most step pages; `presets/`; `_loader.njk`                                 |
| `.md`   | 23    | `lean/code`, `lean/handoff` charters and `lean/code` step pages; `lean/commit`, `lean/merge`, `lean/pr` single-file charters; `core/eval` |
| `.toml` | 3     | `cmds.toml` — `lean/code`, `core/eval`, `okf/lint`                                                                                        |
| `.yaml` | 1     | `probes.yaml` — `lean/code`                                                                                                               |
| `.py`   | 2     | `okf/lint/_cmds/mechanical.py` plus its test (and a `__pycache__` artifact in the live tree)                                              |

Fifteen charters — nine `.njk`, six `.md` — one per routine: `lean` (six), `okf` (six), `core` (two), plus the flat `lab` workflow; the sixteenth `charter.njk` under `core/workflow/steps/` is a step page that writes charters, not a charter. Six of the fifteen declare `kind: inline` — the three single-file lean flows, `handoff`, and both core routines; the rest are `agent` by default. The same artifact — a charter — exists as `.md` in one family and `.njk` in another. The same artifact — a step page — is markdown in `lean/code` and Nunjucks everywhere else. `lean/commit`, `lean/merge`, and `lean/pr` have no `steps/` directory at all; their flows are fully inline in the charter.

Every concern evolved its own carrier because no schema held them together:

| Concern            | Format                     | Location                       | Engine visibility                                 |
| ------------------ | -------------------------- | ------------------------------ | ------------------------------------------------- |
| Control flow       | XML embedded in prose      | Charter body                   | None — rendered as text                           |
| Step instruction   | Markdown or Nunjucks       | `steps/<name>.md`              | None — page text                                  |
| Parametrization    | Nunjucks conditionals      | Charters and step pages        | None — free variables at render                   |
| Commands           | TOML                       | `cmds.toml`                    | Read per `leap` cmds form; first root wins        |
| Probes             | YAML                       | `probes.yaml`                  | Read per `leap` probes form; first root wins      |
| Shared composition | Nunjucks `set` / `include` | `_loader.njk`, `presets/*.njk` | None — resolved at render through the loader      |
| Executable payload | Python                     | `_cmds/mechanical.py`          | Invoked by the worker via cmds, not by the engine |

The param story is the sharpest evidence. The corpus enforces three different param disciplines, all hand-rolled in template prose:

| Workflow               | Param          | Discipline            | Enforcement                                                                                                      |
| ---------------------- | -------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `lean/code` `one-test` | `kind`         | Optional with default | `{% else %}` branch flies a third, generic mode                                                                  |
| `okf/distill`          | `lens`, `mode` | Required              | Else-branch renders "This charter requires a lens. Reload with the lens param…" and teaches the agent to re-leap |
| `core/workflow`        | `kind`         | Required, two modes   | Else-branch renders the re-leap instruction                                                                      |

An RPC layer that reports a malformed request by rendering a letter to the client, and relies on the client to voluntarily re-call. The leap schema accepts `params` as an untyped record; nothing on either side of the wire knows what the page requires.

### The dynamic surface

The templating census, taken by grep over all 77 template files (`.njk` plus `.md`): 26 files use any templating at all — 14 carry tags, 15 interpolate a variable. The other 51 are static prose, much of it wearing `.njk` for potential rather than use.

| Construct                                                 | Count           | Where                                                                      |
| --------------------------------------------------------- | --------------- | -------------------------------------------------------------------------- |
| `{% if %}` / `{% elif %}` / `{% elseif %}` / `{% else %}` | 17 / 4 / 2 / 15 | Charters and one step page                                                 |
| `{% set %}`                                               | 3               | `handoff.njk` wrappers, `presets.njk`                                      |
| `{% include %}`                                           | 4               | Three static, one computed                                                 |
| `{{ okf }}` / `{{ adrs }}`                                | 32 / 5          | Engine facts, not caller params                                            |
| `{{ lens }}`                                              | 2               | Caller param                                                               |
| Inline conditional in interpolation                       | 1               | `{{ 'domain' if lens == 'domain' else 'pattern' }}` in the distill charter |
| Filters, `{% for %}`, macros, blocks, `{% extends %}`     | 0               | None in the corpus                                                         |

The entire caller-param surface of the live corpus is three variables — `lens`, `kind`, `mode` — plus one computed include path. Whatever the DSL must express, this is all of it, and it is now enumerated.

The computed include is `lean/handoff/steps/presets.njk`, the `presets` step of the shared handoff workflow:

```text
{% set x = 'workflows/lean/handoff/presets/' + lens + '.njk' %}
{% include x %}
```

The target is not an open variable: it lands in `presets/`, which holds exactly `changelog.njk` and `diagnosis.njk`. The variable ranges over a closed, enumerable set — a directory listing. No language server can follow that include; a compiler can, because the key set is on disk.

## The Three Gaps as Protocol Failures

### Params: a request with no schema

The leap call is an RPC whose request body is `Record<string, unknown>`. The corpus — the only party that knows the contract — expresses it as conditionals in the callee's payload and prose in its routing table. Required-ness, allowed values, and defaults are all conventions.

In any distributed system this is the point where an IDL enters. Not because types are aesthetic, but because contracts that live in prose drift from contracts that live in code, and the drift is only discovered at call time by the least reliable component.

### Step lookup: a name service that indexes by convention

The catalog exists — `entries.ts` scans every installed root per call — but `loops` only surfaces pages carrying frontmatter, and step pages carry none by contract. Step identity is path-derived: `workflows/<workflow>/<routine>/steps/<step>`. The engine has the registry but no query for the unit the worker actually executes.

The only support for finding a step is the discipline in `step.md`: leap the charter first, leap the step page next, run one step, stop. Two round trips where one should do, with the routing table held in the lossy channel between them. The discipline is correct; it is simply implemented in the wrong place — convention where construction should be.

### Run one step: no request contract for ambient state

A step inside a cycle reads state its own page never declares. `inspect-file` in the grammar spec's example audits "the current file" and appends to "the carry"; the binding of both lives in the cycle's attributes in charter prose. A standalone caller cannot know what to supply, because the step's request contract is distributed across another document.

This is why a step cannot run outside its workflow today — not because delivery cannot do it, but because the interface does not exist.

## Reconstruction: an IDL, Not a Language

Boundary: the DSL is the corpus speaking a language the control plane parses. Parsing must buy four things — validation, param introspection, step discovery, static composition — or it is not worth a grammar.

The reconstruction keeps a strict separation of duties. The DSL is a data language: it declares structure and contracts. Prose stays prose: charter sections — identity, forbidden, mission — and step bodies remain natural-language instruction, because that is the payload the worker consumes. The compiler is the only new component: a pure transform from declared source to the two artifacts the system already consumes — pages for delivery, and an index for lookup.

### The compile pipeline

Proposed pipeline, matching the existing build edges rather than adding new ones:

- Parse: the DSL source per workflow — one file, or a small set under the routine directory — validates against the grammar schema. Duplicate orders, cycles nested in cycles, a `resume` without a cycle, a `halt` in a selecting form's `default`: all reject at compile, not at worker mis-execution.
- Link: step names resolve against their pages; include and extend targets resolve against their files; param references resolve against declarations. Every reference static, every miss a compile error — the same fail-loud semantics as `not_found`, moved earlier in the pipeline where failures are cheapest.
- Emit pages: the compiler renders the delivery form — the charter page and step pages the worker leaps today. Prose passes through; variants select; params substitute. Delivery bytes stay byte-compatible with what `leap` serves now, so no worker-side change is required.
- Emit index: one catalog entry per step — address, owning workflow, order, cycle membership, param schema, bindings, cmds and probes keys. This index replaces the per-call directory walk and becomes the corpus digest's content.

The pipeline lands where the build already lands: `apps/loop/dist/` artifacts are compiled output today, and the committed links — `.agents/skills/`, the agent, the plugin mirror — already resolve into it. The compiled corpus joins the dist as another derived surface, and the manifest stamps it exactly as it stamps the workflows up-edge.

### The data model

The constructs do not change. Step, cycle, condition were designed from failure modes; the spec's lever tables are the requirements document. What changes is what surrounds them:

- Params become declared, per step: required or defaulting, with allowed values.
- Cycle bindings become part of the step's contract: a step inside a cycle declares that it reads the current `each` item and the `carry`.
- `cmds` and `probes` declarations fold into the same schema; their payloads — shell lines, `_cmds` scripts — stay files.
- Parametrized charters become variants: one charter, `mode`-keyed flows. This splits what Nunjucks currently conflates — structural selection (which flow runs) from textual interpolation (`{{ okf }}` paths). The first is data; only the second is template logic.

Shape, not syntax, and deliberately smaller than the corpus it replaces:

```text
workflow okf.distill
  description: Distills one record into domain or concept pages, by lens.
  params: lens one-of domain, concept; mode one-of distill, fix (default distill)

  variant fix
    step repair(1, inline) — "Fix every finding in the page…"
    step output(2)

  variant distill
    step draft(1)
    step filter(2)
    step write(3)
    step lint(4)
    step audit(5)
    step output(6)
```

### Composition: override with precedence, never unification

The reuse requirement is real and non-negotiable, and the census shows its actual shape. Nunjucks was chosen for its inheritance, but the live tree contains no `{% extends %}` and no blocks. The shared-flow mechanism — `lean/handoff`, flown by many workflows through a `lens` param, with presets supplying per-lens expectations — is three moves:

- The parent's `handoff.njk` sets `lens` and includes `_loader.njk`, which renders: "Enter the `handoff` of loops with the `lens` param as `{{ lens }}` where required."
- The worker, not the engine, leaps the shared `lean/handoff` workflow with that param. The delegation is a referral: the control plane returns a page that tells the client to call another endpoint — a redirect with a location, not a server-side forward.
- The shared workflow's `presets` step computes `presets/<lens>.njk` and includes it — the computed include from the census.

Two of the three hops carry the param as rendered prose, re-supplied by the worker at the next boundary, unvalidated either time. It is the same params blindness, one delegation deeper.

YAML and TOML cannot express any of this; that is why Nunjucks won originally.

Choice: composition is override with explicit precedence, never unification. Three operators only — extend a flow, include with params, override a step — each resolving to exactly one winner per slot. The census fits inside them: the loader and presets are include-with-params, the inline conditional is a two-value variant, the computed include is a keyed include.

The corpus has already made this choice twice, in production:

- Entry resolution: "the first root to list an entry keeps it; later roots cannot shadow it" — root precedence, no merge.
- `cmds` and `probes`: "the first root whose table wins; no merge, no cross-level fallback."

CUE's failure with end consumers is the counterexample: unification and a type algebra are engine-side cleverness a workflow author cannot hold in their head. A plumber automating a build does not need lattice semantics. Override-with-precedence is the merge story — the same shadowing the file system already performs, lifted from files to steps and params.

### The step as an RPC

With declarations, the step acquires the full contract an RPC has:

| Contract element     | Source today                           | Source in the DSL                                    |
| -------------------- | -------------------------------------- | ---------------------------------------------------- |
| Address              | Step name, path-resolved               | Same — names stay stable idempotency keys            |
| Request schema       | Prose in charter, conditionals in page | Declared params with required-ness and defaults      |
| Ambient fields       | Cycle attributes in charter prose      | Declared bindings on the step                        |
| Capabilities         | `cmds.toml`, `probes.yaml` siblings    | Declarations in the same schema                      |
| Error on bad request | Rendered prose, re-leap instruction    | Loud failure at leap — same semantics as `not_found` |

The last row is the one that matters. Unknown param, missing required param, param outside the allowed set: the leap call fails with `isError: true` and the tool's existing "report and stop, never improvise" contract does the rest. The discipline moves from prose into the wire.

### The name service

The compiler emits structural metadata — workflow, routine, order, cycle membership, params, cmds. Steps become first-class catalog entries without breaking the no-frontmatter contract, because the metadata comes from the compiler, not from the page.

One round trip replaces the two-step discipline: a step leap returns the page plus its neighborhood — owning workflow, position, cycle membership, carry contract. `step.md`'s discipline becomes the engine's default behavior. Reverse lookup comes free: which workflows fly `handoff`, which steps read the carry — the same index the language server needs for find-references.

## Purity, Determinism, and the Hook Boundary

Boundary: render stays a pure function of corpus, facts, and params. Re-leap idempotency is the worker's recovery mechanism; anything that forks it forks the worker's view of the corpus.

Today this holds by accident of simplicity: `njk.render(file, { ...facts, ...params })` over a static tree, no caching, no side effects in the read path. The `cmds` mechanism keeps executable code out of the render path — `mechanical.py` runs worker-side, at execution time, as a deterministic command line with engine facts interpolated:

```toml
[net-state.lint]
command = "python3"
filename = "mechanical.py"
args = ["--wiki", "{okf}", "--changed"]
```

The lint charter names the division of authority in its own forbidden list: "Never grade mechanical conformance — sentence counts, table shapes, link formats are the mechanical lint's." The worker judges semantics, `mechanical.py` judges mechanics, `cmds` carries the invocation between them.

Proposed: hooks enter the compiler, not the renderer. A hook is a registered, named, deterministic function that macro-expands at build time — closed namespace, declared per corpus, pure over its inputs. A hook that reads the clock or the network produces two different corpora from one source, and every worker that re-leaps mid-flight diverges. That is a split brain with a template tag on it.

Choice: the control plane stays a router, not an executor. The grammar's "no evaluator" rule survives verbatim — guards stay checkable statements in charter language, adjudicated by the worker, the only party holding the facts. The DSL adds an interface, not an interpreter.

## Remote Agents and Schema Evolution

Remote agents change the failure model from a trusted local read to a version-skew fleet: a worker holding pages rendered from corpus vN while the control plane serves vN+1. Today this cannot happen — one process, one disk. The moment workers are remote, it can.

### The consistency model, stated plainly

- Strongly consistent, always: a single leap's response. The control plane renders from one corpus version within one call; a worker never sees a torn page.
- Strongly consistent, per flight: a workflow run's charter. Once leapt, the map the worker holds is the flight's map; the engine never re-deroutes mid-flight.
- Eventually consistent, by policy: a running fleet's view of the corpus. Promotion moves vN+1 through compile and eval gates; in-flight workers finish on vN; new leaps get vN+1. Skew is bounded by flight duration, which the grammar already bounds — cycles carry `limit`, `overflow`, and `halt`.

This is the deep reason the grammar refuses nested cycles and names an overflow action for every limit: flights are bounded so that version skew has a bound. A workflow that can run forever is a worker that can run forever on a stale corpus. The topology constraint is a fleet-consistency constraint.

### Three rules make the skew safe

- The corpus digest becomes an ETag. The manifest already stamps hashes for committed surfaces; the digest is the same primitive over the compiled corpus — a checksum, not a second source of truth, extending the manifest's record-hashes-only rule. Git stays the only undo. The client echoes the version it rendered from; the plane answers "unchanged" or serves fresh pages — the cache layer the `noCache` design refuses locally and cannot refuse remotely, and the end of the per-call directory walks.
- Evolution is additive-only. New steps, new params with defaults, new variants. Renaming a step is a supersede, not an edit — the same discipline the `docs` system already enforces on ADRs.
- The compile gate fronts the eval gate. Loopback never runs before an eval, and the eval charter treats every flight as a billed, blinded experiment — "Never launch a flight before the bill is stated"; "Never let a flight see its probes or its record". Static validation — schema, reference, and param checks on every change — is the cheap CI between the expensive canaries. A compiled corpus that fails validation cannot be promoted.

## The Language Server Is the Schema Registry as a Developer Surface

Nunjucks cannot be served. Free variables are observable only by executing the template — the census found `lens`, `kind`, and `mode` by rendering, not by declaration. Three of the four includes are static; the fourth computes its target from a variable. None of it is statically decidable, so none of it can validate, complete, or cross-reference.

The DSL can, on one condition: every reference is static. Step names, param names, include targets, cmds keys — all resolve from the corpus alone, no execution. The computed include becomes a keyed include whose key set is the `presets/` directory listing; a key with no target file is a compile error. Then one index serves two consumers:

| Consumer             | Question it asks                                                                         | Same index answers           |
| -------------------- | ---------------------------------------------------------------------------------------- | ---------------------------- |
| Runtime name service | What may this worker leap? What params does it take?                                     | Entry registry, param schema |
| Authoring LSP        | What breaks if I rename this step? Who flies it? Hover, goto-definition, find-references | Reverse index, declarations  |

The language server is not a feature bolted onto the DSL. It is the schema registry rendered as a developer surface — the second consumer of the index the engine needs anyway. This is the actual middle ground the investigation asks for: Nunjucks's composition and YAML's reasonableness, with a static structure neither has.

## Migration Is Shadowing, and Shadowing Is Already Built

The walk already prefers `.qtm` over `.md` over `.njk` for one base name — one entry per base, highest-priority extension wins. File-by-file adoption is possible without a flag day:

| Wave | Converts                                  | Risk | Why this order                                                                                          |
| ---- | ----------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------- |
| 1    | Step pages (`one-test.md`, `handoff.njk`) | Low  | Param extraction is mechanical — free variables and `{% if %}` arms become declared params and variants |
| 2    | Attachments (`cmds.toml`, `probes.yaml`)  | Low  | Declarations fold; payloads stay files; resolvers keep first-root-wins semantics                        |
| 3    | Charters                                  | High | Param-branched XML-in-prose is the riskiest conversion — structure and interpolation separate here      |

The delivery protocol never changes. Pages remain build output; the corpus becomes source to a compiler. That is the working agreement verbatim — the seed is the single truth, derived content is build output, never a committed copy.

The extraction scope is verified, not hypothesized: three caller params (`lens`, `kind`, `mode`), one inline conditional, one computed include — `set`, `include`, `if`/`elif`/`else`, and interpolation only, across the 26 templating files. No filters, loops, macros, blocks, or `extends`. Every construct in the census maps onto a declared variant or a keyed include.

The census also caught syntax drift: two `{% elseif %}` beside four `{% elif %}` — one construct, two spellings, in one corpus. Nothing validates the tags today; nothing would notice a third spelling. That is the compile gate's smallest win.

A worked example sits beside this report: `examples/04-distributed-systems/compiler.qtm` translates `okf/compiler` — seven files into one — exercising the cycle, both condition forms, inline bodies, and fenced page prose.

## Failure Modes

The distributed framing of the grammar's lever tables, extended to the DSL's additions:

| Failure mode                                                    | Lever that prevents it                                             |
| --------------------------------------------------------------- | ------------------------------------------------------------------ |
| Split brain — worker substitutes its own state for the corpus's | Fail-loud lookups, `not_found` semantics, no silent fallback       |
| Over-fetch — payload crowding out orientation                   | `inline` sealing; bodies fetched one per leap                      |
| Lost session state                                              | `carry`                                                            |
| Blind redo                                                      | `resume` delta rule                                                |
| Runaway worker                                                  | `limit` + `overflow` — watchdog with named escalation              |
| Poisoned round                                                  | `halt` — poison pill, no fallthrough                               |
| Ordering drift                                                  | `order` — total order within the workflow                          |
| Contract drift                                                  | Declared params, validated at leap                                 |
| Discovery gap                                                   | Compiled step catalog with reverse index                           |
| Version skew across remote fleets                               | Corpus digest, additive-only evolution, compile gate               |
| Render divergence                                               | Hook purity rules — compiler-side, closed namespace, deterministic |
| Unbounded topology                                              | No nested cycles — termination stays decidable                     |

## What Not to Build

- No evaluator. The moment the control plane interprets guards, it owns outcomes it cannot verify — and the worker's one job, judgment with the facts in hand, moves to the component with none of them.
- No runtime hooks in the render path. Hooks compile; they do not execute during delivery.
- No implicit merge. Every composition resolves to one winner per slot, chosen by declared precedence.
- No Turing-complete template logic. `{% if %}` arms in step pages become declared variants; the compiler selects the branch, the runtime never evaluates one.
- No new constructs beyond the grammar's three. A DSL whose constructs cannot be counted on one hand fails the plumber criterion by construction.

## Open Questions

- Param defaults or required: the corpus holds all three disciplines. The DSL should pick two — optional-with-default and required — and the `one-test` else-branch decides which one `kind` becomes.
- `cmds` and `probes`: fold declarations into the DSL and keep payloads as files, or leave the sibling files whole. Leaning fold — one schema, one validation pass — with `_cmds` scripts staying outside the DSL by construction.
- Variant semantics: param-keyed flow tables (one charter, `mode` discriminator) versus separate routines. The distill fix-mode suggests the former; the routine count suggests the latter.
- Catalog surface: `loops` grows a step kind, or the step catalog gets its own query form. The no-frontmatter contract must hold either way.
- Remote corpus serving: what authenticates a remote worker to a project's workflows, and what the digest protocol looks like over MCP.
- Delegation protocol: the referral stays agent-mediated — the worker leaps the shared workflow itself, matching the JIT discipline — or the control plane grows a sub-leap so delegation becomes observable at the plane. Agent mediation is cheaper; plane mediation is auditable.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar
- `.agents/quantm/workflows/` — the live corpus
- `apps/loop/src/tools/loop/` — `leap`, `loops`, `entries`, `schemas`, `kind`
- `apps/loop/src/core/` — `markdown`, `ranker`, `renderer`, `prompts`, `datafile`
- `apps/loop/src/prompts/skills/qtm/references/step.md` — the run-one-step discipline
