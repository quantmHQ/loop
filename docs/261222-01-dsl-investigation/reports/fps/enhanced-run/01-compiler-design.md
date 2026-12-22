---
title: DSL Investigation — Compiler Design
description: First-principles breakdown of the workflow authoring surface and the reconstruction as a compiled language, from the compiler-design lens.
---

# DSL Investigation: Compiler Design

Lens: compiler design. Sources read in full: `01-spec.md` (control grammar), `.agents/quantm/workflows/` (the live corpus), `apps/loop/src/tools/loop/` (engine MCP surface), `apps/loop/src/core/` (compilation and ranker), `apps/loop/src/prompts/skills/qtm/references/step.md` (run-one-step discipline).

## Part I — Breakdown

### The system is a compiler without a frontend

The product story is just-in-time prompts: future steps hidden, fed one at a time. Read as a pipeline, the engine already performs most compiler stages — name resolution, linking, macro expansion, loading — but has no parser and no IR. The source text is shipped as the object code.

| Compiler stage     | Carrier today                                                   | Location                 |
| ------------------ | --------------------------------------------------------------- | ------------------------ |
| Symbol table build | `scan` walks roots, one entry per base name                     | `entries.ts`             |
| Link order         | roots precedence: protocol > cwd walk > home > bundle           | `entries.ts` `roots`     |
| Shadowing          | first root to list an entry keeps it; later roots cannot shadow | `entries.ts` `scan`      |
| Macro expansion    | nunjucks render with `{ ...facts, ...params }`                  | `leap.ts`, `renderer.ts` |
| Linkage error      | `not_found` + Levenshtein nearest, at runtime                   | `leap.ts`                |
| Metadata strip     | flat frontmatter removed before delivery                        | `markdown.ts` `meta`     |
| Loading            | leap delivers one page on demand                                | `leap.ts`                |
| Search index       | BM25 over frontmattered pages                                   | `loops.ts`, `ranker.ts`  |
| Interpreter        | the agent, reading the charter                                  | none — by design         |

What is absent: a lexer/parser for the control grammar, semantic analysis, an IR, and a type system for params. The `<workflow>` XML reaches the agent as prose; the engine never reads it.

This is a deliberate boundary, stated in the grammar spec: conditions are checkable statements in charter language, never expressions; there is no evaluator. The control-flow semantics live in the LLM, and they should stay there. The missing half is different: the grammar is also a _declaration_ — steps, order, guards, cycles — that the machine needs for search, validation, and step-granular addressing, and that half is delivered to nobody.

Boundary: the DSL proposed here adds a frontend, not an evaluator. Guards stay charter-language sentences. The machine parses structure; the agent interprets meaning.

### What the engine can and cannot see

Four islands of machine-readable syntax exist today. Everything else is invisible to the control plane.

| Island                            | Parsed by                          | Consumer                 |
| --------------------------------- | ---------------------------------- | ------------------------ |
| Flat frontmatter                  | `markdown.ts` `meta`               | `loops` indexing, `kind` |
| `cmds.toml` sidecars              | `datafile.ts` + `leap.ts` `cmds`   | step-scoped commands     |
| `probes.yaml` sidecars            | `datafile.ts` + `leap.ts` `probes` | canned probe requests    |
| File layout (`steps/`, `charter`) | `entries.ts` `name`                | leap addressing          |

Invisible to the engine: the control grammar itself (step names, order, halt, cycle levers, condition forms), params (nunjucks variables resolved at render), composition (includes, dispatch), and hook linkage (`_cmds/` existence is checked at resolve time with a `console.error` warn — server logs only; the agent receives a command line whose script may not exist).

One subtlety compounds the invisibility: the extension system lies about semantics. `EXT = ['.qtm', '.md', '.njk']` sets priority only; every entry — `.md` included — renders through nunjucks. A `.md` step like `lean/code/steps/one-test.md` is a template wearing a prose extension. Format and semantics are unrelated; the corpus is a template language rendered through a prose file type.

### The authoring surface today

The live corpus: 15 workflows across 4 families (`core`, `lab`, `lean`, `okf`), roughly 60 step pages, 3 `cmds.toml`, 1 `probes.yaml`, 1 shared loader, 2 presets, 1 Python hook, and `_os/` fragments pulled from the bundle.

| Concern                         | Carriers                       | Count             |
| ------------------------------- | ------------------------------ | ----------------- |
| Charter prose + control grammar | `charter.md` or `charter.njk`  | 6 `.md`, 9 `.njk` |
| Step instructions               | `steps/*.md` or `steps/*.njk`  | mixed per family  |
| Step-scoped commands            | `cmds.toml`                    | 3                 |
| Probe requests                  | `probes.yaml`                  | 1                 |
| Cross-workflow composition      | `_loader.njk`, `presets/*.njk` | 3 files           |
| Hooks                           | `_cmds/*.py`                   | 1                 |
| Shared runtime fragments        | `_os/interpreter.njk` (bundle) | via include       |

The maintenance complaint is structural, not cosmetic. One routine — `lean/code` — spreads across 13 files in 4 formats: a charter carrying identity, forbidden, mission, and an embedded XML workflow; 11 step pages; a TOML command table; a YAML probe map. Authoring a workflow requires fluency in markdown, XML attributes, TOML, YAML, and nunjucks, and knowledge of which concern lives in which file. Nothing checks the assembly.

Three corpus facts carry the argument.

First: the `{% else %}` polysemy. Four sites use the same template idiom for three different semantics, and the engine cannot tell them apart — every branch renders a successful page.

| Site                             | Param  | Miss semantics   | Rendered result                                                          |
| -------------------------------- | ------ | ---------------- | ------------------------------------------------------------------------ |
| `core/workflow/charter.njk`      | `kind` | usage help       | "This loop flies two workflows. Re-leap with `params: { kind: ... }`"    |
| `okf/distill/steps/write.njk`    | `lens` | error            | "This step requires the lens param. Reload with `params: { lens: ... }`" |
| `lean/handoff/steps/presets.njk` | `lens` | usage help       | "Release again with a named lens" and an empty presets section           |
| `lean/code/steps/one-test.md`    | `kind` | default behavior | a third, fully valid objective                                           |

A missing param produces a plausible page, not a failure. This is exactly the failure class the grammar's levers were built to prevent elsewhere — the spec's silent-fallback row — reproduced one layer up, in template logic the spec cannot reach.

Second: the dynamic include. `lean/handoff/steps/presets.njk` constructs its include path by string concatenation — `'workflows/lean/handoff/presets/' + lens + '.njk'` — so file-level control flow hides inside template arithmetic. A typo in `lens` throws a template-not-found at render, which `leap.ts` `missing()` attributes to the _step_ and surfaces as a generic `not_found` with a did-you-mean for the step name. The error points at the wrong symbol. No static analysis can follow this dispatch; no language server can resolve it.

Third: silent blanks. `renderer.ts` creates the nunjucks environment with only `autoescape: false` and `noCache: true` — `throwOnUndefined` is not set, so an undefined slot renders as empty string. A typo'd `{{ okfs }}` instead of `{{ okf }}` ships silent whitespace to the agent.

### First principles: four jobs, three units

#### The four jobs

Any authoring language for this system must do four jobs, and they have different owners.

| Job                   | Owner   | Needs                                         |
| --------------------- | ------- | --------------------------------------------- |
| Declare structure     | machine | parseable, validatable, indexable             |
| Teach prose           | agent   | natural language, JIT delivery, reusable tone |
| Compose units         | author  | include, inherit, override                    |
| Integrate environment | runner  | cmds, probes, facts, hooks, remote agents     |

Map the current tools onto the jobs and the scattering has a shape: each tool covers one job and fails the others.

| Job               | Carrier             | Fails                                     |
| ----------------- | ------------------- | ----------------------------------------- |
| Declare structure | XML in prose        | unparsed; spec rules unenforced           |
| Teach prose       | md/njk pages        | two extensions, one semantics             |
| Compose           | nunjucks include/if | invisible statically; dynamic path concat |
| Integrate         | TOML/YAML sidecars  | no linkage to the steps they name         |

Nunjucks holds composition but cannot declare: its variables are untyped, its includes are strings, its dispatch is arbitrary logic. YAML/TOML hold declaration but cannot compose: no inheritance, no override, no parametric assembly. The middle ground the system needs is a language that declares _and_ composes — with the declaration half feeding the machine and the prose half feeding the agent.

#### The three units

The deeper conflation is units. Three different units are forced into one physical layout.

| Unit            | What it is                    | Correct granularity         |
| --------------- | ----------------------------- | --------------------------- |
| Authoring unit  | what the writer holds in mind | the workflow, or a fragment |
| Delivery unit   | what JIT paging must fetch    | the page, step-granular     |
| Addressing unit | what a leap call names        | workflow / routine / step   |

Because the delivery unit is the file layout, the authoring unit must be physically shredded: the plumber who wants to automate one task writes a charter, N step pages, and two sidecars, in three formats, in correct assembly — or the system does not work. The file system is doing IR duty, and files are a bad IR: they encode placement, not structure.

A compiler decouples them. Author at any granularity; compile to delivery pages; address through the compiled manifest.

#### Params are arguments without signatures

Every param in the live corpus is a closed enum with a single value — nothing more is needed or used.

| Param  | Site                             | Values               | Contract lives in                                    |
| ------ | -------------------------------- | -------------------- | ---------------------------------------------------- |
| `kind` | `core/workflow/charter.njk`      | create, refine       | prose in the charter body                            |
| `kind` | `lean/code/steps/one-test.md`    | eval, deterministic  | prose in the code charter and the classify step body |
| `lens` | `okf/distill/steps/write.njk`    | domain, concept      | prose in the else branch                             |
| `lens` | `lean/handoff/steps/presets.njk` | changelog, diagnosis | prose in the else branch                             |
| `lens` | `lean/handoff/_loader.njk`       | passthrough          | prose in the loader                                  |

The engine's contract is `params: z.record(z.string(), z.unknown()).optional()` — arbitrary keys, arbitrary values, passed into the render context. The engine is blind by schema: it cannot enumerate a step's params, cannot validate a value against the enum, and cannot distinguish a default from an error. The knowledge that exists — create|refine, domain|concept — is written in prose for the agent to re-read and honor.

#### Grammar rules without a checker

The spec states machine-checkable rules. None are checked by a machine.

| Spec rule                                  | Enforcement today         |
| ------------------------------------------ | ------------------------- |
| `cycle` MUST NOT nest within a `cycle`     | none                      |
| selecting `condition` MUST carry `default` | none                      |
| guarding and selecting forms never mix     | none                      |
| dynamic step with no page fails loudly     | runtime `not_found`, late |
| `order` sequences work                     | agent discipline          |

The rules are prose aimed at authors; the violations surface at runtime as agent-visible failures or, worse, as silent misruns. A grammar with rules and no checker is a style guide.

## Part II — Reconstruction

### Language requirements

From the four jobs and the corpus evidence, the requirements are short and testable.

1. One authoring unit per workflow: the plumber writes one file, the whole task in one place.
2. Two layers: a declaration header the machine parses, prose bodies the agent reads.
3. Params declared as closed enums with a miss policy; the engine enforces them.
4. Composition declared, not computed: include, inherit, override, and variant dispatch as language constructs.
5. Guards stay charter-language sentences; no expression language, no evaluator.
6. Sidecars absorbed: cmds, probes, and hooks become step declarations.
7. Slots, not expressions: `{{ param }}` and `{{ fact }}` interpolation only; unknown slots are compile errors.
8. Compiles to the current delivery contract: emitted pages keep today's shapes, so `leap` and `loops` keep working.

### The two-layer shape

A `.qtm` unit is a header of declarations with prose attached to blocks. The control grammar's vocabulary survives intact — `step`, `cycle`, `condition`, `order`, `inline`, `halt`, `each`, `until`, `carry`, `limit`, `overflow` — because it was designed from the use case and is already learned by every workflow author here. What changes is the container: the grammar becomes first-class syntax instead of XML embedded in prose, and the sidecar concerns fold in as block attributes.

### Syntax candidates

Two containers were weighed.

Structured frontmatter — YAML blocks with a schema, markdown bodies, compiler-level refs for inheritance. Reads like config; familiar to plumbers. Rejected as the primary shape: the frontmatter parser is flat-keys-only today and would be replaced wholesale; block structure does not nest naturally in YAML; and inheritance as YAML merge keys composes data, not behavior — it cannot override a prose section or a step variant cleanly.

Block DSL — HCL-adjacent blocks, prose inside braces, one file per workflow. Chosen: blocks nest exactly as the grammar's elements nest; attributes read at a glance; variants and fragments are addressable blocks; and a single grammar serves both the compiler and a language server.

### The language

Grammar sketch:

```
unit        := "workflow" slug "{" meta decl* "}"
meta        := description | kind
decl        := param | step | condition | cycle | fragment
param       := "param" slug ":" value ("|" value)* mode?
mode        := "required" | "default" value | "optional"
step        := "step" slug "{" attr* body? variant* "}"
attr        := order | inline | halt | use
condition   := guarding | selecting
guarding    := "condition" sentence "{" decl* "}"
selecting   := "condition" "{" when+ default "}"
when        := "when" sentence "{" decl* "}"
default     := "default" "{" decl* "}"
cycle       := "cycle" slug "{" cycle-attr* decl* "}"
cycle-attr  := each | until | carry | resume | limit | overflow
fragment    := "fragment" slug "{" body "}"
variant     := "variant" slot "=" value "{" body "}"
body        := prose with {{ slot }} interpolation
```

Worked example — `lean/bugfix` as one `.qtm`, replacing `charter.njk` plus five step pages plus the handoff include:

```
workflow bugfix {
  description "Diagnoses one evidence artifact to the cause and the fix direction."

  forbidden {
    - Never fix anything — the diagnosis states the fix direction; the fix is described, not applied.
    - Never write twice — the diagnosis, into the record folder, is your only write.
    - Never fabricate — a frame that does not resolve says so; memory is not evidence.
    - Never improvise the form — the format render is the contract; an empty render ends the work.
  }

  step record { order 1 }
  step trace  { order 2 }

  condition "the evidence reproduces on this machine" {
    step reproduce { order 1 }
  }

  step diagnose { order 4 }

  step handoff {
    order 5
    use lean/handoff/loader
  }
}
```

Step with a param contract, variants, and commands — `one-test`, absorbing `lean/code/cmds.toml` and the `kind` prose:

```
step one-test {
  order 8
  param kind: "deterministic" | "eval"

  cmds {
    pass      "pnpm exec nx test loop"
    typecheck "pnpm exec nx run-many -t build"
  }

  variant kind = "eval" {
    The flight is the test.
    The change is flown and judged on the behavior it adds: run it on the case, check what it does.
  }

  variant kind = "deterministic" {
    The commands run green, and a test exists that fails when the new logic breaks.
    Load the step's commands — the cmds power-up. Run every command; each must pass.
  }
}
```

Variant family replacing the dynamic include — `presets`, absorbing the string-concatenated dispatch:

```
step presets {
  order 2
  param lens: "changelog" | "diagnosis" required

  variant lens = "changelog" { use handoff/preset/changelog }
  variant lens = "diagnosis" { use handoff/preset/diagnosis }
}
```

Workflow-level dispatch replacing `core/workflow/charter.njk`'s two-workflows-in-one-template — variants at workflow scope, honoring the existing single address:

```
workflow workflow {
  description "Writes a loop's charter and step pages from an approved picture."
  kind inline
  param kind: "create" | "refine"

  variant kind = "create" { <steps and prose for creation> }
  variant kind = "refine" { <steps and prose for correction> }
}
```

A full worked translation — `okf/compiler`: one file carrying the charter prose, a cycle with `resume`, both condition forms, and every step body — lives in `examples/01-compiler-design/`.

### Composition: use, refines, variant

The inheritance Nunjucks was kept for becomes three declared constructs, mirroring what the corpus actually does — the live workflows use include, param dispatch, and interpolation; nothing heavier.

| Construct              | Replaces                                    | Example from corpus                             |
| ---------------------- | ------------------------------------------- | ----------------------------------------------- |
| `use path`             | `{% include '_loader.njk' %}`               | code and bugfix handoff steps                   |
| `refines workflow`     | bench `_base` inheritance (bundle surface)  | charter families sharing identity and forbidden |
| `variant slot = value` | `{% if kind == ... %}` and dynamic includes | charter dispatch, presets, lens branches        |

`refines` is block-level inheritance: the child inherits every block; a same-named block overrides; an insertion point extends. This is the Nunjucks extends/block pattern applied to structured declarations instead of text, which is what makes it statically navigable.

Facts — `{{ okf }}`, `{{ adrs }}` — are reserved slots bound by the engine at render, exactly as `leap.ts` binds them today. An unknown slot is a compile-time diagnostic, ending the silent-blank failure.

### Boundaries the language refuses

The language has no expression language: no arithmetic, no string concatenation, no comparisons, no filters. Guards are quoted sentences the machine never interprets. Param values are literals from a declared enum. Interpolation is slot substitution. The one expression in the live corpus — the presets path concatenation — becomes a declared variant; that is the point.

Refusal is the design. Every expression added to the language is a place where an author programs the renderer instead of declaring the workflow, and a place where a language server goes blind.

### The compilation pipeline

```
.qtm source
  → parse          (one grammar)
  → validate       (spec rules as machine checks)
  → IR             (workflow manifest: steps, params, control, cmds, probes, hooks)
  → emit           (delivery pages + index documents + registry + LSP queries)
```

Validation is where the spec's prose becomes enforcement.

| Check                           | Catches                                                                      |
| ------------------------------- | ---------------------------------------------------------------------------- |
| cycle-nesting walk              | a cycle inside a cycle, direct or through a condition                        |
| selecting form requires default | silent fallthrough                                                           |
| form purity                     | `when`/`default` in a guarding condition, and vice versa                     |
| page reference resolution       | a dynamic step with no body and no page — today a runtime `not_found`        |
| order sanity                    | duplicate or missing order within a parent                                   |
| param coverage                  | a variant selector that is not a declared param                              |
| slot resolution                 | typo'd `{{ okfs }}`, undeclared slots                                        |
| hook existence                  | `_cmds/mechanical.py` missing — today a server-log warn the agent never sees |

The IR is a workflow manifest: name, description, kind, params with contracts, fragments, and a step table — each step carrying its control context, body, variants, cmds, probes, and hook references. The manifest is the unit the backends consume; it is what the file layout was doing badly.

Backends, one IR, four consumers:

| Backend       | Emits                                            | Consumer                            |
| ------------- | ------------------------------------------------ | ----------------------------------- |
| Page emitter  | charter page + step pages, today's shapes        | `leap` delivery, unchanged contract |
| Index emitter | searchable documents per workflow _and per step_ | `loops`                             |
| Registry      | the step table with param contracts              | enhanced run                        |
| LSP queries   | parse tree, symbols, diagnostics                 | editor and the authoring agent      |

The page emitter preserves the runtime contract deliberately: the emitted charter carries the `<workflow>` XML, the emitted step pages carry prose with slots, and `leap.ts` renders them with facts and params as it does today. The engine's delivery path is the compatibility target.

### Enhanced run

The directory this report lives under names the problem: a single step cannot run outside a workflow. Today the engine offers no step search — `loops` indexes frontmattered loop material only; bare step pages are never indexed — and no step lookup beyond knowing the exact slugs. The support is a discipline: leap the charter first, leap the step page next, run one step, stop. Params are prose contracts the engine cannot see, enforced by else-branches with three incompatible semantics.

The IR closes all three gaps with one artifact.

Step registry: every step becomes an addressable entry carrying its workflow, order, control context, param contract, cmds, and purpose text. `loops` can rank steps by their body and param names, not just charters by description.

Param surface: the contract is machine-readable. `leap` at a step with a `required` param and none supplied returns an error listing the declared values — fail loudly, the spec's own lever for missing prompts, applied to the layer above. A `default` param resolves at validation. The else-polysemy ends: default is a declared mode, not a template branch indistinguishable from an error message.

Run packet: one leap at a step returns instruction, param contract, and cmds together — today the agent makes two calls (page form, cmds form) and must know the cmds form exists. Context stays declared: a step that needs charter context carries `context: charter`, and the packet includes the charter digest the discipline currently demands the agent fetch by hand. A self-contained step — the common case for standalone runs — declares `context: self` and the packet is complete.

The step.md discipline does not disappear; it becomes engine-backed. The agent still leaps one step and stops — but the leap returns everything the step requires, validated, instead of one page of a larger assembly the agent must know how to navigate.

### The language server

A single grammar makes the language server a standard artifact: tree-sitter for parsing, LSP over the `.qtm` files, diagnostics from the validation table. Before the DSL, an LSP would have to parse three embedded languages in markdown — prose, XML-in-prose, nunjucks — and the dynamic include would still defeat navigation.

| LSP feature      | Delivers                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------- |
| diagnostics      | the validation table, at authoring time                                                     |
| completion       | step names, param enum values, fragment paths, guard levers                                 |
| hover            | param contract, step purpose, cycle lever semantics                                         |
| go-to-definition | step name to source block; `use` target to fragment                                         |
| rename           | a step across its workflow, pages, and call sites — today a manual grep across four formats |
| find-references  | who uses a fragment, preset, or hook                                                        |

The authoring agent gets the same checks through the lint backend exposed as an MCP surface — the human in the editor and the agent writing loops see one validation truth.

### Hooks and remote agents

Hooks today are process invocations: `okf/lint/cmds.toml` declares `[net-state.lint]` with `command = "python3"`, `filename = "mechanical.py"`, `args = ["--wiki", "{okf}", "--changed"]`; the resolver joins `_cmds/`, checks existence with a warn, and substitutes engine facts. The DSL absorbs the table into the step block; the hook reference becomes a declared symbol the compiler checks.

```
step net-state {
  order 3
  hook lint {
    run "python3" file "_cmds/mechanical.py" args ["--wiki", "{okf}", "--changed"]
  }
}
```

Growth path, reserved by the declaration surface rather than designed now: a hook block can later carry an input and output contract, and a step can later carry a runner kind — local agent, remote agent, process — without grammar changes. Remote agents then consume the same run packet the enhanced-run backend emits; the delivery contract does not care who executes the step. This is deliberately the thinnest part of the proposal: the surface is claimed, the protocols are not.

### Migration

The migration hook already exists in the code: `entries.ts` ranks `.qtm` above `.md` and `.njk`, one entry per base name, highest priority wins. A `.qtm` file beside a `.md`/`.njk` pair takes the address; adoption is per workflow, no big bang.

Proposed order:

1. Build the compiler to parity: every live workflow compiles, emitted pages match today's shapes byte-for-byte where the corpus is healthy. The corpus is the test suite — 15 workflows, every construct the grammar has.
2. Side-by-side per routine: `.qtm` source lands, compiled pages become derived output, hand-edited pages retire. The repo already runs this discipline for skills — `src/prompts/skills` renders to `dist/skills`, linked into `.agents/skills`, never hand-edited. Workflows acquire the same source-to-build-to-install edge; the seed becomes source, pages become build output.
3. Turn on engine surfaces against the manifest: step indexing in `loops`, param validation in `leap`, the run packet.
4. Ship the language server.
5. Teach the meta-workflow last: `core/workflow` authors loops in today's format; it becomes an author of `.qtm`, consuming the same lint backend the editor does.

Nunjucks is not removed. The bundle surfaces — bench `_base` inheritance, skills rendering — keep the renderer; the live workflow corpus moves to the compiled path. `leap.ts`'s render call remains the delivery backend for emitted pages.

### Alternatives weighed

| Option                               | Fixes                                            | Fails                                                                                      | Verdict                    |
| ------------------------------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------ | -------------------------- |
| Stay on nunjucks + template lint     | cheap; param extraction by template AST analysis | dynamic includes defeat analysis; XML grammar still unparsed; else-polysemy untyped        | partial fix, keeps the lie |
| Structured frontmatter (YAML schema) | declaration; familiar                            | no composition; flat parser replaced wholesale; merge keys compose data, not behavior      | rejected as primary        |
| CUE                                  | validation, composition                          | rejected upstream: wrong language for a plumber                                            | rejected                   |
| Formalize the XML grammar (XSD)      | closest to today                                 | attribute overload for params/cmds; poor authoring ergonomics; three-language soup remains | rejected                   |
| The `.qtm` block DSL                 | all four jobs; one grammar; LSP-able             | a language to build and teach                                                              | recommended                |

### Risks and open questions

Risk: dual-format period during migration. Mitigated by the parity gate and per-routine cutover; the `.qtm` priority rule makes the live surface unambiguous.

Risk: DSL creep — expression pressure is constant (the path-concatenation temptation returns as string interpolation requests). Mitigated by the refusal boundary: slots and literals only; every escape hatch is a place the LSP goes blind.

Risk: the meta-workflow transition. `core/workflow` is the authoring agent; it must write `.qtm` before the corpus can fully convert. Its charter carries the page conventions it teaches — those conventions become the DSL's emission rules, and the interview flow adapts last.

Open: does the run packet fold cmds in, or keep the separate cmds leap form? Folding is better for standalone runs; keeping preserves muscle memory. Decide when the registry lands.

Open: where does the manifest live — beside the pages as a compiled artifact, or recomputed from `.qtm` at server start. Recomputing keeps one truth; caching favors cold-start speed. The engine's `noCache` renderer suggests start-time recompute is acceptable.

Open: fragment addressing across workflows — `lean/handoff/loader` assumes a global namespace rooted at the family. Reserve the syntax, settle the roots when a second cross-workflow include appears.

### Recommendation

Build the `.qtm` block DSL as a frontend to the existing engine. The system is already a compiler; it is missing its parser, its IR, and its checks — and the corpus is already paying the costs of their absence: scattered authoring across four formats, param contracts in prose, spec rules unenforced, errors attributed to the wrong symbol, and a step surface the engine cannot search or serve.

The declaration/prose split honors the architecture's core boundary — the machine parses structure, the agent interprets meaning, no evaluator — while giving the machine the half of the grammar it was never handed. Enhanced run falls out of the IR rather than being bolted on: the step registry, the param contract, and the run packet are three views of one manifest.

Sequence: parity compiler first, corpus as test suite; engine surfaces second; language server third; meta-workflow last. Nunjucks keeps the bundle. The `.qtm` extension is already the highest-priority entry in the engine's scan — the system has been waiting for the language that belongs to it.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar: levers, forms, nesting rules, the no-evaluator boundary.
- `.agents/quantm/workflows/` — the live corpus; `lean/code/charter.md`, `lean/bugfix/charter.njk`, `core/workflow/charter.njk`, `okf/distill/steps/write.njk`, `lean/handoff/steps/presets.njk`, `lean/code/steps/one-test.md`, `okf/lint/cmds.toml`, `lean/code/cmds.toml`, `lean/code/probes.yaml`, `lean/handoff/_loader.njk`.
- `apps/loop/src/tools/loop/` — `entries.ts` (scan, EXT priority, roots), `leap.ts` (seek, render, cmds, probes, not_found), `loops.ts` (BM25, frontmatter-only indexing), `schemas.ts` (the untyped params record), `kind.ts`.
- `apps/loop/src/core/` — `markdown.ts` (flat frontmatter), `datafile.ts` (TOML-over-YAML), `renderer.ts` (nunjucks environment), `ranker.ts` (field-weighted BM25), `prompts.ts`.
- `apps/loop/src/prompts/skills/qtm/references/step.md` — the run-one-step discipline.
