---
title: DSL Investigation — Maintainability
description: The maintainability lens on the workflow corpus — first-principles decomposition of the authoring surface, and the reconstructed form.
---

# Scope

This report is the maintainability lens on one question: should the workflow authoring surface become a custom DSL, and if so, what shape keeps it maintainable?

The evidence base is closed: the control grammar spec, the live corpus under `.agents/quantm/workflows/`, the engine surface under `apps/loop/src/tools/loop/`, the compiler core under `apps/loop/src/core/`, and the run-one-step discipline at `apps/loop/src/prompts/skills/qtm/references/step.md`. Everything below is grounded in those five sources. Where a claim depends on code outside them (the server assembly, the sync surface), the report says so instead of guessing.

Lens: maintainability. Expressiveness and agent-experience lenses belong to sibling reports.

# The system as it stands

## The engine is a delivery and search surface, not an executor

Two MCP tools carry the product. `loops` ranks entries with a BM25-style scorer over frontmattered pages. `leap` resolves a call to a candidate list, renders the winning file through Nunjucks with `{...facts, ...params}` in context, strips frontmatter, and returns the body.

Nothing in `apps/loop/src/tools/loop/` or `apps/loop/src/core/` parses the `<workflow>` block. Compilation is template rendering plus frontmatter stripping. The control grammar — `step`, `cycle`, `condition` — is delivered as rendered text and interpreted by the flywheel agent. The spec is explicit: conditions are checkable statements, never expressions, and "there is no evaluator."

Boundary: the control flow's runtime home is the agent's reading, not the engine. Any reconstruction must preserve this — the product's bet is prompt-as-program, agent-as-interpreter, and the maintainability problem must be solved without relocating the interpreter.

## What a workflow is, physically

Fifteen workflows across four families: `core` (2), `lab` (1), `lean` (6), `okf` (6). Eighty-three tracked files.

| Artifact         | Count | Formats             | Where                                 |
| ---------------- | ----- | ------------------- | ------------------------------------- |
| Charters         | 15    | 9 `.njk`, 6 `.md`   | `workflows/<family>/<name>/charter.*` |
| Step pages       | 59    | 42 `.njk`, 17 `.md` | `workflows/<family>/<name>/steps/`    |
| Command tables   | 3     | `.toml`             | `lean/code`, `okf/lint`, `core/eval`  |
| Probe tables     | 1     | `.yaml`             | `lean/code`                           |
| Command scripts  | 2     | `.py`               | `okf/lint/_cmds/`                     |
| Preset fragments | 2     | `.njk`              | `lean/handoff/presets/`               |
| Loader fragment  | 1     | `.njk`              | `lean/handoff/_loader.njk`            |

Six formats in one corpus: markdown, XML-in-markdown, Nunjucks, TOML, YAML, Python. One workflow's definition — say `lean/code` — spans `charter.md`, ten files under `steps/`, `cmds.toml`, and `probes.yaml`, each joined to the others by a different convention: markdown headings, XML attributes, directory position, TOML table keys, YAML map keys.

The section conventions drift too. `lean/code/charter.md` marks its sections with markdown headings (`## identity`, `## forbidden`, `## mission`); `core/workflow/charter.njk` marks the same content with XML tags (`<forbidden>`, `<tone>`, `<engine>`, `<pages>`). `lean/handoff/steps/` mixes `presets.njk` and `checklist.md` in one directory. `cmds` comes in two shapes: the flat form (`[one-test]` with `pass = "..."` in `lean/code/cmds.toml`) and the rich form (`[net-state.lint]` with `command`/`filename`/`args` in `okf/lint/cmds.toml`).

# First principles: what is a workflow, minimally

Break the artifact into orthogonal concerns and ask one question of each: is this data or behavior?

| Concern             | What it is                                                            | How it is expressed today                                                            | Kind                    |
| ------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------- |
| Control             | `step`/`cycle`/`condition` graph with `order`, `halt`, guards, limits | XML-in-markdown inside charters                                                      | Data                    |
| Instruction payload | natural-language prose per step                                       | `steps/*.md`, `steps/*.njk` bodies                                                   | Data (prose)            |
| Parameterization    | variants selected per flight (`kind`, `lens`)                         | Nunjucks `if/elif/else` on context variables                                         | Data                    |
| Composition         | shared fragments (`_os/interpreter.njk`, `_loader.njk`, presets)      | Nunjucks `include`, one computed path via `set`                                      | Data                    |
| Machine affordances | cmds, probes, fact substitution                                       | TOML/YAML sidecars joined by directory position; `{okf}`/`{adrs}` string replacement | Data                    |
| Discovery           | name → entry inversion, BM25 search, `kind` routing                   | engine code over frontmatter and file layout                                         | Data                    |
| Delivery            | one step at a time, blind to the future                               | `leap` rendering + the step.md discipline                                            | Behavior (correctly so) |

Every concern except delivery is data. Yet the corpus expresses most of them through a behavior language — general-purpose template logic — or through file-layout conventions that only the engine's walk and the agent's discipline can decode.

That is the root cause, stated from first principles: **data concerns expressed in a behavior medium, joined by convention instead of declaration.** Everything in the failure-mode list below is a symptom of this one mismatch. YAML and TOML fail as replacements because they can express the data but not the composition and variant selection. Nunjucks succeeds at composition and selection but buries the data. The middle ground is a language that keeps the data declarative while giving composition and selection a declarative form — not a computed one.

Two facts sharpen the picture. First, the corpus already began this migration in miniature: frontmatter is the one declared, engine-read surface (`description` feeds `loops` ranking; `kind: inline` flips routing in `kind.ts`), and the `.qtm` extension already outranks `.md` and `.njk` in `entries.ts` — the slot for a declarative workflow document is reserved and unused, zero `.qtm` files in the corpus. Second, the payloads must stay prose: the product's core asset is natural-language instruction pages delivered just-in-time. The reconstruction is about the skeleton, not the flesh.

# Failure modes

Each failure mode below is observable in the corpus today. The table maps them to their root cause in the mismatch above.

| #   | Failure mode                                                     | Root cause                          |
| --- | ---------------------------------------------------------------- | ----------------------------------- |
| FM1 | Shotgun surgery: one conceptual change touches many files        | joins by convention                 |
| FM2 | Convention drift across families                                 | no single schema                    |
| FM3 | Params are prose: invisible, unvalidated, unoffered              | data in behavior medium             |
| FM4 | Step inventory is unsearchable                                   | discovery keyed to frontmatter only |
| FM5 | Param errors surface as navigation errors                        | computed references                 |
| FM6 | The control grammar is untoolable: unvalidated, unrefactorable   | XML inside template logic           |
| FM7 | Resolution semantics are hidden in file-naming rules             | joins by convention                 |
| FM8 | Cross-workflow edges are rendered prose, invisible to the engine | no declaration surface              |

## FM1: shotgun surgery

Adding a preset lens to `lean/handoff` today: write `presets/<name>.njk`, then hand-edit the recovery prose in `steps/presets.njk` to list the new name — an enum maintained by hand beside the directory that actually holds the values. The recovery sentence for the missing `lens` param is maintained twice in `okf/distill` — once in `charter.njk` (the `elif lens != 'domain' and lens != 'concept'` branch: "This charter requires a lens…") and once in `steps/audit.njk` ("This step requires the lens param…"). Two files, one fact, no mechanism keeping them identical.

Renaming a step touches the charter's `<step name>`, the page filename `steps/<name>.md`, every `order` attribute downstream, and any prose in other workflows that names the step — the cross-references are free text.

## FM2: convention drift

Charters split 9 `.njk` / 6 `.md`; step pages split 42 `.njk` / 17 `.md`; `lean/handoff/steps/` mixes both extensions in one directory. Section markers differ between families (markdown headings vs XML tags). Cmds tables have two shapes. One family carries `probes.yaml`; none other. A new workflow author copies whatever neighbor is nearest, and the reviewer has no mechanical check to catch the drift. The drift is not aesthetic — the two charter conventions produce different engines-visible surfaces (frontmatter parsing, template rendering) and different failure modes.

## FM3: params are prose

Four parameter contracts exist in the corpus. All four are declared only inside prose bodies and template conditionals:

| Workflow             | Param  | Domain                   | Recovery text                                     | Maintained                                        |
| -------------------- | ------ | ------------------------ | ------------------------------------------------- | ------------------------------------------------- |
| `core/workflow`      | `kind` | `create`, `refine`       | hand-written `{% else %}` branch in `charter.njk` | 4 files (charter + 3 step pages branch on `kind`) |
| `lean/code` one-test | `kind` | `deterministic`, `eval`  | hand-written `{% else %}` in `steps/one-test.md`  | 1 file                                            |
| `lean/handoff`       | `lens` | `changelog`, `diagnosis` | hand-written list in `steps/presets.njk`          | 2 files (presets page + preset fragments)         |
| `okf/distill`        | `lens` | `domain`, `concept`      | hand-written `elif` guard in charter and step     | 2+ files                                          |

The engine's contract for params is `params: z.record(z.string(), z.unknown())` — "Optional extra data for dynamic steps." It passes them into the render context and knows nothing more. `loops` cannot offer them; `leap` cannot validate them; the recovery prose is the only error message, and it is hand-maintained at every consumption site.

## FM4: step inventory is unsearchable

`loops` indexes frontmattered pages only; the comment in `loops.ts` is explicit: "bare files (steps, notes) are never indexed." Step pages carry no frontmatter by the authoring discipline (`core/workflow`'s pages section: "step pages carry no frontmatter"). So all fifty-nine step pages — the actual units of work — are invisible to search. The only lookup path for a single step outside a workflow is the discipline written for the agent, `step.md`, in full:

```
Leap the loop's charter first.
Leap the step page next. Run one step, stop.
```

Two lines of prose are the entire "run one step" feature. The agent must know to leap the charter, find the step name, leap the page, and stop — and nothing assembles the step's context (its cmds, its params, the charter's mission) when it does.

## FM5: param errors surface as navigation errors

`steps/presets.njk` does this: `{% set x = 'workflows/lean/handoff/presets/' + lens + '.njk' %}{% include x %}`. A typo in `lens` produces a Nunjucks "template not found" for the computed path. `leap`'s `missing()` check treats that as a page miss and returns `not_found` with a nearest-entry hint — Levenshtein distance over the entry index, at the wrong level of abstraction. The user asked for a value from a two-element domain and got a file-system suggestion. The error should have been: `lens: 'diagnosys' is not one of changelog, diagnosis`.

## FM6: the control grammar is untoolable

The grammar is well-specified — closed construct set, explicit nesting rules, a failure-mode table per construct — and none of it is machine-enforced. No parser exists in the engine. The nesting rule ("`cycle` MUST NOT nest within another `cycle`") is checked by nothing; `order` presence is checked by nothing; name-to-page correspondence is checked only at runtime by the product's fail-loud delivery. Worse, in the charters that template their control flow, the grammar is not even statically present: `core/workflow/charter.njk` holds two `<workflow>` variants selected by `{% if kind %}` with a prose else branch, and `okf/distill/charter.njk` selects its block by `lens`. Extracting the graph statically means evaluating general-purpose template code first.

The corpus's own quality gate for this is agent-flown, not machine-run: `core/workflow/steps/lint.njk` is a checklist a workflow-flying agent walks. Validation happens when someone flies the lint loop, not on save, not in CI. (`okf/lint` does carry a mechanical script, `_cmds/mechanical.py` — precedent that mechanical checks already live beside agent lints, wired through a cmds entry.)

## FM7: resolution semantics are hidden in file-naming rules

The walk in `entries.ts` encodes real semantics with no surface: `_`-prefixed entries are invisible; extension priority is `.qtm` > `.md` > `.njk` with one entry per base name; TOML shadows YAML "malformed or not"; roots resolve first-wins with no merge; cmds scripts resolve by joining `_cmds/` + the `filename` key; `{okf}`/`{adrs}` in cmd args are string-replaced engine facts, "every other braced word is a hint."

One concrete edge effect: `lean/handoff/presets/changelog.njk` is not `_`-prefixed, so the walk indexes it, and `name()` inverts its path to `{name: 'handoff', routine: 'presets'}` — a phantom routine. Leaping that suggestion returns `not_found`, because no charter exists under `presets/`. A directory of fragments leaks into the call index as a workflow call shape that cannot resolve.

## FM8: cross-workflow edges are rendered prose

When `lean/bugfix` wants to hand off with a lens, its step page does `{% set lens = 'diagnosis' %}` and includes `_loader.njk`, which renders: "Enter the `handoff` of loops with the `lens` param as `"diagnosis"` where required." When `okf/compiler` fans out to `okf/distill`, the spawn instructions — "the distill workflow once per leaf path, `lens: domain`" — are prose bullets in `compile.njk`. The engine cannot follow these edges, cannot type-check them, cannot render a corpus-wide call graph. They are also invisible to the manifest discipline, which stamps files, not relationships.

# What Nunjucks actually bought

Nunjucks was chosen for inheritance and a proven grammar. Measure what the corpus actually uses across all eighty-three files:

| Construct                                                | Occurrences      | What it does                                                                            |
| -------------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------- |
| `{% if %}` / `{% elif %}` / `{% else %}` / `{% endif %}` | 17 / 4 / 17 / 17 | variant selection on params                                                             |
| `{% include %}`                                          | 4                | shared fragments: `_os/interpreter.njk`, `_loader.njk` (×2), one dynamic preset include |
| `{% set %}`                                              | 3                | building dynamic include paths (the one untoolable pattern)                             |
| `{{ okf }}` / `{{ adrs }}`                               | 32 / 5           | engine fact interpolation into prose                                                    |
| `{{ lens }}`                                             | 2                | param interpolation into prose                                                          |
| inline conditional expression                            | 1                | one vocabulary swap in `okf/distill/charter.njk`                                        |
| `extends`, `block`, `macro`, `for`, filters              | 0                | unused                                                                                  |

The inheritance that motivated the engine choice — `extends`/`block` — is never used. The felt need behind "inheritance" resolves, on inspection, into two smaller needs: **variant selection** (pick one whole body by param: `create`/`refine`, `domain`/`concept`, `deterministic`/`eval`) and **fragment inclusion** (share `_os/interpreter.njk`, `_loader.njk`, presets). Both are declarable. The only constructs that resist declaration are the three `{% set %}`s — computed include paths — and those are precisely the construct that defeats static analysis and misroutes errors (FM5).

Choice: the language requirements are much smaller than the language employed. The middle ground is not a compromise between YAML and Nunjucks; it is the six used constructs projected into a schema-carrying form, with the computed path pattern designed out.

# Reconstruction

## Requirements

| #   | Requirement                                                                  | Source                                         |
| --- | ---------------------------------------------------------------------------- | ---------------------------------------------- |
| R1  | Step payloads stay natural-language prose, separately deliverable            | the product's JIT bet                          |
| R2  | The control grammar becomes machine-parseable and machine-checkable          | spec's own rules (nesting, `order`, name↔page) |
| R3  | Params are declared: name, domain, required/default, consumers               | FM3, FM5                                       |
| R4  | Composition and variant selection are declared, never computed               | the histogram; FM5                             |
| R5  | Affordances (cmds, probes, later hooks) are declared at the scope they serve | FM1, FM7                                       |
| R6  | Facts are declared inputs (`uses: okf, adrs`)                                | 37 interpolations, invisible until read        |
| R7  | Steps become first-class addressable, searchable resources                   | FM4, step.md                                   |
| R8  | The form is LSP-able: deterministic parse, stable positions, semantic model  | the tooling ask                                |
| R9  | The resolution grammar and root layering survive unchanged                   | entries.ts already anticipates `.qtm`          |

## The form: a declaration layer over prose payloads

Proposed: split each workflow into one manifest and its payload pages.

The manifest is a `charter.qtm` — the extension already has first priority in the walk, and `seek()` already resolves `['workflows', name, 'charter']` by base name, so the file slots into the existing resolution grammar with zero changes to `entries.ts`, `name()`, or `seek()`. It carries everything that is data: the control graph (the existing grammar, unchanged in semantics), param declarations, variant and fragment references, affordance references, fact dependencies, and one-line abouts per step.

The payloads stay `steps/<name>.md` — prose, JIT-delivered, unsearchable by content but declared by the manifest (see R7). Prose keeps a bounded slot syntax for fact/param interpolation — `{{ okf }}` without logic — which is a substitution, not a template language.

Candidate syntax for the manifest, illustrative — the `lean/code` fragment from the grammar spec's example, reconstructed:

```
workflow code
  description: Code changes on minimal surface area.
  kind: inline
  uses: [adrs, okf]
  param kind: deterministic | eval
    default: none
    recovery: "leap again with params: { kind: 'deterministic' } or { kind: 'eval' }"

  step scope (1)
  step ladder (2)
  condition (3)
    when "nothing is needed"
      step stop-skip (1) inline halt "nothing is needed"
    default
      step plan (1)
  ...
  cmds: cmds.toml
  probes: probes.yaml
```

Not normative — the point is the shape: the graph and its declarations in one parseable document, payloads referenced by name, params with domains, affordances referenced explicitly instead of joined by directory position. An XML element form (`<param name="kind" values="deterministic eval">`) is equally valid and closer to today's grammar; the decision between forms belongs to the expressiveness lens, not this one. The maintainability requirements are form-independent: one document, machine-parseable, declarations not computations.

The element form is worked end-to-end on a live workflow — `okf/compiler` translated manifest-plus-payloads, prose verbatim, at `examples/05-maintainability/`.

What retires, concretely: all seventeen `if` branches (variant selection becomes declared variants — separate payload bodies or variant sections, selected after validation), all four hand-written recovery texts (generated from the domain declaration), the three computed include paths (a declared fragment map: `lens → presets/<lens>`), and the enum drift in `presets.njk` (generated from the fragment set or declared once in the manifest). What remains Nunjucks-shaped: nothing, if the slot substitution and variant resolution are engine-owned — the renderer becomes a resolver over declarations instead of an evaluator over source.

## The three named problems, answered

Single step outside a workflow. The manifest names every step with an about-line, so `loops` can index steps as second-class entries: searchable, carrying workflow context, offered with their params. A step leap assembles the step payload, its step-scoped cmds, its param requirements, and the charter's mission digest — the engine does what `step.md` asks the agent to remember. The discipline becomes an affordance instead of a rule.

Engine blind to params. Declared once in the manifest, validated before render: an invalid `lens` returns `lens: 'diagnosys' is not one of changelog, diagnosis` — a param-level error, never a misattributed `not_found` (FM5 closes). Discovery is mechanical: `loops` offers params with matches; the generated recovery text teaches the domain at the point of failure.

Scattered templates. One manifest joins what directory position joined before. Cmds and probes stay sidecar files — root layering ("Commands belong to the repo that declares them; this file is the bundled default," per `core/eval/cmds.toml`) needs them independently resolvable — but the join is a declared reference, and the two cmds shapes converge on the rich form. The phantom-routine artifact (FM7) disappears because fragments are referenced from the manifest, not discovered by walking un-prefixed directories.

# The language server path

An LSP needs three things the corpus cannot offer today and the manifest offers immediately: a deterministic parse (the `.qtm` grammar, with positions for every node), a semantic model (steps, params, variants, fragments, affordances, cross-workflow references), and checkable invariants.

The diagnostics write themselves from the spec's own failure-mode tables — the grammar spec is already a lint specification:

| Diagnostic                              | Rule source                                      |
| --------------------------------------- | ------------------------------------------------ |
| `order` missing on a node               | spec: ordering drift                             |
| `cycle` nested in `cycle`               | spec: nesting rule, unenforced today             |
| `name` with no `steps/<name>.` page     | spec: lookup mismatch, fail-loud at runtime only |
| param value outside domain              | declared domain, FM5                             |
| fragment reference unresolvable         | declared fragment map                            |
| cmds reference to missing `_cmds/` file | leap's runtime warn today                        |
| unused payload page                     | walk artifact today                              |

Completion offers step names, param domains, fragment paths. Rename refactors a step across manifest, page, and cross-references in one action. Hover shows a param's domain or a step's about. The prose payloads stay outside the semantic model — markdown tooling handles them; the manifest is the LSP's entire substrate.

Honesty about cost: an LSP is a multi-month investment — parser, semantic model, server, editor integration. The argument for spending it is that every dollar lands: the substrate is parseable. Today, no tooling budget can land at all; in the charters verified above, the grammar is not even statically present.

# Hooks and remote agents

The cmds rich form is already a proto-hook: a declared name, a binding (`command` + `filename` + `args`), and engine-side argument substitution for `{okf}`/`{adrs}`. A hook generalizes exactly this shape — declared name, binding, argument schema — with the invocation moving from the agent copying a rendered command line to the engine executing the binding. The manifest is the precondition: hooks that ride on directory conventions and string substitution cannot be typed, cannot be offered by `loops`, and cannot fail with a named error. Hooks that are declared entries in the manifest can.

Remote agents fit the same slot from the other direction: a step whose consumer is remote is a delivery-transport change, declared on the step, resolved by `leap`. Neither feature requires new grammar. Both require the declaration surface that does not exist yet — which is why "eventually the system will consume hooks" is itself an argument for the DSL, not a future concern to defer.

# Migration

Strangler pattern, per-family, lowest template logic first. The engine changes needed to begin are small: a `.qtm` parser and validator behind the existing resolution; the walk, `seek()`, and `name()` already handle the file.

| Phase | Target                                         | Why this order                                                                                                                                               |
| ----- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0     | Schema + validator; run it over the old corpus | the flags are the migration checklist; precedent: `okf/lint`'s mechanical script                                                                             |
| 1     | `lean` (6 charters)                            | 5 of 6 are already static `.md`; template logic concentrates in `one-test.md` and `presets.njk`                                                              |
| 2     | `okf` (6 charters)                             | facts-heavy (`{{ okf }}` ×32) but branch-light outside `distill`                                                                                             |
| 3     | `lab`, `core/eval`                             | small; `eval`'s cmds carries the layering comment to preserve                                                                                                |
| 4     | `core/workflow` last                           | it is the authoring teacher — its own steps encode the page discipline, so it must be retaught to emit `.qtm` or every new workflow arrives in the old shape |

Constraint to respect throughout: `.agents/quantm/workflows/` flows up through loopback to the seed at `apps/loop/src/prompts/workflows/`, loopback runs only after a sanctioned eval, and the manifest stamps the committed surfaces. Migration is therefore gated, family by family, on the existing promotion discipline — a feature, not an obstacle: each family's conversion flies the lint loop before promotion, and the new validator's output is the lint's mechanical prefix.

# Risks and what we lose

Loss of the escape hatch. Nunjucks is general-purpose: any logic is expressible, so any future composition need is immediately servable. A closed DSL converts each new need into a language decision. This is the point — the grammar spec's own stance is "the grammar omits nothing," and the corpus empirics agree (six constructs across eighty-three files) — but the trade is real. Mitigation: grow the affordance layer (hooks), not the syntax.

Two audiences. The plumber writes the manifest; the agent consumes the rendered payloads. The plumber test: `lean/code/charter.md` is already the target shape — prose sections plus a workflow block, no template logic. An author who can write that file can write its `.qtm` form. The failure mode to guard against is syntax creep: every construct added for the agent's benefit taxes the plumber. The histogram is the budget line.

The DSL is a product. Versioning, docs, an owner. An internal language without an owner rots faster than a borrowed one, because no upstream community maintains it. This is the largest hidden cost of the middle ground and should be priced into the go decision, not discovered after.

Untested claims. Everything above the failure-mode section is analysis; the reconstruction is a hypothesis. The load-bearing assumptions: that the six used constructs cover future composition needs (falsifiable by corpus growth), and that the authoring teacher (`core/workflow`) can be retaught without breaking the eval-gated promotion flow (falsifiable in phase 4).

# Recommendation

Build the declaration layer; retire the behavior layer.

Specifically: a `charter.qtm` manifest per workflow carrying the control graph (semantics unchanged from the spec), param declarations with domains, variant and fragment references, affordance references, and fact dependencies — with payloads staying prose and the renderer becoming a resolver over declarations. The `.qtm` slot is already reserved by the engine; the resolution grammar already resolves it; the corpus already started the pattern in frontmatter.

Sequence: validator first (its output over the old corpus is both the migration checklist and the first dividend), step addressability second (`loops` indexing steps, leap assembling step context), param declaration third (closes FM3 and FM5), LSP fourth, hooks and remote agents as the affordance layer matures.

Do not adopt YAML or TOML as the manifest format: they join the data but cannot express variant selection and fragment composition without re-importing a behavior language alongside them. Do not keep Nunjucks as the authoring surface: the corpus does not use its inheritance, and its one irreplaceable pattern — computed includes — is the direct cause of the worst failure modes. The middle ground is a schema-carrying assembly language with prose payloads: declarative where the corpus is data, silent where the corpus is prose, and parseable everywhere.

# Appendix: evidence inventory

## Corpus census (git-tracked, `.agents/quantm/workflows/`)

| Measurement  | Value                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------- |
| Workflows    | 15 (`core` 2, `lab` 1, `lean` 6, `okf` 6)                                                 |
| Files        | 83                                                                                        |
| Charters     | 15 — 9 `.njk`, 6 `.md` (a 16th `charter.njk` under `core/workflow/steps/` is a step page) |
| Step pages   | 59 — 42 `.njk`, 17 `.md`                                                                  |
| Cmds tables  | 3 `.toml` (flat and rich shapes)                                                          |
| Probes       | 1 `.yaml`                                                                                 |
| Formats      | markdown, XML-in-markdown, Nunjucks, TOML, YAML, Python                                   |
| `.qtm` files | 0 (extension reserved, priority 1 in `entries.ts` EXT)                                    |

## Nunjucks feature histogram

`if`/`elif`/`else`/`endif` 17/4/17/17; `include` 4; `set` 3 (all dynamic include paths); `{{ okf }}` 32; `{{ adrs }}` 5; `{{ lens }}` 2; inline conditional 1; `extends`/`block`/`macro`/`for`/filters 0.

## Param contracts

| Location                                     | Param  | Domain                   | Evidence                                                                      |
| -------------------------------------------- | ------ | ------------------------ | ----------------------------------------------------------------------------- |
| `core/workflow/charter.njk`                  | `kind` | `create`, `refine`       | if/elif/else over three `<workflow>` variants; recovery prose in `{% else %}` |
| `lean/code/charter.md` + `steps/one-test.md` | `kind` | `deterministic`, `eval`  | prose contract in `classify` step body; if/elif/else in the step page         |
| `lean/handoff/steps/presets.njk`             | `lens` | `changelog`, `diagnosis` | `{% set %}` + computed include; hand-listed enum in recovery prose            |
| `okf/distill/charter.njk`, `steps/audit.njk` | `lens` | `domain`, `concept`      | elif guard and recovery prose maintained in both files                        |

## Engine facts cited

| Fact                                                                                                            | Source                                                              |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| No parser for the `<workflow>` block anywhere in the engine                                                     | `tools/loop/`, `core/` — delivery is render + frontmatter strip     |
| "There is no evaluator" — conditions are checkable statements                                                   | `docs/261210-01-control-grammer/01-spec.md`                         |
| Steps never indexed by `loops`                                                                                  | `loops.ts` — frontmatter marks loop material; step pages carry none |
| Extension priority `.qtm` > `.md` > `.njk`; one entry per base name; `_`-prefixed skipped                       | `entries.ts` walk                                                   |
| `seek()` resolves `['workflows', name, 'charter']` by base name — a `charter.qtm` needs zero resolution changes | `leap.ts`                                                           |
| Params pass into render context as `z.record(z.string(), z.unknown())`, undeclared                              | `schemas.ts`                                                        |
| Computed include → "template not found" → `not_found` + nearest-entry hint                                      | `leap.ts` `missing()`, `presets.njk`                                |
| TOML shadows YAML "malformed or not"; first-root-wins, no merge                                                 | `datafile.ts`, `leap.ts` cmds/probes resolvers                      |
| `{okf}`/`{adrs}` string replacement in cmd args; "every other braced word is a hint"                            | `leap.ts` cmds resolver                                             |
| Root layering for cmds: "Commands belong to the repo that declares them"                                        | `core/eval/cmds.toml` header comment                                |
| Frontmatter is flat strings; block scalars degrade to empty                                                     | `markdown.ts` `meta()`                                              |
| Quality gate for control shape is the agent-flown checklist                                                     | `core/workflow/steps/lint.njk`                                      |
| Mechanical-check precedent wired through cmds                                                                   | `okf/lint/_cmds/mechanical.py` via `okf/lint/cmds.toml`             |
| Run-one-step is two lines of agent discipline                                                                   | `apps/loop/src/prompts/skills/qtm/references/step.md`               |

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar spec
- `.agents/quantm/workflows/` — the live corpus (census above)
- `apps/loop/src/tools/loop/` — `entries.ts`, `leap.ts`, `loops.ts`, `schemas.ts`, `kind.ts`
- `apps/loop/src/core/` — `prompts.ts`, `renderer.ts`, `datafile.ts`, `markdown.ts`, `ranker.ts`
- `apps/loop/src/prompts/skills/qtm/references/step.md` — the run-one-step discipline
- `examples/05-maintainability/` — the worked translation of `okf/compiler` (this record)
