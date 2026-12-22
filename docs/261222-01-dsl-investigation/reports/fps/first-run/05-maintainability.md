---
title: The Template Layer From First Principles
description: The maintainability lens on the workflow corpus — what actually drifted, why the engine could not see it, and the shape of a middle ground between Nunjucks and YAML.
---

## Scope and Method

Sources read for this report: the control grammar spec (`docs/261210-01-control-grammer/01-spec.md`), the live workflows (`.agents/quantm/workflows/`), the engine's MCP surface (`apps/loop/src/tools/loop/`), and the compilation core (`apps/loop/src/core/`).

The live tree was censused, not just sampled: every template construct was grepped across all 77 content files (54 `.njk`, 23 `.md`), and representative charters and steps were read from each family (core, lean, lab, okf). File-level counts below are exhaustive; content claims are grounded in the files named.

Lens: maintainability. Not developer ergonomics, not performance, not language aesthetics. One question throughout: what does the next person who must change this corpus face?

## The System in One Paragraph

The engine is a stateless renderer with a search index. `leap` resolves a call (`{name, routine, step}` or a free-form `at` path) to a file, renders it through Nunjucks with engine facts (`okf`, `adrs`) and caller `params` as template context, strips the frontmatter, and returns the body (`apps/loop/src/tools/loop/leap.ts`). `loops` ranks frontmatter-bearing entries with BM25 (`apps/loop/src/tools/loop/loops.ts`, `apps/loop/src/core/ranker.ts`). The `<workflow>` XML inside a charter is never parsed by the engine. It is instructions for the agent, which flies the sequence by calling `leap` once per step.

First-principles consequence: because the engine renders but never parses the corpus, nothing structural about a workflow can be checked. The grammar spec defines a vocabulary for agent instructions, not a machine contract. Every convention outside that vocabulary — file layout, section syntax, extension choice, sidecar shape — is advisory. Drift is invisible until a human opens the file.

## The Seven Concerns

A workflow unit, decomposed from first principles, carries seven concerns:

| Concern             | What it is                      | Where it lives today                             |
| ------------------- | ------------------------------- | ------------------------------------------------ |
| Identity and search | `description`, `kind`           | flat frontmatter, parsed by `markdown.ts meta()` |
| Character           | identity, forbidden, mission    | charter prose sections                           |
| Control             | steps, conditions, cycles, halt | XML embedded in prose, unparsed                  |
| Instructions        | step bodies                     | inline XML bodies or separate step pages         |
| Variation           | `params` (`kind`, `lens`)       | Nunjucks variables, undeclared                   |
| Integration         | commands, probes, scripts       | `cmds.toml`, `probes.yaml`, `_cmds/*.py`         |
| Composition         | shared fragments, presets       | Nunjucks includes, one computed                  |

The maintainability failure in one sentence: the data/prose boundary was never drawn. Data (control, variation, integration) lives inside prose files; prose is processed by a template engine; dispatch lives in engine code; variation lives in template logic. Four registers, zero seams.

None of the seven concerns is exotic. Each is a small, well-understood data problem. What makes the corpus hard to maintain is not any one concern's complexity — it is that all seven share one file format that serves none of them precisely.

## The Audit

### Three authoring schools

| School            | Charter sections                                           | Exemplar                                        |
| ----------------- | ---------------------------------------------------------- | ----------------------------------------------- |
| Markdown headings | `## identity`, `## forbidden`, `## mission`, `## workflow` | `.agents/quantm/workflows/lean/code/charter.md` |
| XML-style tags    | `<frame>`, `<forbidden>`, `<objectives>`, `<workflow>`     | `.agents/quantm/workflows/okf/lint/charter.njk` |
| Free prose        | no sections; flow stated in a sentence                     | `.agents/quantm/workflows/lab/charter.njk`      |

Each school is internally consistent. The corpus is not. A maintainer moving between families relearns the conventions each time, and tooling cannot assume any of them.

Step pages drift the same way: `lean/code/steps/plan.md` uses `## objective` headings; `core/eval/steps/fly.md` uses `<frame>`/`<objective>` tags; `okf/lint/steps/net-state.njk` is a bare checklist; `lean/handoff/presets/changelog.njk` uses `<expectations>` tags.

### Three flow notations

| Notation            | Form                                                                  | Exemplar                    |
| ------------------- | --------------------------------------------------------------------- | --------------------------- |
| Declared grammar    | `<workflow>` XML with `step`/`condition`/`cycle`                      | `lean/code/charter.md`      |
| Conditioned grammar | whole `<workflow>` blocks inside `{% if kind == 'create' %}` branches | `core/workflow/charter.njk` |
| Prose arrows        | `Workflow: observe → transform → report.`                             | `lab/charter.njk`           |

The control grammar spec (01-spec.md) defines exactly one of these three. The corpus contains all three. The spec was designed from the use case; the file format around it accreted.

### Extension drift, measured

- 54 `.njk` files and 23 `.md` files in the live tree.
- 26 of 77 content files (34%) contain any template syntax at all.
- 51 files are pure markdown regardless of extension: 29 of the 54 `.njk` files use no template syntax — including every file in `okf/classify`, `okf/compiler`, `okf/indexer`, and most of `okf/lint`.
- The convention is broken in both directions: `lean/code/steps/one-test.md` is a `.md` file containing 4 Nunjucks tags.
- All `{{ }}` interpolation holes (40 across the tree) live in files the okf family needs for fact paths — none in the lean or core `.md` families.

The `.njk` extension no longer signals anything about content. It marks a historical accident: which authoring school the family was born in.

### The step name appears in four places

1. The `name` attribute in the charter's `<workflow>` XML.
2. The step page filename: `steps/<name>.md`.
3. The command table key in `cmds.toml` — `okf/lint/cmds.toml` embeds it in `[net-state.lint]`.
4. The `leap` call the agent makes at runtime.

A rename touches three files across three formats, with zero checks anywhere. The failure surfaces at flight time as `not_found` plus a Levenshtein `did you mean` hint (`leap.ts nearest()`) — an agent-visible error, not an author-visible one. The error is discoverable by the least able participant in the system.

### The routing grammar lives in engine code, twice

`entries.ts name()` is a six-branch positional chain over the `at` path array. `leap.ts seek()` is a five-branch hand-written inverse. Between them they encode: charters at `workflows/{name}/charter` or `workflows/{name}/{routine}/charter`, steps at `workflows/{name}/{routine}/steps/{step}`, plus extension precedence (`.qtm` > `.md` > `.njk`), the `_`-prefix skip, the top-level `agents`/`skills` skip, and the four-segment cap on `at`.

Every layout change is an engine change, shipped in two places that must stay inverses of each other. `name()` is also lossy: any path of five or more segments under a routine collapses to the routine's charter leap — the `presets/` directories resolve to the same call as the charter itself.

The layout is a grammar. It is written nowhere, and it is implemented twice.

### Inheritance by string construction

The corpus contains exactly one computed include, and it is the load-bearing one:

```nunjucks
{% set x = 'workflows/lean/handoff/presets/' + lens + '.njk' %}
{% include x %}
```

(`lean/handoff/steps/presets.njk`.) Consequences:

- No tool can resolve the reference; the include target is a string built at render time.
- An invalid `lens` fails at flight time as `template not found` — the same error as a missing file, with no hint that the parameter was the cause.
- The `presets/` directory is invisible to the entry scanner: entries are files with recognized extensions; include targets are a separate, global namespace. One tree, two namespaces, no cross-check.

This is the mechanism the YAML/TOML comparison calls "inheritance." What it actually is: a hand-built dynamic dispatch, expressed in a string concatenation, invisible to every tool that could check it.

### Undeclared parameters

`kind` and `lens` arrive as bare Nunjucks variables. The engine types `params` as a record of unknown (`schemas.ts WORKFLOW_SCHEMA`). The contract is prose inside the template itself — `core/workflow/charter.njk` states it as text: `Every leap carries params: { kind: 'create' | 'refine' }`.

The only validation in the system is a `{% else %}` branch that renders a re-prompt asking the agent to re-leap with the right parameter. A missing parameter is not a type error; it is a conversational recovery. An author cannot enumerate a workflow's parameters without reading every template that mentions them.

### The homegrown frontmatter dialect

`markdown.ts meta()` parses flat `key: value` lines. Block scalars degrade to empty values — silently, by design, per its own doc comment. The format looks like standard YAML frontmatter but is a weaker dialect. An author who writes valid YAML gets an empty value with no warning, and `loops` skips frontmatter-less files entirely from search.

### Two resolution semantics in one engine

- Entries resolve by root precedence (project, home, bundle — `entries.ts roots()`/`scan()`), then extension precedence within a directory.
- Includes resolve by Nunjucks first-match across all three roots simultaneously, as one flat global namespace (`renderer.ts`, with the render space spanning `roots()` including the bundle).

This is how `{% include '_os/interpreter.njk' %}` inside a project workflow reaches a fragment that exists only in the bundle root. It is also how the same logical name can resolve differently through the two systems — and only one of the two systems performs any shadowing check.

### Sidecars and code in the tree

- `cmds.toml` carries two shapes: string commands (`lean/code`: `[one-test] pass = "..."`) and structured tables (`okf/lint`: `command`, `filename`, `args`) with `{okf}`/`{adrs}` interpolation and an existence check on `_cmds/` scripts.
- `probes.yaml` is a third dialect for the same shape: a name-to-request map.
- `okf/lint/_cmds/mechanical.py` is a Python script shipped inside a workflow directory, with a test file and a committed `__pycache__` directory.
- Resolution is first-root-wins with no merge and no cross-level fallback — an override must copy the entire file (`leap.ts cmds()`).

The structured command table is a hook declaration in embryo: a named operation, an implementation reference, typed arguments, and context interpolation. It exists today as a sidecar convention tied to nothing.

### The writer teaches one school

`core/workflow` is the workflow that writes workflows — the system's own factory. Its `<pages>` section teaches: a loop is `charter.md` and `steps/<name>.md`; the charter carries identity, forbidden, mission, and the `<workflow>` block in that order; lists are wrapped in XML tags named for what they represent.

The okf family does not match this school. Neither does lab. The factory emits one convention while the corpus holds three, because the factory's rules are prose instructions to an LLM, not a schema the engine enforces. Drift is not a discipline failure; it is the format permitting it.

### Duplicated composition stubs

`lean/code/steps/handoff.njk` and `lean/bugfix/steps/handoff.njk` both carry the same two-line stub: set a `lens`, include `workflows/lean/handoff/_loader.njk`. The stub is copy-pasted because no declarative form exists for "this step delegates to handoff with `lens = changelog`." The system's one reusable composition pattern is distributed by duplication.

## What the Template Layer Is Actually Used For

Census of Nunjucks constructs across the entire live tree:

| Construct                                              | Occurrences | Notes                                                |
| ------------------------------------------------------ | ----------- | ---------------------------------------------------- |
| `if` / `endif`                                         | 17 / 17     | variant selection on `kind`, `lens`                  |
| `else` / `elif` / `elseif`                             | 15 / 4 / 2  | both spellings used                                  |
| `include`                                              | 4           | 3 static, 1 computed                                 |
| `set`                                                  | 3           | include-path construction, constant binding          |
| `{{ }}` interpolation                                  | 40          | `okf` 32, `adrs` 5, `lens` 2, one inline conditional |
| `extends`, `block`, `macro`, `import`, `for`, `filter` | 0           | the inheritance machinery, unused                    |

Boundary: this table is the whole story. The template engine was chosen for its inheritance and proven grammar; the corpus uses none of the inheritance machinery — zero `extends`, zero `block`, zero `macro`. What the corpus actually uses is three primitives:

1. Variant selection — conditionals on one or two declared-by-prose parameters.
2. Fragment inclusion — four sites, one of them dynamic.
3. Fact interpolation — engine-provided paths substituted into instructions.

Hypothesis: Nunjucks was selected for a capability the corpus never exercised, and the cost was paid in everything the capability displaced — parseability, reference checking, tooling, and a stable prose zone. The actual requirement is three primitives, all of which are data problems, not template problems.

## What Must Be Preserved

The feature inventory, extracted from usage rather than from capability. Any replacement format must carry all of these or the migration destroys working behavior:

1. Step-page indirection: a self-closing `<step name>` in the charter, its instruction delivered just-in-time by `leap {name, routine, step}`. This is the product's core mechanism.
2. Inline steps: sealed bodies in the flow, for steps whose instructions must not be a separate fetch.
3. The control grammar as specified in 01-spec.md: `step`, `condition` (both forms), `cycle`, `halt`, `carry`, `each`, `until`, `limit`, `overflow`. Conditions remain checkable statements; there is no evaluator, and that is a design constraint, not a gap.
4. Parametric variants: one charter delivering different flows by parameter (`kind: create | refine`).
5. Preset selection: `lens` choosing an expectations page (`changelog`, `diagnosis`).
6. Shared fragments: bundle-owned runtime fragments (`_os/interpreter.njk`) included into project workflows across the root stack.
7. Fact interpolation: `okf`/`adrs` paths substituted into instructions at render time.
8. Step-scoped commands: `cmds.toml` tables, `_cmds/` scripts, `{okf}`/`{adrs}` placeholder interpolation, first-root-wins override.
9. Eval probes: `probes.yaml` name-to-request maps, consumed by the eval flight.
10. Root layering: project over home over bundle, first-root-wins, enabling install and override without editing installed files.
11. Search surface: frontmatter `description` feeding the BM25 index behind `loops`.

## Reconstruction: The Middle Ground

### Boundaries

Boundary: the replacement is a data language for the machine zone and a transport for prose. It is not a general template language, and it does not evaluate guards.

Boundary: guards remain charter-language statements. The no-evaluator principle in 01-spec.md is load-bearing — it keeps closure authority with the charter, not the worker. A DSL that grows guard evaluation recreates the failure mode the grammar was designed against.

Choice: one file per workflow unit stays. The charter remains a document; step pages remain separate files. Just-in-time delivery is the product; a monolithic definition would undo it.

### The two-zone document

Proposed: a workflow file is two zones with different owners and different tooling.

The header zone is declarative and machine-owned: identity (`description`, `kind`), the flow expressed as data in the control grammar's vocabulary, declared parameters, declared presets, declared fragment references, command tables, probe maps. It is schema-checked at load and never delivered to the agent.

The prose zone is verbatim and agent-owned: character sections, step instructions, preset bodies. No template syntax, no escaping rules, no interpolation except declared placeholders. What the author writes is what the agent reads.

Shape sketch, for discussion — the concrete syntax is an open choice, the zone boundary is not:

```text
---
description: Code changes on minimal surface area.
kind: agent
params:
  lens: [changelog, diagnosis]
flow:
  - step: scope
  - step: ladder
  - condition:
      when: nothing is needed
      then: [step: stop-skip, inline: true, halt: nothing is needed]
      default: [step: plan]
---
## identity

The lazy coder — competent, not careless.
```

The sketch shows the two moves that matter: the flow moves from prose-embedded XML into checked data, and the character prose moves into a verbatim zone with no syntax to respect. Whether the header is a strict YAML subset with a JSON Schema, an HCL-shaped block grammar, or a custom syntax is a decision with its own trade-offs (see Syntax Candidates below) — but it is a decision about serialization, not about semantics.

### Variation as declared variants

The `{% if kind == 'create' %}` pattern becomes a variant declaration: the header names the parameter and its values; each value selects a flow. The engine validates the parameter before render and selects the branch; the template conditional disappears. The `{% else %}` re-prompt becomes a type error at `leap` time, returned before any prose is delivered.

The census shows variant selection is conditional-on-one-or-two-parameters everywhere. No template-level generality is lost by making it data.

### Composition as named references

The three static includes and the one computed include become declared references: a header names the fragment or preset it uses, by name, in the same vocabulary the engine resolves. The preset registry replaces the string-built include path — `lens` selects among preset bodies that are declared in one place, whether inline or as named references to files.

References resolve through one namespace with one precedence rule — the root stack that entries already use. The second, invisible namespace (include targets) disappears. A broken reference is an unresolved-symbol diagnostic, not a runtime `template not found`.

The copy-pasted handoff stubs become one line: this step delegates to `handoff` with `lens = changelog`. The delegation is a reference, not a duplicated template.

### Integration as bound tables

Commands and probes move into the header as tables bound to step names. The bindings are checked at load: a command table for a step that does not exist in the flow, a `_cmds/` script that does not exist on disk, a placeholder that is not a declared fact — each is a load-time error instead of a `console.error` warning or a `no_commands` string sentinel returned to the agent.

The structured command table (`command`, `filename`, `args`) is already the right shape. Promoting it from sidecar convention to header declaration is a move, not a redesign.

### The dispatch grammar becomes data

With the flow declared in the header, `entries.ts name()` and `leap.ts seek()` collapse into one resolution table owned by the engine. The layout convention (`workflows/{name}/{routine}/steps/{step}`) either becomes the single documented rule or moves into the DSL's resolution rules. Either way, the grammar stops being two hand-kept inverses.

### Language service

What blocks a language server today:

| Blocker                | Cause in the current system                                                             |
| ---------------------- | --------------------------------------------------------------------------------------- |
| No parseable grammar   | control XML is embedded in prose; the engine renders, never parses                      |
| No name resolution     | includes are global paths across three roots; one target is computed at render time     |
| No symbol table        | parameters, presets, and steps are conventions, not declarations                        |
| No diagnostics surface | every failure is runtime: `not_found`, re-leap prose, `console.error`, string sentinels |

With a two-zone document, each blocker has a compile-time counterpart:

| Today's runtime failure                               | DSL-time diagnostic                   |
| ----------------------------------------------------- | ------------------------------------- |
| `leap` returns `not_found` with a Levenshtein hint    | unresolved step reference             |
| `{% else %}` branch re-prompts for the parameter      | missing or invalid parameter          |
| computed include fails as `template not found`        | unresolved preset reference           |
| `[cmds]` warnings go to `console.error`               | schema violation on the command table |
| `no_commands` / `no_probes` sentinels reach the agent | absent table is not an error          |

A language server needs a grammar, a symbol table, and reference resolution. All three are deliverables of the header design, independent of the concrete syntax chosen for it. Neither Nunjucks-in-markdown nor XML-in-prose can be parsed without rendering first; a data header can.

### Syntax candidates

Three candidates fit the two-zone semantics. The maintainability lens ranks them:

| Candidate                        | Strength                                                                                                            | Cost                                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Strict YAML subset + JSON Schema | `yaml-language-server` exists today; the corpus already looks like frontmatter                                      | YAML's ambiguity class (the okf dialect, anchors, indentation traps); needs a subset and a linter to stay strict |
| HCL-shaped block grammar         | designed for operators, not programmers — the plumber audience; heredocs for prose; `terraform-ls` is the precedent | a second parser to own; less familiar to LLMs than YAML                                                          |
| Custom grammar                   | exactly the control grammar's vocabulary, nothing more                                                              | owns parsing, tooling, and docs from zero; the highest long-term maintenance tax                                 |

Recommendation: a strict YAML subset with a schema, evaluated first, because the audience writes it already and the language server exists. HCL remains the fallback if the subset proves unable to express the control grammar cleanly. A custom grammar is the last resort, adopted only if both fail — it wins only if the grammar is small enough to hold in one page.

Boundary regardless of candidate: anchors and merge keys are rejected as the inheritance mechanism. Anchors cannot cross files — the cross-workflow handoff delegation dies — alias indirection reads worse than a named reference, and layered-root merging is undefined. Inheritance is a named reference resolved by the engine, not a serialization trick.

### Hooks

The future hooks requirement lands on the command table's embryo: a hook is a named declaration with typed arguments whose implementation the engine resolves from a registry — bundled, project, or remote. The DSL contributes the declaration site and the calling convention; the execution model stays engine-side. What the DSL must not do is grow an expression language for hook arguments — facts and declared parameters only, the same interpolation the corpus uses today.

### Remote agents

The two-zone document serializes cleanly: the header is a contract, the resolved prose blocks are payload. A remote runtime validates parameters against the header before flight — the same check the local language server makes. Facts and fragment references are resolved at compile time, so the delivered unit is self-contained: a remote agent needs the compiled unit, not the template root.

This is the property the current system cannot offer. A Nunjucks charter is not self-contained — its meaning depends on the render environment's root stack, its facts, and the template variables the caller happens to pass.

### Migration

The engine already reserves the slot: `entries.ts EXT` ranks `.qtm` above `.md` and `.njk`, and `walk()` keeps the highest-priority extension per base name within a directory. Dropping a `.qtm` file beside an `.md` file shadows it per-file, per-root, with no engine change. The strangler path exists today.

Proposed sequence:

1. Freeze the schools: adopt the writer's convention (markdown headings, XML flow block, `charter.md` + `steps/<name>.md`) as the interim canonical form; reject files in the other schools. Drift stops before the DSL lands.
2. Declare parameters: a frontmatter `params` key, parsed and validated by the engine before render. The `{% else %}` recovery becomes an error.
3. Replace the computed include with a declared preset registry — still Nunjucks-rendered, but with static references the engine can check.
4. Collapse `name()`/`seek()` into one resolution table.
5. Land the `.qtm` grammar against the preserved-feature inventory. Migrate per-file via extension shadowing, okf first (the heaviest template user), lab last (already prose).
6. Retarget `core/workflow` — the factory — to emit the DSL. New workflows are born in the format; the factory becomes the enforcement mechanism.

Risk: the dual-format period. Both formats must deliver identically through `leap` throughout the migration, and the interim lints must understand both. Risk: retiring Nunjucks entirely — the `_os` fragments and the agent templates (`apps/loop/src/prompts/`) are out of this report's scope but share the renderer; the exit decision for the render space as a whole belongs to the investigation, not this lens.

## What Not to Do

- Do not rebuild Nunjucks. The corpus needs three primitives; a general template language is the disease, not the cure.
- Do not add guard evaluation. Closure authority stays with the charter; an evaluator moves it to the worker.
- Do not adopt YAML anchors as the inheritance mechanism. The cross-file delegation dies, and layered override semantics are undefined.
- Do not fix this with lints alone. Discipline arrests drift; only a format with a drawn data/prose line removes it.
- Do not big-bang migrate. The extension-precedence strangler exists in the engine; use it.
- Do not design for the plumber by hiding structure. The audience is not stupid — it is non-specialist. It benefits from fewer conventions, not from vaguer ones.

## Findings

| Finding                                       | Evidence                                                                     | Maintenance cost                                       |
| --------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------ |
| Three authoring schools, three flow notations | `lean/code/charter.md`, `okf/lint/charter.njk`, `lab/charter.njk`            | every cross-family change relearns conventions         |
| Extension signals nothing                     | 29 of 54 `.njk` files are pure markdown; `one-test.md` carries template tags | format choice is unteachable and uncheckable           |
| Step name in four places                      | XML attribute, page filename, `cmds.toml` key, runtime `leap` call           | renames are three-file, zero-check edits               |
| Routing grammar in code, twice                | `entries.ts name()`, `leap.ts seek()`                                        | layout changes are engine changes in two files         |
| Inheritance is string construction            | `presets.njk` computed include                                               | references invisible to tooling; runtime-only failures |
| Parameters undeclared                         | `params` typed as unknown; contract in prose                                 | contracts undiscoverable without reading templates     |
| Homegrown frontmatter dialect                 | `markdown.ts meta()` block-scalar degradation                                | valid YAML fails silently                              |
| Two resolution semantics                      | entry root precedence vs Nunjucks first-match                                | same name, two meanings                                |
| Inheritance machinery unused                  | zero `extends`/`block`/`macro` in 77 files                                   | the format's cost is paid for an unused capability     |
| Writer teaches one school, corpus holds three | `core/workflow/charter.njk` `<pages>` vs the okf and lab families            | the factory cannot enforce what it teaches             |

The grammar was designed; the file format accreted. The engine's permissiveness — render, never parse — is why the accretion stayed invisible until maintenance hurt. The middle ground is not a new template language: it is the control grammar the spec already defines, promoted into a checked header, with prose restored to being prose.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar: step, cycle, condition, halt, and the no-evaluator principle.
- `.agents/quantm/workflows/` — the live corpus; 54 `.njk`, 23 `.md`, `cmds.toml`, `probes.yaml`, `_cmds/`.
- `apps/loop/src/tools/loop/` — `entries.ts` (roots, scan, name), `leap.ts` (seek, cmds, probes, render), `loops.ts`, `schemas.ts`, `kind.ts`.
- `apps/loop/src/core/` — `markdown.ts` (frontmatter, sections), `renderer.ts` (Nunjucks environment), `datafile.ts` (sidecar reader), `prompts.ts`, `ranker.ts`.
