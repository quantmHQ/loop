---
title: Prompt Engineering & Token Economics
description: FPS enhanced-run report — the token ledger of the current templating stack and the delivery invariants a workflow DSL must hold.
---

# Prompt Engineering & Token Economics

## Scope

Boundary: this report owns one lens — what the current templating stack costs the context window, and what a replacement DSL must preserve or fix on that axis. Syntax shape, migration order, and tooling architecture are sibling reports in this series. Sources: `docs/261210-01-control-grammer/01-spec.md`, `.agents/quantm/workflows/`, `apps/loop/src/tools/loop/`, `apps/loop/src/core/`, and `apps/loop/src/prompts/skills/qtm/references/step.md`.

## First Principles

### Context is a degrading commons

Every token delivered into a session stays for the session's life and dilutes attention on every later turn. A token's cost is its price plus the reasoning damage it does downstream. The engine's product thesis — just-in-time delivery that turns recency bias into a control mechanism — is a direct answer to this principle: the delivery schedule is the attention schedule.

### A prompt is a program with a delivery schedule

The corpus is source; the context window is memory; `leap` is the loader; the flywheel is the interpreter; `entries.ts` and the folder grammar are the linker. The control plane's "compilation" is delivery-shaped: resolve a path, render a template, strip frontmatter, return prose (`leap` returns `meta(text).body`). The performance metric of this program is tokens delivered per decision made.

### Tokens have roles

Instruction tokens change the next action. Discovery tokens decide what to fetch next. Failure tokens are spent recovering from a miss. Only instruction tokens are productive; discovery is bounded overhead; failure is waste. A delivery system is well-designed when instructions are maximal, discovery is bounded and pre-declared, and failure is driven to zero by validation at the boundary.

Mapping the system's concrete outputs onto the roles:

| System output                                    | Role                                              | Productive                           |
| ------------------------------------------------ | ------------------------------------------------- | ------------------------------------ |
| `diagnose.njk` body prose                        | instruction                                       | yes                                  |
| `loops` matches (`leap`, `about`, `kind`)        | discovery                                         | yes, bounded — addresses, not bodies |
| classify-step prose teaching `one-test`'s params | interface documentation riding instruction tokens | only when the call is imminent       |
| `one-test` else-branch on a typo'd param         | wrong instruction                                 | negative                             |
| `not_found` + did-you-mean on a broken include   | failure, wrong diagnosis                          | negative                             |
| frontmatter `description` / `kind`               | metadata                                          | free — stripped before delivery      |

### Wrong tokens cost more than missing tokens

A missing page fails loudly and cheaply. A wrong-but-plausible page instructs confidently and costs the whole downstream execution. Correctness outranks brevity. This ranks the failure modes: silent misdelivery is the worst class; a loud miss is acceptable; a validated miss that carries its remedy is the target state.

### Metadata that never renders is free

`leap` strips frontmatter before delivery. Anything the engine needs to know — index text, param signatures, composition references — can ride in frontmatter at zero delivery cost. The live corpus spends that channel on one-line keys (`description`, `kind`) and pays for every other interface fact in body prose.

### The model is the only evaluator

The grammar spec states it as a boundary: conditions are checkable statements in charter language, never expressions — there is no evaluator. No file in `apps/loop/src/tools/loop/` or `apps/loop/src/core/` parses the `<workflow>` element; the block travels as prompt text and the flywheel interprets it. Natural language is the executable language of this system. A DSL that moves statement evaluation into the engine changes the product, not the format.

## The Delivery Pipeline Today

`leap` is one tool with four exclusive input forms (`schemas.ts`):

| Form     | Input                                  | Output                                             | Engine knows             |
| -------- | -------------------------------------- | -------------------------------------------------- | ------------------------ |
| workflow | `name`, `routine?`, `step?`, `params?` | rendered page, frontmatter stripped                | the folder grammar only  |
| `at`     | slug array, depth ≤ 4                  | rendered page                                      | the folder grammar only  |
| `cmds`   | `name`, `routine?`, `step`             | `cmd: command` lines, `{okf}`/`{adrs}` substituted | the step's command table |
| `probes` | `name`, `routine?`                     | `probe: request` lines                             | the workflow's probe map |

Resolution facts that define the economics:

- Roots in precedence order: project `.agents/quantm` (located by walking up from protocol roots and cwd), global `~/.agents/quantm`, then the bundle at `apps/loop/src/prompts` — the install source; the entries scan walks the installed roots only. The first root to list an entry keeps it; later roots cannot shadow (`entries.roots`, `entries.scan`).
- Extension precedence per base name: `.qtm`, then `.md`, then `.njk` (`entries` EXT). No file in the live corpus uses `.qtm`; the resolution layer already reserves the native slot and nothing fills it.
- `_`-prefixed files are skipped — the partial convention (`lean/handoff/_loader.njk`).
- Every entry renders through the same nunjucks Environment regardless of extension (`renderer.ts`: `noCache: true`, `autoescape: false`). Rendering is string-in, string-out; there is no parse step that survives a render.
- `loops` indexes only entries with frontmatter; the rule is stated in the code: bare files (steps, notes) are never indexed. BM25 over four fields — title weight 4, description 2.5, path 2, body 1 — with per-field caps 2/3/2/5 and prefix matching for terms of four or more characters. A result is one line per match: `leap`, `about`, `kind`.
- Params enter as `z.record(z.string(), z.unknown())` — unvalidated, any shape — and are spread into the render context beside the engine facts `{adrs, okf}`.
- A miss returns `not_found` with `isError: true` plus a Levenshtein nearest-neighbor hint over entry paths (`leap.nearest`). The error channel's semantics are already taught: report and stop, never improvise.

## The Corpus as It Stands

Three grammars share one folder tree, each enforced in a different place:

| Grammar          | Carrier                     | Rules                                                                                 | Enforcement point                        |
| ---------------- | --------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------- |
| folder grammar   | directory layout            | `workflows/<workflow>/<routine>/{charter,steps/}`, slugs `[a-z][a-z0-9-]*`, depth ≤ 4 | `entries` walk and `leap.seek`           |
| template grammar | nunjucks, in any file       | include, set, if/elif/else                                                            | renderer, at render time                 |
| sidecar grammar  | `cmds.toml` / `probes.yaml` | first root wins, no merge, no cross-level fallback, TOML outranks YAML                | `datafile.read` and the `leap` resolvers |

What a single page can stack, by live example:

| File                             | Languages stacked                                                                                                            |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `lean/code/charter.md`           | frontmatter, markdown sections (identity, forbidden, mission), XML `<workflow>`                                              |
| `lean/bugfix/charter.njk`        | frontmatter, prose, XML `<forbidden>`, XML `<workflow>`                                                                      |
| `core/workflow/charter.njk`      | frontmatter, XML sections (engine, pages, tone), nunjucks include, param-branched `<workflow>` blocks, prose fallback branch |
| `lean/code/steps/one-test.md`    | markdown body with nunjucks if/elif/else on the `kind` param                                                                 |
| `lean/handoff/steps/presets.njk` | prose with a dynamic include built by string concatenation                                                                   |
| `lab/charter.njk`                | prose only — the flow is one sentence, no XML at all                                                                         |

Two observations follow from the table. The extension signal is noise: `one-test.md` carries the branching logic while `diagnose.njk` is pure prose — file type tells the maintainer nothing about content. And the grammar is optional in practice: `lab` states its flow as prose, and nothing in the pipeline objects, because nothing in the pipeline reads the block.

Params flow through two mechanisms and collide on one name:

- Call params, spread by the engine at `leap` — `params: { kind }` in `core/workflow`, `params: { lens }` in the handoff presets path.
- Template-local variables — `{% set lens = 'changelog' %}` in `lean/code/steps/handoff.njk`, feeding a cross-pack include of `workflows/lean/handoff/_loader.njk`.
- The word `kind` means three things: the loop kind in frontmatter (`agent` or `inline`, `kind.ts`), the authoring mode in `core/workflow` (`create` or `refine`), and the test mode in `lean/code` (`deterministic` or `eval`). Same word, three interfaces, zero declarations.

## What Nunjucks Buys, and What It Costs

The inheritance argument that chose Nunjucks is a composition argument: pages share material without duplicating it. An inventory of what the live corpus actually exercises:

| Nunjucks feature                   | Live use                                                                                                                               | What YAML/TOML cannot do               | What it costs here                                   |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------- |
| include (root-relative)            | `{% include '_os/interpreter.njk' %}` in `core/workflow/charter.njk`; cross-pack `workflows/lean/handoff/_loader.njk` from `lean/code` | share fragments across pages and packs | invisible to every tool but the renderer (F9)        |
| set + include (parameterized pull) | `{% set lens = 'changelog' %}` feeding `_loader.njk`; the string-concatenated preset pull in `presets.njk`                             | pass arguments into a shared fragment  | the fragment's signature is prose (F7)               |
| if/elif/else (variant selection)   | `core/workflow` two workflows; `one-test` three objectives; `step.njk` refine block                                                    | select a body by argument              | silent fallthrough on any miss (F3)                  |
| inheritance (`_base` blocks)       | named in the `leap` doc comment; not observed in the live corpus files read for this report                                            | override regions of a shared base      | unused here — the maintenance cost is carried anyway |

The pattern in the inventory: the corpus exercises composition — include, parameterized pull, variant selection — far more than classic template inheritance. Every exercised feature is expressible as data: a reference list, a parameterized reference, a variant mapping. None requires free-form logic embedded in the delivery body.

Choice read from the inventory: keep the composition semantics Nunjucks provides, express them as declarations the engine can resolve and check, and drop the logic embedding. YAML/TOML lack inheritance because they lack references; a header that carries references gains composition without a template engine in the body. That is the middle ground this investigation is looking for, seen from the delivery side.

## Findings

The grammar spec is an economics document in disguise: every failure-mode table pairs a token-waste mode with the lever that prevents it. `order` prevents skipped work, `inline` prevents over-fetching, loud dynamic-load failure prevents silent fallback, `halt` prevents post-abort execution. The findings below extend that ledger to the layers the spec does not cover — addressing, composition, and interface.

### F1 — File type is noise

`one-test.md` contains `{% if %}` branching; `diagnose.njk` contains none. The render path is extension-blind; the extension only ranks entries for the same base name. Cost: every file must be read to know its nature; no tool short of a full render can report where logic lives. This is the precondition failure for any language server.

### F2 — Interfaces live in delivery tokens

`lean/code/charter.md` documents `one-test`'s interface in a different page than the one that consumes it: the classify step's inline body teaches `params: { kind: 'deterministic' | 'eval' }`. `core/workflow/charter.njk` repeats its own interface the same way, in the validate step's body. Cost: interface documentation is paid as instruction tokens on every charter fetch, is duplicated between teacher and consumer, and drifts silently when either side changes.

### F3 — Param failure is silent and plausible

The schema accepts any record; the engine spreads it; nunjucks treats an undefined comparison as false. A leap with `params: { knd: 'eval' }` on `one-test` renders the generic-objective else-branch — real prose, plausible instructions, no error. Cost: the worst failure class by principle — paid tokens, convincing, wrong, undetectable without reading the page source. The Levenshtein guard that protects addressing (`leap.nearest`) does not exist for arguments.

### F4 — Composition failure is misdiagnosed as addressing failure

`leap` treats any render-time "template not found" as a page miss (`missing()`), then answers `not_found: <the page the agent asked for>` with a did-you-mean over entries. A broken `{% include %}` inside an existing page therefore reports that the existing page does not exist. Cost: the remedy points at the wrong layer; the agent re-leaps neighbors and hits the same wall; the truth appears only on stderr.

### F5 — Steps are unindexed by design

`loops` drops every entry without frontmatter, and the authoring contract says step pages carry no frontmatter. The reusable units of the corpus are invisible to the only retrieval surface. Cost: step discovery is impossible through the engine; the path to a step is prior knowledge of two slugs, or a miss plus a fuzzy correction.

### F6 — The discipline prices single-step runs at a full charter

`step.md` is three sentences: leap the loop's charter first, leap the step page next, run one step, stop. The charter fetch buys orientation, not instruction — `lean/bugfix`'s charter is 23 lines, `core/workflow`'s is 96 lines of teaching, all loaded to run one page that may need none of it. Cost: attention dilution with zero instruction value for the step at hand; the larger the loop, the higher the toll.

### F7 — Params round-trip through the agent

The rendered `_loader.njk` output instructs the agent to re-leap `handoff` with the `lens` param; the engine cannot chain one parametric hop into the next. Composition inside a render uses template-local sets and string-concatenated include paths. Cost: every hop's interface is hand-drawn in prose, and the engine stays a dispatcher that cannot see what it is dispatching.

### F8 — In-band errors are hand-written, per site

Two independent sites author error prose inside else-branches: `core/workflow/charter.njk` ("Re-leap with `params: { kind: 'create' }`…") and `lean/handoff/steps/presets.njk` (a lens menu). Cost: failure text is authored per page, delivered as instruction-shaped prose, unmeasurable, and competes with real instructions for attention.

### F9 — No intermediate representation exists

The renderer runs with `noCache: true`; every render re-reads and re-parses from disk; nothing between "the file is listed" (`entries.scan`) and "the page rendered" (`leap`) is machine-checkable. Cost: structure validation, an import graph, and a language server all lack their precondition.

### F10 — The native slot is already reserved

Extension precedence ranks `.qtm` above `.md` and `.njk`, and the live corpus contains none. Cost read as opportunity: a native page format can land without touching resolution order; the open question is what the format must carry, which is this report's reconstruction.

## The Enhanced-Run Gaps

The two stated problems, restated in economic terms:

- Single step outside a workflow: discovery cost is infinite (F5 — no index), and orientation cost is a full charter (F6). The engine's only support is a discipline written for the agent, which is prompt tokens re-paid every session it is loaded.
- Params blindness: the interface is invisible to the engine (F2), so validation at the boundary is impossible (F3), and interface knowledge travels as prose (F7, F8).

| Gap                 | Cost today                                    | Reconstruction section                 |
| ------------------- | --------------------------------------------- | -------------------------------------- |
| Step addressability | infinite discovery + full-charter orientation | Step addressability                    |
| Params visibility   | silent misdelivery + prose interfaces         | Variants as data, Failure as interface |

## The Ledger

Fetches and lines are verifiable from the corpus; both are proxies for tokens (roughly one token per three to four characters of delivered text).

| Flow                                 | Today                                              | Failure path today                               |
| ------------------------------------ | -------------------------------------------------- | ------------------------------------------------ |
| Run one step inside a workflow       | charter fetch + one page per step, just in time    | loud `not_found` + did-you-mean on a bad address |
| Run one step outside a workflow      | 2 fetches: whole charter (23–96 lines) + step page | none — the discipline is folklore                |
| Parametric leap, correct param       | 1 fetch, selected branch only                      | n/a                                              |
| Parametric leap, typo'd param        | 1 fetch, else-branch delivered as instruction      | silent — no signal exists                        |
| Leap on a page with a broken include | isError `not_found` naming the existing page       | wrong remedy; retry loop                         |
| Find a step by topic                 | impossible                                         | n/a — no retrieval surface                       |

Two flows, counted from the live corpus (line counts verifiable in the files cited):

Flow A — run `one-test` from `lean/code` outside a workflow, following `step.md`:

- Fetch the charter: `lean/code/charter.md`, 60 lines delivered. The step at hand needs the classify verdict from it and nothing else.
- Fetch the step: `one-test.md`, 19 lines, one of three variants rendered.
- Orientation outbids instruction roughly 3:1 on this flow. On `core/workflow` the ratio is 96 charter lines to a 23-line step page — roughly 4:1. The toll scales with the loop's teaching weight, not with the step's need.

Flow B — the same flow with a typo'd param (`knd` instead of `kind`):

- One fetch: the generic-objective variant, five rendered lines of plausible instruction delivered as truth.
- No error, no did-you-mean, no signal. The cost is not the fetch — it is everything the agent executes afterward on instructions that were never selected for its case, plus the human attention to notice the flight was generic.

Reconstructed, both flows: Flow A becomes a `loops` result (one line per match) plus the 19-line page, charter fetched only if the step's header declares it. Flow B becomes zero instruction lines and a three-line signature error carrying the accepted values and the nearest param name.

## Reconstruction

### Invariants

Boundary I1 — the engine stays a librarian. Guards, `until` statements, and closures remain charter language; the flywheel interprets them. Engine-side evaluation of control semantics would remove the recency-bias mechanism the product exists to provide.

Boundary I2 — the header never renders. The metadata plane is free tokens; anything that must reach context lives in the body. Whatever the DSL's syntax, the frontmatter/body split is the load-bearing wall.

Boundary I3 — every failure carries its remedy. Errors are generated from declarations and flow through the existing `isError` channel whose semantics the tool description already teaches. Hand-written error prose inside bodies is deleted, not migrated.

Boundary I4 — one page, one fetch. Composition resolves engine-side; the rendered page is the wire format; a `leap` result is always a complete delivery unit.

Boundary I5 — the verb surface stays fixed. New capability means new nouns — indexed pages, declared params, result kinds — not new tools or new `leap` forms. Tool schemas are the only tokens paid every session regardless of use; that surface stays minimal.

### The page contract

Proposed: a page is a header (data plane) plus a body (delivery plane). The header declares the page's entire input surface; the body is its only delivered output. The engine checks the former and delivers the latter.

| Header field          | Declares                         | Read by                        | Delivery cost   |
| --------------------- | -------------------------------- | ------------------------------ | --------------- |
| `description`         | index payload for retrieval      | `loops`                        | zero (stripped) |
| `params`              | name, values, required/default   | `leap` validation, error menus | zero            |
| `facts`               | engine-supplied inputs (hooks)   | render context                 | zero            |
| `include` / `extends` | composition references           | resolver, language server      | zero            |
| `variants`            | exhaustive param-to-body mapping | render selection               | zero            |

The `markdown.ts` frontmatter parser is flat-only — block scalars degrade to empty values. A structured header needs a real parser; `datafile.ts` already parses TOML and YAML for sidecars, so the machinery exists in `core` and is absent only at the page boundary.

One input surface, one failure channel. The header unifies three input classes that today travel by different conventions: params (caller-supplied, spread blind at `leap`), facts (engine-supplied — `{adrs}`, `{okf}`, future hooks), and power-ups (sidecar-resolved — `cmds`, `probes`). One declaration channel, one validation point, one failure channel. The symmetry is the design: whether an input is missing, typo'd, or unresolvable, the response has the same shape — a structured error naming the input, its accepted values, and the nearest match.

Field semantics, not syntax — the concrete grammar is sibling reports' territory. `one-test` reconstructed under the contract:

```text
---
description: One test that fails when the new logic breaks.
params:
  kind: values [eval, deterministic], default generic
variants:
  eval: objective-eval
  deterministic: objective-deterministic
  default: objective-generic
context: classify verdict
---
## objective-eval
The flight is the test. ...(body as authored today)
## objective-deterministic
The commands run green, ...(body as authored today)
## objective-generic
A test exists that fails when the new logic breaks. ...(body as authored today)
```

The three prose bodies already exist verbatim in `one-test.md`; the reconstruction moves their selector from `{% if %}` to the header and gains the exhaustiveness check. Nothing the model reads changes except that the selected variant is now the only one guaranteed correct for the call.

### Variants as data

The replacement for `{% if kind %}` bodies: named body sections mapped from declared param values, with the mapping in the header. `one-test`'s three objectives become three named sections; the header maps `eval`, `deterministic`, and default to them. The check that kills F3 is exhaustiveness: every declared param value has a body, and every body is reachable. An undeclared or misspelled value fails at the boundary with the menu attached, instead of rendering the most plausible branch.

### Failure as interface

Proposed: the miss is the menu. A parametric leap with a missing or invalid param returns a generated signature through `isError`:

```text
not_found: params.kind
values: eval | deterministic
did you mean: knd → kind
```

The pattern already exists twice in the corpus as hand-written prose (F8); the reconstruction automates it from declarations, uniformly, at zero authoring cost. The same split fixes F4: an include that does not resolve returns a composition error naming both the including page and the missing reference — a different error class from an addressing miss, with a different remedy. The Levenshtein machinery extends from path segments to param names for the did-you-mean.

### Step addressability

Proposed: step pages carry frontmatter — `description` (the objective, already authored as the first section of every step page) plus a `context` declaration of what the page assumes. Three consequences:

- `loops` indexes steps as a distinct result kind; the `Leap` union already carries the step form (`{name, step}`), so the result shape needs one field, not a new tool.
- The two-leap discipline in `step.md` becomes a declaration: pages that need the charter say so; pages that do not, skip the fetch. The discipline moves from folklore re-paid per session to data paid once per page.
- Single-step run cost drops from charter-plus-page to search-result-plus-page, with the charter fetched only when the header asks for it.

### Composition as declaration

Proposed: includes, extends, and preset pulls become header references instead of in-body nunjucks. The loader/preset pattern in `lean/handoff` — set a variable, concatenate a path, include it — becomes a declared reference with the lens as a declared param. Nunjucks inheritance survives as visible structure: the graph the renderer already walks becomes the graph the engine, the linter, and a language server can walk. The exhaustiveness and reference checks in the previous two sections are the first two lint rules.

The grammar itself gains a shape checker without gaining an evaluator. The spec already separates machine-checkable shape — the two condition forms, the no-nested-cycles rule, attribute presence — from interpretable semantics. Checking shape costs zero delivery tokens and lives engine-side; semantics stay with the model, per I1.

## Hooks and Remote Agents

Hooks are token substitution devices. The precedent is `cmds` argument substitution: `{okf}` and `{adrs}` are engine facts injected at resolve time (`leap` cmds resolver). A hook generalizes this — a declared fact the engine computes per connection, replacing prose that would otherwise teach the agent to gather the value with tool calls and result tokens. Declared in the header, a missing hook fails like a missing param: structured error, remedy attached.

A worked example of the substitution economics. `lean/code/cmds.toml` carries `pass = "pnpm exec nx test loop"` under the `[one-test]` table; a `{okf}` token in any argument resolves to the connection's OKF store path before delivery. The agent receives a ready command line — no tool call spent locating the store, no result tokens spent reading the filesystem, no instruction tokens spent teaching the path. A hook such as `git-diff-files` generalizes exactly this shape: computed value in, instruction tokens out.

Remote agents change the transport, not the contract. The `Space` is already resolved per connection — templates, roots, and facts are per-client — so the rendered page remains the wire format and the `leap` call remains the RPC: params and facts in, one complete page out. Boundary: the include graph must stay engine-resolvable. Declaration over embedding is what keeps resolution server-side and the wire format a single string.

## Tool-Surface Economics

Two teaching surfaces exist, with opposite cost curves. Tool schemas (`LEAP_SCHEMA` and friends) are always-on tokens: paid every session, per agent, whether or not the capability is used. Skill references and step pages are just-in-time tokens: paid only when loaded. The current split is sound — four compact forms on the tool, everything else JIT.

Choice: keep that split. Step search arrives as a result kind on `loops`, not a fifth `leap` form. Param menus arrive as generated error text, not as schema enumeration in the tool description. The DSL grows the noun surface (pages, params, facts) and holds the verb surface fixed.

## What Not to Build

- No expression language in guards or closures. The spec's boundary is the product's mechanism; the DSL formalizes shape, not semantics.
- No engine-executed control flow. The engine that drives the workflow cannot also hide future steps from the interpreter — the JIT mechanism dissolves.
- No schema language beyond what an error message can teach back. Enum values, required, default. A JSON-Schema-class surface would move interface documentation back into always-on tokens and fail the self-teaching test.
- No template logic in bodies beyond the grammar. Variant branching becomes declared variants; free-form `{% if %}` in delivery prose is the F1/F3 root cause and does not migrate.
- No folding of `cmds`/`probes` into page bodies. They are engine-resolved inputs, not instructions; they stay sidecars (or header-pointed) with one resolution authority.

## Risks

- Header drift: the header says `lens`, the body branches on `kind`. Mitigation: the variant and reference checks are lint rules; `core/workflow` already carries a lint step, so the corpus has the discipline slot for them.
- Enum rigidity for the plumber. Params stay open strings unless the page declares values; declaration is opt-in exactly where branching exists.
- Search noise once steps enter the index. The result `kind` discriminator plus the path field's existing BM25 weight separates `lean/code` the loop from `lean/code/steps/write` the page; queries that blur them were already ambiguous.
- Menu verbosity. A generated menu is discovery tokens; cap it at the signature — values and one line each, never body excerpts.
- Remote cache invalidation. `noCache: true` re-reads per render, which serves live editing but not scale; an IR would change this, and that is a compute decision, not a token decision.

## References

- `docs/261210-01-control-grammer/01-spec.md` — control grammar: constructs, levers, failure-mode tables, the no-evaluator boundary.
- `.agents/quantm/workflows/` — the live corpus: `lean/code`, `lean/bugfix`, `lean/handoff`, `core/workflow`, `lab`, `okf/classify`.
- `apps/loop/src/tools/loop/` — `leap.ts`, `loops.ts`, `entries.ts`, `schemas.ts`, `kind.ts`.
- `apps/loop/src/core/` — `renderer.ts`, `ranker.ts`, `prompts.ts`, `datafile.ts`, `markdown.ts`.
- `apps/loop/src/prompts/skills/qtm/references/step.md` — the run-one-step discipline.
