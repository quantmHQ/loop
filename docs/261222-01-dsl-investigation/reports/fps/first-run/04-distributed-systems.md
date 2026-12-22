---
title: DSL Investigation — Distributed Systems
description: First-principles breakdown and reconstruction of the workflow format, seen as a distributed protocol between author, engine, and agent.
---

## Summary

The maintenance pain is not five file formats. It is one protocol with no schema.

Three parties speak the workflow format: the author who writes sources, the `quantm` server that resolves and renders them, and the flywheel agent that interprets the rendered charter and executes the flow. Their agreement is enforced by convention across six serialization surfaces. No party checks the others. That is what "scattered" means operationally: every cross-cutting invariant — a step name resolves, a carry referenced by a guard exists, a preset file is present — is unchecked anywhere in the system.

The claims, from the distributed-systems lens:

- The agent context is the database, and it is a lossy one. The engine is a cache-coherence protocol over it. The workflow format is the schema of that protocol, not a config format.
- The executor is the interpreter. The server never parses `<workflow>`; guards and `until` are natural-language checkable statements evaluated by a probabilistic virtual machine. Structure can be verified; semantics are only enacted. A DSL must draw its line exactly there.
- Payloads are prose. This is the principled reason YAML, TOML, and CUE fight the corpus: they make prose an escaped string value. The envelope must treat prose as a raw payload.
- Source format is free to change; delivery format is the agent contract. The DSL compiles to today's rendered shapes, so agents never relearn.
- The enforcement plane is a language server sharing one grammar with CI and the engine. LSP is a protocol, not a feature.

Recommendation: one element-shaped declarative envelope (`.qtm`, whose priority slot already exists in the resolver), a binding layer of references and variants replacing Nunjucks logic, data tables folded into the schema, hooks as engine-brokered capability declarations, and the runtime protocol — root precedence, first-wins, no merge — left untouched.

## The System Under Study

### Components

| Component           | Role                                                  | State held                                                           |
| ------------------- | ----------------------------------------------------- | -------------------------------------------------------------------- |
| Workflow corpus     | Protocol definition: `.agents/quantm/workflows/**`    | Files only; no runtime state                                         |
| `quantm` MCP server | Resolution and rendering: `loops`, `leap`             | None across calls; render is a pure function of entry, facts, params |
| Flywheel agent      | Interpreter and executor of the rendered charter      | The session context — the only database in the system                |
| Harness             | Client and connection scope; declares workspace roots | Per-connection facts (`{okf}`, `{adrs}`)                             |

The evidence for the second row: `apps/loop/src/tools/loop/leap.ts` renders an entry through Nunjucks and returns `meta(text).body` — frontmatter stripped, body delivered. Nothing in `apps/loop/src/tools/loop/` or `apps/loop/src/core/` parses the `<workflow>` element. `loops` indexes frontmatter-carrying pages with the BM25 ranker. The control grammar is executed the way the spec says it is: by the reader. "The control plane owns the cursor" of an `each` cycle is a declaration the charter makes to the agent, not a mechanism the server runs.

This is the load-bearing architectural fact for the DSL. The workflow definition is shipped to the worker as part of the job message, like a workflow definition embedded in a queue message. The server holds definitions; the executor holds state.

### State inventory

| State                 | Owner                  | Lifetime                  | Loss mode                                                    |
| --------------------- | ---------------------- | ------------------------- | ------------------------------------------------------------ |
| Rendered page         | Server (ephemeral)     | One `leap` call           | None — replayable; `renderer.ts` runs `noCache`, pure render |
| Session context       | Agent                  | The session               | Compaction evicts without preserving load-bearing facts      |
| `carry`               | Agent, per cycle       | Session or round boundary | Lost on compaction or handoff; no server-side copy exists    |
| `each` cursor         | Agent, by declaration  | The cycle                 | Skipped or double-processed items if the charter is misread  |
| Facts (`okf`, `adrs`) | Server, per connection | The connection            | Path drift between roots                                     |
| Params                | Caller, per `leap`     | One call                  | Untyped record; no contract                                  |

## First Principles

### Late binding as the scheduling primitive

Recency bias is a cache-freshness property of the attention mechanism: what arrived last dominates. The engine does not fight the stale replica; it schedules the write right before the read. Just-in-time step delivery, dynamic steps whose bodies are discarded at execution time, and `inline="true"` sealing trivial bodies are one policy: control when the context database is written.

Consequence for the format: the rendered page is the atomic unit of coherence. One step's instruction arrives whole, bounded, and complete. A DSL that fragments a step's instruction across includes, partials, and sidecars defeats the delivery protocol the engine exists to provide.

### The five failure modes are distributed-systems failures

The product's declared failure modes translate directly:

| Declared failure mode | Distributed-systems reading                                              |
| --------------------- | ------------------------------------------------------------------------ |
| Cold starts           | Cold cache: full rehydration cost at session start                       |
| Lossy compaction      | Cache eviction without a write log: load-bearing facts silently dropped  |
| Context rot           | Stale data dominating reads as the session grows                         |
| Context gravity       | Hot entries self-reinforcing; attention cannot evict what it keeps using |
| Prompt gaming         | A mis-aligned worker optimizing local signal over the contract           |

The charter's own levers are coherence mechanisms: `carry` is session state with a declared owner, `resume` is a delta log against blind redo, `limit` plus `overflow` is bounded retry with a dead-letter escalation to the human, `halt` is a fence — nothing after the fence runs.

### The contract triangle

A protocol needs its parties to agree on the message format. Here, three parties must agree, and today each holds a different piece of the agreement:

- The author holds the control grammar spec: element names, attribute semantics, nesting rules, the two condition forms.
- The engine holds resolution: slug shapes in `schemas.ts`, extension priority in `entries.ts`, root precedence, frontmatter keys — including `kind`, read by `kind.ts`.
- The agent holds the semantics: it reads the rendered `<workflow>` block and follows it.

The pieces do not overlap enough to check each other. `SLUG_SCHEMA` validates a `leap` call's shape, but nothing validates that the called step exists in the target charter. The spec forbids nested cycles; no code enforces it. The spec requires `halt` to carry a charter-language reason; nothing checks presence or absence. Six formats, zero validators.

## The Serialization Inventory

What the corpus actually is, counted:

| Surface                         | Files                                                               | Role                                       | Who validates it                           |
| ------------------------------- | ------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------ |
| XML control grammar in markdown | 23 `.md` charters and steps, plus `.njk` carrying the same elements | Flow definition                            | Nobody                                     |
| Markdown prose sections         | Same files                                                          | Identity, forbidden, mission, instructions | Nobody                                     |
| Nunjucks logic                  | 54 `.njk`                                                           | Composition, variants, fact interpolation  | Nunjucks at render time, or a thrown error |
| TOML tables                     | 3 `cmds.toml`                                                       | Step-scoped commands and hook bindings     | `leap`'s cmds resolver, shape only         |
| YAML maps                       | 1 `probes.yaml`                                                     | Probes — prompts by another name           | `leap`'s probes resolver, shape only       |
| Brace substitution              | Inside TOML `args`                                                  | `{okf}` / `{adrs}` fact binding            | The resolver, two hard-coded names         |

The Nunjucks feature census over the live corpus is the decisive evidence for the reconstruction:

| Construct                 | Files | What it expresses here                                                         | Counts as        |
| ------------------------- | ----- | ------------------------------------------------------------------------------ | ---------------- |
| `{% extends %}`           | 0     | Template inheritance — the stated reason Nunjucks was chosen                   | Unused           |
| `{% include %}`           | 4     | Shared fragments: `_loader.njk`, `_os/interpreter.njk`, dynamic preset include | Composition      |
| `{% set %}`               | 3     | Named parameters passed into includes                                          | Parameterization |
| `{% if %}` / `{% elif %}` | 12    | Variant selection: `kind` create/refine, `lens` domain/pattern                 | Variants         |
| `{{ … }}`                 | 15    | Fact injection: `{{ okf }}`, `{{ adrs }}`, `{{ lens }}`                        | Binding          |

Boundary: the inheritance requirement is not real. The corpus needs composition, parameterization, variant selection, and binding. All four are declaratively expressible in a closed grammar. The one feature the corpus cannot express without a template engine — dynamic include by variable, `lean/handoff/steps/presets.njk` computing `'presets/' + lens + '.njk'` — is precisely the feature no static checker can validate. It is the LSP-killer in miniature, and it is replaceable by a declared variant table.

## Failure Analysis Under Load

### F1: Split-brain contract

Every cross-artifact reference is stringly. `step name="one-test"` in `lean/code/charter.md` resolves only if `steps/one-test.md` exists; a rename in either place fails at flight time as `not_found`, recovered by the Levenshtein `did you mean` hint — an interactive repair for a defect class that is statically decidable. A guard that names "the carry" binds to no declared `carry` attribute. The failure surfaces at the worst possible time: mid-flight, in the executor, where the cost is a session.

### F2: Silent degradation

The engine's stated principle is fail-loudly — dynamic load of a missing instruction errors rather than falling back. The template layer violates it in two places. `meta()` in `markdown.ts` parses flat `key: value` frontmatter only; a block scalar degrades to an empty value, silently. Nunjucks with default settings renders an undefined variable as an empty string; `{% set lens %}` forgotten before the include renders the parameter as `""`, silently. The format's own error discipline is opt-in per surface.

### F3: Uncheckable references

Dynamic include by variable means template identity is computed at render time. No static analysis can enumerate the reachable templates, so no language server can offer diagnostics, completion, or go-to-definition across the corpus. The same holds softly for `{% if kind == 'create' %}` variant forks: the set of variants is encoded in template logic, invisible to any tool that does not execute the template.

### F4: Trust boundaries

Root precedence is project `.agents/quantm` above global `~/.agents/quantm` above the bundle. That is deterministic resolution — but it is inverted trust. The project root is the least-trusted source in a supply-chain sense: clone a foreign repository, fly its loops, and its corpus outranks your machine's. Probes make the exposure concrete: `lean/code/probes.yaml` maps `hello-world: write a hello world program` — data that executes as instruction on arrival. The Python hook `okf/lint/_cmds/mechanical.py`, a 516-line linter bound through `cmds.toml`, is arbitrary code execution by design. None of it is labeled as executable at the artifact level; the delivery carries no provenance marker for which root served the entry.

### F5: Schema evolution

Hooks and remote agents are incoming load on the protocol. Today `params` is an untyped `z.unknown()` record; two callers passing different param shapes for the same fragment fail silently or loudly depending on which template construct consumes them. No version marker exists anywhere in the corpus. Evolution without a versioned, additive-only schema contract is the point where the format starts to rot, which is the condition being reported now.

### F6: Tooling

The language server requirement is not a convenience. With one grammar and one resolver, the LSP, CI lint, and render-time validation are three consumers of the same invariant set. With six surfaces, none of the three can exist. Nunjucks embedded in markdown across multiple roots cannot host an LSP: positions span two languages in one file, and includes resolve dynamically.

### Corpus hygiene

Two counts, minor but indicative: `okf/lint/_cmds/__pycache__/mechanical.cpython-313.pyc` — a committed build artifact inside the protocol definition tree — and a `test_mechanical.py` co-located with its hook. The corpus is drifting toward holding code and build output, which no current rule distinguishes from workflow material.

## Requirements

| #   | Requirement                                                                              | Derived from                   |
| --- | ---------------------------------------------------------------------------------------- | ------------------------------ |
| R1  | One envelope grammar; every artifact parseable into it                                   | F1, F6                         |
| R2  | All cross-artifact references statically resolvable                                      | F1, F3                         |
| R3  | Fail-loudly at authoring and render time, both                                           | F2                             |
| R4  | Executable content — probes, hooks, commands — declared, typed, and provenance-stamped   | F4                             |
| R5  | Additive-only versioned schema; hooks and remote executors as first-class future parties | F5                             |
| R6  | Rendered delivery format unchanged from today's shapes                                   | The agent contract             |
| R7  | Runtime protocol untouched: root precedence, first-wins, no merge                        | Deterministic resolution works |

## The Reconstruction

### Layer model

Proposed: the DSL is five layers over an untouched runtime. Each layer replaces exactly one of today's surfaces, and nothing else.

| Layer       | Content                                                                                       | Replaces                                                 |
| ----------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| L0 envelope | Typed charter: identity, forbidden, mission, description, kind                                | Frontmatter + markdown section conventions               |
| L1 flow     | The control grammar as specced: `step`, `cycle`, `condition`, attributes closed and validated | XML-in-markdown, unchanged in shape, now machine-checked |
| L2 prose    | Step bodies and prose sections, opaque to the engine, addressed by name                       | Markdown bodies                                          |
| L3 binding  | `ref` (parameterized fragment reference) and `variant` (named selection)                      | Nunjucks `set`/`include`/`if`                            |
| L4 data     | Step-scoped command tables and probe tables, folded into the schema                           | `cmds.toml`, `probes.yaml`, brace substitution           |

The runtime layer stays as is: root precedence, first-root-wins without merge or shadowing, extension priority, `leap`/`loops` semantics, `not_found` with the did-you-mean hint.

### Why the envelope must be element-shaped

The corpus's payloads are natural-language statements: guards, `until` closures, `halt` reasons, `overflow` policies, step instructions. In the existing grammar they sit comfortably in attribute and body position, unwrapped and unescaped. In TOML or YAML they become quoted, folded, indentation-sensitive string values; in CUE they become string interpolations subject to unification. The pain the team felt with those candidates is not ergonomics — it is a type mismatch. Prose is a payload type, and the grammar must carry it as one.

This also settles the attribute-vs-block question for the DSL: a line-based or table-based syntax fights prose-in-attribute-position; an element-based syntax carries it natively. The control grammar already made this choice correctly. Keep it.

### What replaces inheritance

The census says the requirement is composition, parameterization, variant selection, and binding. The mapping:

| Nunjucks pattern today                                    | DSL mechanism                                                                              |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `{% set lens = 'x' %}` + `{% include '_loader.njk' %}`    | `ref` with named params, resolved through root precedence                                  |
| `{% if kind == 'create' %}` … `{% elif %}` … `{% else %}` | `variant` table on the charter; caller selects by name; every variant statically checkable |
| `{{ okf }}`, `{{ adrs }}`, `{{ lens }}`                   | Declared bindings: engine facts and ref params, checked to exist                           |
| `{% include x %}` with computed `x`                       | A `variant` table — the set of reachable fragments is enumerated, not computed             |

Choice: no expressions anywhere in L3. The dynamic include is the one construct that must not survive; replacing it is the price of the language server, and the corpus evidence shows it guards a fixed, small set (`changelog`, `diagnosis`).

### Sketch — target source form

One workflow, one `.qtm` artifact, every concern in one schema (illustrative, not normative):

```xml
<workflow name="lean/code" kind="agent">
  <description>Code changes on minimal surface area.</description>

  <identity>The lazy coder — competent, not careless.</identity>
  <forbidden>
    - Never write code before the plan is grounded.
    - Never add a dependency, abstraction, wrapper, option, or config nobody asked for.
  </forbidden>

  <step name="scope" order="1"/>
  <step name="ladder" order="2"/>

  <condition order="3">
    <when guard="nothing is needed">
      <step name="stop-skip" order="1" inline="true" halt="nothing is needed">
        Name what nobody asked for in one line.
      </step>
    </when>
    <default>
      <step name="plan" order="1"/>
    </default>
  </condition>

  <cycle name="ground" order="4" until="a grounding pass leaves the plan unchanged"
         carry="the plan" limit="5" overflow="halt and report what grounding keeps breaking">
    <step name="enrich" order="1" inline="true">
      Every assumption in the plan has a source in the docs or the code.
    </step>
    <step name="reach" order="2" inline="true">
      The plan matches what the docs and the code actually say.
    </step>
  </cycle>

  <cmds step="one-test">
    <cmd name="pass">pnpm exec nx test loop</cmd>
    <cmd name="typecheck">pnpm exec nx run-many -t build</cmd>
  </cmds>

  <probes>
    <probe name="hello-world">write a hello world program</probe>
    <probe name="typo-fix">fix the typo in the readme</probe>
  </probes>
</workflow>
```

The element vocabulary is the normative part of this sketch — closed tags, every cross-reference named, every executable declared. Quoting, attribute order, and whitespace are not; they are render-level details the compile step owns.

The variant table, replacing `{% if kind == 'create' %}` in `core/workflow/charter.njk`:

```xml
<variant param="kind" missing="prompt re-leap with kind create or refine">
  <case value="create">
    <step name="validate" order="1" inline="true">Confirm from this conversation: the picture as approved…</step>
    <step name="spec" order="2"/>
    <cycle name="steps" order="5" each="every step in the approved picture" carry="the pages written so far"
           limit="40" overflow="halt and report the step that did not fit">
      <step name="step" order="1"/>
    </cycle>
    <step name="lint" order="6"/>
  </case>
  <case value="refine">
    <step name="validate" order="1" inline="true">Confirm from this conversation: the target loop, the refined picture…</step>
  </case>
</variant>
```

Selection happens before render, from the declared table; the `{% else %}` branch becomes the `missing` attribute — one place, checked once.

### Sketch — compile target, unchanged

Boundary: the delivery format is the agent contract and must not drift. The DSL compiles to today's shapes:

- A charter renders to today's charter page: frontmatter stripped by `meta()`, sections in today's order, the `<workflow>` block byte-identical to what `lean/code/charter.md` carries now.
- A `ref` renders to the fragment's body with params substituted — the same bytes `{% set %}` + `{% include %}` produce today.
- A `variant` compiles to the selected branch, as `{% if %}` does today — but selection happens before render, from a declared table.

The agent never knows the source changed. Only authors and tools do. This is the single decision that makes migration safe: the format's two consumers are a human with an editor and a probabilistic interpreter; only the human needs to relearn.

### The language server as enforcement plane

With R1–R3 in place, the invariant set becomes computable:

- Every `step name` resolves to a page or an inline body; every `ref` target exists; every `variant` enumerates steps that exist.
- Every `ref` param key matches the fragment's declared params; every `{{ }}` binding site has a declared fact or param.
- Nesting rules hold: no `cycle` within a `cycle`, guarding form never holds `when`/`default`, selecting form always holds `default`.
- Presence rules hold: `overflow` present wherever `limit` is; `halt` carries a reason.
- Slug shape, from `SLUG_SCHEMA`, checked at authoring time instead of call time.

Three consumers, one grammar: the LSP for authors, the same checks headless in CI for promotion and loopback, and the engine for render-time fail-loudly. This mirrors the repo's own working agreement — one seed, derived build output — applied to the workflow format itself. The grammar becomes the single source of truth the manifest already assumes it has.

### Hooks

The hook embryo already exists and already has the right shape. `okf/lint/cmds.toml` declares a step-scoped command; the resolver substitutes `{okf}` and resolves `filename` against the workflow's `_cmds/` directory; the agent executes. The engine stays pure — it binds, it does not run.

Proposed: generalize that pattern, don't invent a new one.

- A hook is a declared capability: named, typed args, declared trust scope (project, global, bundle), declared execution site (executor runs, engine binds).
- Facts generalize from the two hard-coded names (`{okf}`, `{adrs}`) to declared bindings on the artifact — engine-owned, substituted at resolution, never executed by the template.
- The engine stamps provenance into delivery metadata — which root served the entry, which hooks the page declares — without touching the body, preserving R6.
- The LSP and CI surface every executable artifact in a corpus: a hook is visible at authoring time, auditable at promotion time, labeled at flight time.

Boundary: the engine never invokes hooks. Execution stays with the executor, as it is today. The moment the render path gains side effects, `leap` loses replayability, and the whole JIT delivery model loses its idempotency.

### Remote agents

More executors over one corpus changes three things, none of them the grammar:

- Typed params make the render cache key well-defined: `(entry, facts, params)`. Today's untyped record makes caching unsound; typed params make it trivial. `noCache` is correct locally and expensive remotely.
- Versioning becomes load-bearing: additive-only fields, deprecations via LSP diagnostics before removal, the manifest's hashes complemented by a schema version. A remote executor can refuse a corpus whose grammar version it does not speak.
- Provenance becomes a protocol concern: a remote executor should be able to see that the page it received came from a foreign project root. That is F4's fix generalized beyond the local harness.

Hypothesis: `leap`'s current design — pure render, stateless across calls, per-connection facts — is already the remote-ready core. The DSL's job is to keep it pure by typing everything that crosses the boundary.

## Migration Path

| Phase | Change                                                                                                              | Risk gate                                                                                        |
| ----- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 0     | Validate the existing corpus against the control grammar spec: parse `<workflow>`, closed attributes, nesting rules | Zero behavior change; catches F1 defects in place                                                |
| 1     | Add schema to sidecars: `cmds.toml`, `probes.yaml` typed and validated; hygiene rule for `_cmds` and `__pycache__`  | No format change yet                                                                             |
| 2     | Author new workflows as `.qtm`; L3 refs and variants replace Nunjucks in migrated files                             | `.qtm` already outranks `.md` and `.njk` in `entries.ts`; coexistence is built into the resolver |
| 3     | Language server over the grammar; CI runs the same checks                                                           | The eval gate that already governs loopback                                                      |
| 4     | Hooks as declared capabilities; facts generalize; provenance in delivery metadata                                   | Engine purity preserved — hooks bind, executors run                                              |
| 5     | Remote executors: typed params, cache keys, version negotiation                                                     | Schema version pinned before any remote flight                                                   |

The `.qtm` detail matters more than it looks: `EXT = ['.qtm', '.md', '.njk']` in `entries.ts` already reserves the highest-priority extension for the DSL's native form, and first-root-wins plus extension priority means `.qtm` and legacy files coexist per artifact, per root, with no engine change. The migration slot was built before the migration was conceived.

Loopback discipline applies as-is: the live corpus is the authoring surface, promotion to the seed runs through an eval, and the manifest stamps what moved. Phase boundaries should ride that existing gate rather than invent a new one.

## What Not to Do

- No expressions in guards or closures. The spec's "no evaluator" principle is a distributed-systems gift: the decision surface stays auditable, and the LSP can check structure precisely because semantics are not computable. An expression language is a Turing surface the executor can game and no tool can check.
- No general template computation — filters, loops over data, computed includes. The corpus's four needs are composition, parameterization, variants, and binding. The dynamic include is the one casualty, and it is the right casualty.
- No merge semantics across roots. First-root-wins is deterministic precedence without consensus; merging would reintroduce conflict resolution the system has deliberately refused.
- No new sidecar formats. Every new concern enters the envelope or it does not enter.
- No delivery-format changes bundled into the source-format migration. Two consumers, one byte-stable contract; if the rendered `<workflow>` shape ever changes, that is its own migration with its own eval.

## Risks and Open Questions

- Prose-heavy attributes make an LSP over markdown-hosted grammar fiddly: positions, frontmatter, sections, fences. The alternative — moving the flow out of the charter into a standalone `.qtm` file — is cleaner to tool but breaks the charter-is-one-page teaching property. Open question; both should be prototyped before choosing.
- Corpus size is a hypothesis and a fact: 84 files, 54 of them Nunjucks, 15 files interpolating variables — small enough to migrate by hand, large enough that tooling must exist before migration, not after.
- The `carry`-to-guard binding check is weaker than the step-existence check: guards are charter language, so the check is lexical (does a `carry` name appear) not semantic. It still catches the rename class.
- Dotted step tables in `cmds.toml` (`[net-state.lint]`) versus `SLUG_SCHEMA`'s no-dot rule deserve their own resolution before the schema freezes; today the step and the command name share one TOML key path.
- Engine-side validation of `<workflow>` must stay validation. The temptation to add interpretation — cursor state, cycle counters — would move the state machine into the server and change what the product is. The interpreter stays with the executor.

## References

- `docs/261210-01-control-grammer/01-spec.md` — control grammar: constructs, levers, failure-mode tables
- `apps/loop/src/tools/loop/leap.ts` — render, cmds/probes resolvers, not_found and did-you-mean
- `apps/loop/src/tools/loop/entries.ts` — root precedence, extension priority including `.qtm`, entry inversion
- `apps/loop/src/tools/loop/schemas.ts` — the leap call contract and `SLUG_SCHEMA`
- `apps/loop/src/core/markdown.ts` — flat frontmatter, `meta()` degradation behavior
- `apps/loop/src/core/renderer.ts` — Nunjucks environment: `noCache`, `autoescape: false`
- `apps/loop/src/core/ranker.ts` — BM25-style field-weighted ranking behind `loops`
- `.agents/quantm/workflows/` — the corpus: 84 files, 54 `.njk`, 23 `.md`, 3 `cmds.toml`, 1 `probes.yaml`, 2 `.py`, 1 committed `.pyc`
- `.agents/quantm/workflows/lean/handoff/steps/presets.njk` — dynamic include by variable
- `.agents/quantm/workflows/okf/lint/cmds.toml` and `okf/lint/_cmds/mechanical.py` — the hook embryo
- `.agents/quantm/workflows/core/workflow/charter.njk` — variant selection and `_os` fragment include
