---
title: DSL Investigation — Security
description: First-principles security analysis of the control grammar, the template layer, and the enhanced-run surface; requirements the DSL must satisfy.
---

# Security

## Scope

- Lens: security. Strand: enhanced run — running a single step outside its workflow, looking steps up, and making params visible to the engine.
- Worked example: `examples/06-security/` translates `okf/compiler` into the proposed authoring format — the requirements below, seen in practice.
- Sources: the control grammar spec, the live workflow corpus under `.agents/quantm/workflows/`, the `leap`/`loops` MCP surfaces, the compiler core, and the run-one-step reference. No other code was read.
- Method: deconstruct the system as an authority pipeline, locate each trust boundary in the read code, derive the threat model from those boundaries, then reconstruct the security requirements a DSL must satisfy.

The question this report answers: what must the DSL own for the system to be defensible, and what does it cost.

## First Principles

### The compiler whose output is executed

Quantm compiles text into instructions, and the executor of those instructions is an LLM holding the user's authority: terminal, filesystem, git, network. The pipeline is:

```text
corpus → compile (render + facts + params) → deliver (leap) → interpret (agent) → act (host)
```

Every classical security property reduces to one invariant here: **instruction integrity** — the text the agent trusts must remain attributable to the corpus author, unmodified by anything the author did not authorize.

The compiler is unusual in two ways. Its output is not sandboxed — instructions execute with full user authority. And its source language is trusted by default — corpus files are templates, sidecars, and prose that the engine neither validates nor contains.

### Assets

| Asset                                        | Holder                                    | Loss condition                                      |
| -------------------------------------------- | ----------------------------------------- | --------------------------------------------------- |
| Agent authority (terminal, FS, git, network) | the host session                          | instructions hijacked by a non-author               |
| Corpus integrity                             | git and the sync edge                     | unauthorized mutation between stamp and render      |
| Instruction integrity                        | the render and deliver path               | param or fact substitution, unbounded include reach |
| Engine availability                          | the MCP server                            | render amplification, unbounded rebuild             |
| Host layout confidentiality                  | facts (`okf`, `adrs`) rendered into pages | disclosure to remote parties                        |

### Actors and trust boundaries

Actors, in order of distance from the host: the workflow author, the corpus, the delivery channel (git plus sync), the engine, the MCP client, the agent, the host.

Four boundaries carry security weight:

- Authorship — who may write corpus files.
- Delivery — how corpus files reach the engine.
- Render — what enters the compiled prompt: engine facts and client params.
- Execution — what the agent may do; mediated only by `<forbidden>` prose and step instructions.

Boundary: the render boundary is the only one with an untrusted input today — MCP params, an open record validated by nothing.

Boundary: the execution boundary has no engine-side mediation. The grammar spec states "There is no evaluator"; control integrity is model fidelity.

## The Current Topology

### Pipeline stages

| Stage           | Construct                 | Security-relevant behavior                                                                                         |
| --------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Root resolution | `entries.ts` `roots()`    | protocol-declared roots, then cwd walk, then home, then the bundle; first root wins an entry                       |
| Discovery       | `walk`                    | skips `_`-prefixed files and `agents`/`skills`; extension precedence `.qtm` > `.md` > `.njk`                       |
| Render          | `renderer.ts`             | Nunjucks with `autoescape: false`, a custom loader resolving `./` and `../` targets file-relative, `noCache: true` |
| Delivery        | `leap.ts`                 | slug-validated names; renders the resolved file with `{ ...facts, ...params }`; strips frontmatter                 |
| Sidecars        | `cmds`/`probes` resolvers | first root wins, no merge; `filename` joins `_cmds/`; `{okf}`/`{adrs}` substituted from engine facts               |
| Search          | `loops.ts`                | BM25 over frontmatter-carrying pages only; bare step pages are never indexed                                       |
| Control         | the grammar spec          | conditions are checkable statements interpreted by the agent, never expressions                                    |
| Single-step run | `step.md`                 | discipline — leap the charter, leap the step, run one step, stop; no engine mechanism                              |

### Two namespaces, not one

The deliverable namespace and the render-reachable namespace differ. `scan` excludes the bundled root via `installed()` and skips `_`-prefixed files, so `_cmds/`, `_loader.njk`, and `_os/` are not entries `leap` can deliver. The render environment is built over the full roots, which include the bundle — that is how `{% include '_os/interpreter.njk' %}` in `core/workflow/charter.njk` resolves at all.

Consequence: an include can pull into a delivered page any file the loader can reach, including files the entry namespace deliberately refuses to deliver. The boundary between "content" and "infrastructure" exists in discovery but not in rendering.

### What holds today

- Path metacharacters cannot cross the tool boundary. `SLUG` (`^[a-z][a-z0-9-]*$`) governs `name`, `routine`, `step`, and every `at` segment, so traversal via the leap call is not available.
- No expression evaluator exists to subvert. Guard and closure statements are interpreted by the agent, so the engine holds no eval-shaped code.
- The one hook in the corpus is disciplined. `mechanical.py` is standard-library only, invokes git through argument arrays, and writes nothing.
- Delivery fails loud. `not_found` carries `isError: true`, and a missing template is distinguished from a real failure rather than degrading to fallback.

### What is load-bearing but implicit

- Include reachability is a property of Nunjucks internals plus the custom loader. No invariant in this repo states which files a template may include.
- The facts-to-params merge order makes params the winner. Nothing states that facts must not be shadowable.
- Intended param values are enumerated in prose. `presets.njk` lists its valid lenses in the else-branch of the template itself; `draft.njk` guards `lens` with in-template conditionals and an instruction to reload.
- Sidecar precedence is positional. TOML shadows YAML even when malformed, and the first root with a `cmds` file wins outright.

## Threat Model

Ranked by reachability under the current single-user deployment, then by the remote-agent future. Every sink cites the read sources.

### T-01 — params shadow engine facts

| Field              | Value                                                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Vector             | MCP client sends `params: { okf: <path>, ... }`                                                                                                              |
| Sink               | `leap.ts` renders with `{ ...facts, ...params }` — params spread last and win                                                                                |
| Downstream         | `draft.njk` instructs writes at `{{ okf }}/concepts/<slug>.md`; the distill charter scopes writes to `{{ okf }}/domains/**` and forbids `{{ okf }}/index.md` |
| Impact             | the agent's write scope and forbidden scope are redirected by the client                                                                                     |
| Current mitigation | none — `schemas.ts` accepts `z.record(z.string(), z.unknown())`                                                                                              |

The engine is a confused deputy: it blesses attacker-chosen values as facts, and the agent treats the rendered instruction as engine-authored. Today the client is the same user's editor, so the attack is self-inflicted. Under remote agents it is cross-boundary redirection of another party's executor.

### T-02 — dynamic include from an unvalidated param

`lean/handoff/steps/presets.njk` computes an include target at render time:

```text
{% set x = 'workflows/lean/handoff/presets/' + lens + '.njk' %}{% include x %}
```

`lens` is a free-form param. The set of compilable targets is not statically known, and any file the loader can read is compiled as a template when included — a file authored as data becomes code. Whether a crafted `lens` can escape the declared roots depends on Nunjucks loader internals, an unstated dependency; the custom `RelativeFileSystemLoader` exists precisely to widen resolution (file-relative `../`), which is evidence the reach is wider than root-anchored lookup. Combined with the two-namespace split above, the include surface includes files `leap` itself refuses to deliver.

The sibling sink is `lean/handoff/_loader.njk`, which renders `{{ lens }}` verbatim into instruction text. With `autoescape: false`, param values land in instruction position unescaped.

### T-03 — the corpus is code

`cmds.toml` ships executable commands the agent runs with full user authority. The `filename` field joins `_cmds/` with no containment check beyond an existence warning, so a `../` component in a filename resolves outside the `_cmds` directory. There is no signature, no capability declaration, and no sandbox; the engine's role ends at rendering the command line.

`mechanical.py` is benign today — standard library, argument-array subprocess, no writes. The pattern is the risk, not the file. A committed `__pycache__` artifact inside the corpus shows executable state already rides the sync edge.

### T-04 — delivery integrity

The repo's working agreements state the exposure precisely: loopback overwrites without a conflict check, the manifest records hashes only and never mediates, and git is the only undo. Corpus integrity therefore rests entirely on a human diffing git after the fact. Whether manifest stamping covers `_cmds/**` executables is not verifiable from the read sources; until proven, treat it as a gap.

### T-05 — client-declared roots

`roots()` places `locate([...protocol, cwd])` first: a workspace root declared by the MCP client that carries `.agents/quantm` becomes the highest-precedence corpus source. Today the client is the local editor and shares the user's trust. Under remote agents, the peer that declares the roots also authors the corpus the engine renders — authorship and delivery collapse into the connection.

### T-06 — control-flow integrity is model fidelity

Guards, `until`, `limit`, and `overflow` are prompt-level constructs; nothing in the engine counts rounds or enforces overflow. Session content — terminal output, file content, probe text — can flip a guard's reading, and `halt` containment is advisory. The spec's failure-mode tables assume the levers bind; the binding agent is the LLM. This is a design choice, not an oversight: no evaluator means no evaluator to subvert. But it must be named as a residual: the control plane controls delivery, not control flow.

### T-07 — render amplification

`noCache: true` recompiles every render, and `loops` rebuilds the full index per query. There is no rate limit or budget at the tool boundary. A hostile client can burn CPU per call — a local annoyance today, a cost channel under remote agents.

### T-08 — disclosure through the search surface

`loops` returns leap names and descriptions for frontmatter-carrying pages, and `nearest()` walks the entire corpus to produce did-you-mean hints. Facts render absolute local paths into pages. Two consequences for enhanced run: indexing step bodies would grow the searchable surface from descriptions to instructions, making queries a read channel over the corpus; and every delivered page discloses host layout, which matters once delivery crosses a network.

### T-09 — grammar drift

`lean/handoff/steps/lens.md` uses `<step name="...">` inside a `<method>` block with no `order` — the same element name carrying different conventions in charter pages and step pages. A future engine-side parser of the grammar cannot distinguish prose-XML from control-XML by shape alone. Ambiguity now is miscompilation later.

### T-10 — remote agents widen every boundary

Params (T-01), include reach (T-02), root declaration (T-05), and search disclosure (T-08) each become cross-trust-domain inputs. None of them carry provenance today, so none can be authenticated at a network boundary.

## Why This Shape Produces These Threats

No single bug explains the list. The property that produces all of it: no single place owns the trust-bearing constructs.

| Construct                    | Owner today                                         | Enforcement          |
| ---------------------------- | --------------------------------------------------- | -------------------- |
| References (include targets) | nobody — runtime strings                            | loader internals     |
| Params                       | each template, in prose and conditionals            | none at the boundary |
| Policy (`<forbidden>` scope) | the charter                                         | model fidelity       |
| Hooks                        | the author, via TOML tables and `_cmds/` convention | existence check only |
| Step lookup                  | agent discipline, per `step.md`                     | a reference page     |

Scattered grammars scatter policy. Every threat above is an input crossing a boundary with no declaration the engine can check. The DSL question is therefore a security question, not only a maintenance question: a grammar that declares references, params, hooks, and lookup gives the engine its first enforcement point.

## What Enhanced Run Changes

The status quo for single-step execution is `step.md`: a five-line discipline — leap the charter first, leap the step page next, run one step, stop. The discipline holds exactly as long as the agent follows it. Engine support for standalone steps replaces discipline with mechanism, and the delta cuts both ways.

What the feature removes:

- Discipline bypass. Nothing enforces the charter-first ordering today; an agent that skips the charter runs a step with no `<forbidden>` list and no write boundaries in context at all. A lookup that returns the step with its charter digest makes the envelope structural.
- Provenance blindness. The engine currently has no notion that a step belongs to a charter — `seek` resolves paths, not ownership. Ownership is the prerequisite for any future integrity claim over steps.

What the feature adds, and must be designed for:

- A new execution path. Every standalone run is a session whose policy context is synthesized rather than inherited. If the envelope is optional, the feature regresses to today's bypass with engine blessing — the worst of both.
- A new read surface. Step entries in `loops` turn instructions into queryable text. Metadata-only matches keep the boundary; indexing bodies would make every corpus instruction retrievable by any connected client (T-08).
- A new input surface. Param visibility (S-02) makes params a declared API between client and engine. Declared, they are validated at the boundary; undeclared, they remain the open record that T-01 exploits. The feature either closes the param surface or formalizes it — there is no neutral outcome.

Boundary: enhanced run must ship with the envelope and the declaration, not after them. Sequencing the lookup first would ship the bypass as a feature.

## Reconstruction: Requirements for the DSL

Each requirement names the threats it closes. Mechanisms are proposals; boundaries are commitments.

### S-01 — one statically parseable grammar

Boundary: the trust-bearing constructs — references, params, hooks, control shape — live in one parseable grammar; prose stays prose.

Proposed: the parser rejects dual-use elements. Either a `<step>` inside a method list is prose by position, or the method vocabulary gets its own element names. The `.qtm` extension already outranks `.md` and `.njk` in `walk`, so the landing slot exists and no live corpus file uses it yet.

Closes T-09.

### S-02 — declared, typed params

Boundary: params are declared per step, the engine validates before render, and unknown or reserved keys (`okf`, `adrs`) are rejected loudly.

One mechanism solves both stated problems. The engine stops being blind to params because the declaration is the visibility. And the shadowing class dies because validation precedes the merge — the corpus already writes this contract in prose (`params: { kind: 'create' | 'refine' }` in the workflow charter, `lens: 'domain' | 'concept'` in `draft.njk`); the DSL makes it machine-checkable instead of agent-readable.

Closes T-01 and the unvalidated half of T-02.

### S-03 — static reference resolution

Boundary: references are names resolved at parse time; computed include paths are a parse error.

The intended behavior of `presets.njk` survives as a declared variant set — enumerate the lenses, resolve them to files at build time — rather than a runtime concatenation.

Closes T-02.

### S-04 — hooks as declared capabilities

Boundary: a hook is a declared command table — executable, argv array, filename contained in `_cmds/` with containment checked rather than assumed, and `{okf}`/`{adrs}` as the only substitution tokens.

Proposed: a small capability vocabulary (read-tree, run-lint, and peers) so charters declare what a routine may invoke and the engine refuses undeclared executables. `mechanical.py` is the shape to encode: standard library, argument arrays, no writes. Make that the only shape.

Contains T-03.

### S-05 — integrity stamping covers executables

Boundary: any file the engine will cause to execute — command tables, `_cmds/**` — must carry a manifest hash before sync promotes it. Unstamped prose degrades to a warning; unstamped executables are refused.

Today the manifest stamps the workflows up-edge only, and coverage of `_cmds/**` is unverified. Treat stamping of executable content as a gap until proven otherwise.

Contains T-04.

### S-06 — root provenance

Boundary: server-side root policy decides which roots may contribute executable content. Client-declared roots are corpus candidates, never hook sources.

Proposed: label roots by provenance — project, home, bundle — and gate hooks by label. Discovery already distinguishes the bundled root from installed roots via `installed()`; provenance labels generalize that split.

Contains T-05.

### S-07 — the standalone step carries its envelope

The charter is a step's security context: its `<forbidden>` list, its write boundaries (`{{ okf }}/domains/**`), its halt semantics. Running a step outside its workflow is running code outside its declared policy — the enhanced-run feature is a policy-propagation problem, not just a lookup feature.

Proposed: step lookup returns the step plus its charter digest. A standalone run renders the inherited forbidden list verbatim and marks the session out-of-context. Steps whose meaning depends on carry state refuse standalone runs loudly — the spec's fail-loud rule, applied to policy instead of only to lookup.

Proposed: search gains step entries as metadata — name and one-line objective — while bodies render only on explicit leap. Just-in-time delivery then holds at the security boundary too: search cannot become a corpus-dump channel.

Defines enhanced run safely; contains the lookup half of T-08.

### S-08 — remote agents: the prompt is the protocol

Boundary: per-connection spaces must not share roots or facts across peers, and params are scoped to the connection that declared them. `leap` already resolves its space per connection; the requirement is that nothing else crosses connections.

Proposed: compiled-page provenance — delivery carries the root and stamp that produced the text, so a remote executor can refuse unstamped instructions.

Open: the full protocol threat model — authentication, transport, replay — is out of scope for this report and must precede any remote rollout.

Contains T-10.

### S-09 — the language server is a security gate

The LSP is where references resolve, params type-check, hooks validate against capabilities, and grammar drift fails — before sync, before render, before any agent trusts the text. This is the security case for wanting a language server at all: static checks are only real if they run where authors work.

### S-10 — fail-loud is a security property

The spec's own tables pair failure modes with levers, and delivery already teaches report-and-stop on `not_found`. Boundary: the DSL's failure mode for invalid input is rejection, never fallback. The spec bans body-fallback for dynamic steps; the DSL must ban value-fallback for params for the same reason — silent fallback is how policy erodes.

## What the DSL Costs

- New attack surface: the parser and the LSP daemon. A parser fed untrusted corpus needs bounds, depth limits, and error containment like any parser. The LSP runs in the author's environment with corpus read access.
- The capability registry becomes authority. Whoever edits it grants powers; it needs the same stamping discipline as the hooks it lists.
- Validation cost on every boundary. Slug validation, param schemas, containment checks, and stamp checks are all per-request work in a server that today recompiles everything uncached (T-07); the design must not compound that.

Boundary: usability is a security property here. CUE was rejected because a plumber cannot write it — and that rejection is security-relevant. A DSL too hard for its users does not eliminate arbitrary code; it moves it to the escape hatch: raw templates, ad-hoc command strings, agents improvising. The DSL must be writable by the plumber and checkable by the engine; anything checkable but unwritable will be bypassed.

## Nunjucks Retention: Inherit Layout, Not Execution

The middle ground is a DSL front grammar owning structure — steps, references, params, hooks — with Nunjucks retained for prose interpolation only. Inheritance was the reason Nunjucks was chosen; the DSL keeps inheritance for prose blocks and takes references away from the template layer entirely.

If Nunjucks stays beneath, its environment becomes a declared contract instead of an inherited accident:

- No dynamic includes — reference names resolve at parse time (S-03).
- Loader reach bounded by an explicit invariant, not by Nunjucks internals.
- The facts/params merge governed by validation, not spread order (S-02).

What cannot survive is the current trust in templates as ambient authority: render anything, include anywhere, merge anything.

## Failure Modes and Levers

The grammar spec's own style — each failure mode paired with the lever that prevents it.

| Failure mode                                    | Lever that prevents it                         |
| ----------------------------------------------- | ---------------------------------------------- |
| param redirects the agent's write scope         | declared params; reserved keys rejected (S-02) |
| computed include reaches a foreign file         | static reference resolution (S-03)             |
| corpus ships an unvalidated executable          | capability tables plus stamping (S-04, S-05)   |
| client injects its own corpus                   | root provenance labels (S-06)                  |
| step runs without its policy envelope           | charter digest propagation (S-07)              |
| search becomes a corpus disclosure channel      | metadata-only match lists (S-07)               |
| invalid input degrades to fallback              | fail-loud rejection (S-10)                     |
| grammar drift miscompiles prose as control      | single parseable grammar (S-01)                |
| unusable DSL drives authors to the escape hatch | plumber-writable surface                       |
| remote peer inherits local facts                | per-connection space isolation (S-08)          |
| control flow flips on injected session content  | named residual — no evaluator by design (T-06) |

## Open Questions

- Where `Space.facts` (`okf`, `adrs`) is computed — outside the read sources. The T-01 analysis assumes server-side provenance; if facts derive from any client input, the threat strengthens.
- Manifest coverage of `_cmds/**` — outside the read sources. S-05 assumes the gap until verified.
- Nunjucks loader containment semantics for the installed version — T-02's worst case depends on it and on how `resolve` receives the including template's path.
- Remote-agent protocol threat model — authentication, transport, replay; a prerequisite for S-08's rollout.

## Verdict

The DSL is defensible from a security standpoint on one condition: it owns the trust-bearing constructs — references, params, hooks, and step lookup — and leaves only prose to the template layer.

The investigation's two stated gaps are the same gap. The engine cannot run a step standalone because a step's policy lives in prose it cannot parse, and it is blind to params because params live in per-template conditionals it cannot see. Declaring params closes the blindness and kills the shadowing class (T-01); declaring steps with their charter envelope makes standalone runs safe to offer (S-07).

The DSL is the enforcement point the current architecture lacks. Everything else — the language server, the stamping, the provenance labels — is that enforcement point made real where authors work.
