---
title: DSL Investigation — Maintainability
description: prompt-run lens report — why the workflow authoring surface decayed, and a proposed .qtm source format that formalizes the control grammar without changing what the flying agent reads.
---

## Summary

The incumbent format is right for delivery and wrong for authoring. Markdown with XML markers is the correct output surface — LLMs read it natively, and just-in-time delivery already works on top of it. What decayed is everything behind that surface: one routine is spread across up to 13 files in five formats, the control grammar is enforced by no machine, steps are invisible to search, and params are invisible to the engine.

Proposed fix: promote the control grammar from convention to schema, in a single source file per routine — `charter.qtm`. The extension already exists at the top of the engine's precedence list (`entries.ts` ranks `.qtm` over `.md` and `.njk`), and no live file uses it. The file keeps free markdown prose with free markers; only the structural vocabulary — `workflow`, `step`, `cycle`, `condition`, `when`, `default`, plus source-layer `page`, `block`, `include` — is parsed and validated. Compilation emits exactly the pages `leap` delivers today. The flying agent's experience does not change.

## The System As It Stands

### What the engine actually does

The loop surface is small and honest. `leap` resolves a call — workflow, routine, step — to a file, renders it through Nunjucks with `{ ...facts, ...params }`, strips frontmatter, and returns the body. `loops` ranks entries by BM25, but only files that carry frontmatter are indexed. `cmds` and `probes` resolve per-step tables from TOML/YAML sidecars, first root wins. Nothing in `apps/loop/src/tools/loop/` or `apps/loop/src/core/` reads the `<workflow>` element; the control tree reaches the agent as rendered text.

Three consequences follow from this shape:

- The grammar is agent-enforced. Rule violations (a `cycle` nested in a `cycle`, mixed condition forms, a `when` inside a guarding `condition`) reach the flying agent as-is and are caught only if the agent notices.
- Structure is invisible to tooling. The engine cannot list a workflow's steps, cannot check that `<step name="compile" order="2"/>` has a page, and cannot enumerate params — it only substitutes strings.
- Failures surface late. A missing step page is a `not_found` at flight time, softened by the Levenshtein `did you mean` in `leap.ts`. Author-time has no signal at all.

### What a workflow physically is

Counted over `.agents/quantm/workflows/`: 16 routines, 83 authoring files, five formats — 54 `.njk`, 23 `.md`, 3 `.toml`, 1 `.yaml`, 2 `.py`.

| Routine       | Files | Formats        | Notes                                                                 |
| ------------- | ----- | -------------- | --------------------------------------------------------------------- |
| okf/compiler  | 7     | njk            | charter + 6 step pages                                                |
| lean/code     | 13    | md, toml, yaml | charter, cmds, probes, 10 step pages                                  |
| lean/handoff  | 9     | md, njk        | charter, `_loader.njk`, 2 presets, 5 step pages                       |
| okf/lint      | 12    | njk, toml, py  | charter, cmds, `_cmds/mechanical.py` + its test, 8 step pages         |
| core/workflow | 5     | njk            | charter with `{% include %}` and a `kind` param switching whole trees |

A single logical unit — "compile one record folder into the wiki" — is physically seven files in two directories. Understanding it means opening all seven. Editing its control flow means editing one of them while the other six hold payloads it references by string convention.

### The three consumers

Every format decision serves one of three consumers, and they want different things:

- The flying LLM wants one page at a time, markdown and XML markers, no more context than the current step needs.
- The workflow author wants the whole routine in view at once, reuse of shared prose, and errors at save time, not at flight time.
- The tooling — `leap`, `loops`, the planned LSP and designer — wants named, addressable nodes with declared inputs.

The incumbent format serves the first consumer completely and the other two by accretion: sidecars for the second (TOML/YAML), string conventions and prose discipline for the third.

## First Principles

### The invariants that cannot move

Four properties are load-bearing. Any proposal that trades one away is wrong regardless of its other merits.

- The delivered artifact is a page of markdown with XML markers, frontmatter stripped. This is what the cockpit teaches and what LLMs parse natively.
- Just-in-time delivery: the charter is delivered once, step pages one at a time, on `leap`. The agent never sees a future step's instructions.
- The engine never evaluates prose. Guards are checkable statements in charter language, judged by the flying agent. There is no evaluator — this is a design position, not a gap.
- The cockpit stays small. The flying agent must learn no new concepts to fly a workflow written in any new format.

### What a workflow must express

Independent of syntax, five primitives must exist:

| Primitive                                                          | Incumbent carrier                                    | Enforcement                                         |
| ------------------------------------------------------------------ | ---------------------------------------------------- | --------------------------------------------------- |
| Control tree (sequence, guard, selection, repetition, termination) | `<workflow>` XML inside the charter                  | none                                                |
| Instruction payload per node                                       | inline body or `steps/<name>.njk` by name convention | none                                                |
| Declarations (description, kind, params, probes)                   | flat frontmatter, `probes.yaml`                      | partial — frontmatter keys are read, params are not |
| Reference: tree node ↔ payload                                     | `name` attribute ↔ filename                          | none; mismatch is flight-time `not_found`           |
| Composition (shared prose, variants, fragments)                    | Nunjucks `include`, conditionals, dynamic includes   | none; invisible to any structural tool              |

### The conflation that broke maintenance

The incumbent made one structural decision from which every current pain follows: authoring format, delivery format, and templating substrate are the same thing.

Because the delivery format must be prose-first, the authoring format has no schema — so declarations leaked into sidecars (TOML, YAML), references became filename conventions, and composition fell to Nunjucks, which works at the string level. Because Nunjucks is a general template engine, it grew control flow — `core/workflow/charter.njk` wraps two entire `<workflow>` trees in `{% if kind == 'create' %}` — duplicating a job the control grammar already owns. Each move was locally reasonable. The composition is the mess.

The second structural fact: the system has a renderer but no compiler. Everything the machine should check — the tree is well-formed, every step has a page, every `{{ name }}` resolves — is checked either by an LLM lint step (`core/workflow` ends in `lint`) or by nothing. A format whose only enforcement is teaching will drift; the cockpit, the spec, and the corpus are three renderings of the same rules maintained by hand.

The third: structure and prose have different consumers and cadences. Prose changes per routine and is read by LLMs at flight time. Structure changes rarely and is read by authors and tools at design time. A format with no boundary between them taxes both — the LLM skips structure it cannot use, and tools cannot find structure buried in prose.

A fourth fact completes the diagnosis: the format has two contracts and honors only one. The delivery contract — what the agent sees, when, and in what shape — is specified, stable, and taught. The authoring contract — how a routine is expressed, checked, and reused — was never specified; it accumulated. Every maintenance complaint in this investigation is an authoring-contract complaint.

### The one strength to keep

Source-to-output distance is zero in the incumbent: what the author writes is what the agent reads. Nunjucks already broke this — includes, conditionals, and dynamic includes mean the file you open is not the page the agent gets. The roadmap requirement "hover to see the rendered prompt" is a compiler by another name. The correct move is not to pretend there is no compiler, but to make it small, pure, and deterministic: a few well-defined transforms whose output a reader can predict by eye.

### What any replacement must prove

Four falsifiable claims, settled before any migration is sanctioned:

- Byte test: for a converted routine, the agent-visible text of every page matches the incumbent page — same prose, same tree, same markers.
- Blind test: a flying agent cannot distinguish a `.qtm`-authored workflow from a `.njk`-authored one — same cockpit instruments, same leap sequence, same delivered text.
- Search test: every step of every routine is a `loops` match, and every match's page loads by the leap call it carries.
- JIT test: no compiled artifact places a future step's body inside another page; compilation never widens delivery.

These four are the gates the worked example must pass, and the migration section reuses them as its checkpoints.

## Failure Ledger

Each failure below is grounded in the corpus. The table is the maintainability debt; the sections after the design map each entry to its resolution.

| ID  | Failure                                              | Evidence                                                                                                                                 |
| --- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | One routine, many files and formats                  | `lean/code`: 13 files, 3 formats; `okf/lint`: 12 files, 4 formats                                                                        |
| F2  | Grammar taught in three places, checked in none      | `docs/261210-01/01-spec.md`, `inline.md` cockpit, `core/workflow` `<pages>` section; no XML parser in the engine                         |
| F3  | Two house styles for the same slots                  | `lean/code/charter.md` uses `## identity` H2 sections; `okf/compiler/charter.njk` uses `<mission>`/`<forbidden>` markers                 |
| F4  | Steps invisible to search                            | `loops.ts` indexes only frontmatter files; `core/workflow` `<pages>` mandates "step pages carry no frontmatter"                          |
| F5  | A step cannot be flown alone                         | no step search; `leap {name, step}` needs both names exact; the only support is the `step.md` discipline                                 |
| F6  | Params invisible to the engine                       | `leap.ts` renders `{ ...facts, ...params }` and cannot enumerate either; `presets.njk` hand-handles a missing `lens` with an else-branch |
| F7  | Template control flow duplicates the control grammar | `core/workflow/charter.njk`: `{% if kind == 'create' %}` around two full `<workflow>` trees                                              |
| F8  | Reference integrity by string convention             | `<step name="compile" order="2"/>` must match `steps/compile.njk`; nothing checks existence until flight                                 |
| F9  | Reuse is string-level and invisible                  | `_loader.njk`, dynamic `{% include 'presets/' + lens + '.njk' %}`, `{% include '_os/interpreter.njk' %}`                                 |
| F10 | Two interpolation dialects                           | `{{ okf }}` in pages; `{okf}`/`{adrs}` braced words in `cmds.toml` args                                                                  |

F7 deserves the emphasis. The control grammar has a selecting form — `condition` with `when`/`default` — designed exactly for declared selection. The create/refine switch bypasses it because the selection key is a param and the engine will not match params. The template layer then re-implements selection, and the two trees cannot share their substantial common structure without more template machinery. One wrong turn compounds.

### The compounding

The failures are not parallel; they chain. `core/workflow/charter.njk` walks the whole chain in one file:

- The engine cannot see params (F6), so the `kind` switch cannot be a declared selection the caller makes.
- Selection therefore happens in the template layer (F7): two full `<workflow>` trees sit inside `{% if %}` branches.
- The two trees share most of their steps, but the format has no construct for sharing a tree (F9), so the shared structure is duplicated in both branches.
- The format's answer to the growing disorder is more prose law (F2): the `<pages>` section teaches conventions no machine checks, and the loop ends in an LLM `lint` step that re-reads and judges what a schema would have settled at save time.

This is the "beginning to get out of control" the investigation was opened for: not one bad decision, but a chain in which each gap is patched in the layer above it.

## Design Space

### Option A: formalize the incumbent

Keep the charter-plus-step-files layout, add a schema over the XML, add a lint pass, keep Nunjucks for composition. Lowest migration cost; fixes F2, F8, and part of F6. Leaves F1 (scattering), F4/F5 (steps), F7/F9 (composition) untouched — the DX complaint, "making sense of a workflow means opening another file," survives intact.

### Option B: data languages

YAML/TOML as the workflow source, prose in block scalars. Rejected upstream and correctly: block scalars strip markers and indentation from prose the LLM should read, the format cannot express free XML markers at all, and inheritance has to be invented as a merge layer — CUE's path, rejected for end consumers. A plumber who wants to automate does not want unification semantics.

### Option C: a fresh grammar

A purpose-built syntax — sigils, indentation rules, its own lexer. Buys nothing the reserved-vocabulary approach cannot buy, and costs an unfamiliar language for both the author (new syntax to learn) and the LLM authoring loop (`core/workflow` would rewrite every page in a language the flying agent never sees). Also maximizes source-to-output distance: the compiler would synthesize XML markers the author must imagine.

### The middle

The incumbent's XML tree is already a language — spoken by the spec, taught by the cockpit, embedded in every charter. What it lacks is a schema, a home for declarations, addressable pages, and visible composition. The proposal is the incumbent format plus exactly those four, in one file.

## The Proposal: the `.qtm` Source Format

Proposed: one source file per routine, named `charter.qtm` in the routine's directory — the same path the engine already resolves, with the extension the precedence list already ranks first. The file has four zones; only the structural zone is parsed.

### Zone map

| Zone        | Content                                                              | Parsed                 |
| ----------- | -------------------------------------------------------------------- | ---------------------- |
| Frontmatter | `description`, `kind`, `params`, `probes`, `extend` — closed key set | yes                    |
| Prose       | free markdown, free markers (`mission`, `forbidden`, `frame`, …)     | no                     |
| Tree        | the control grammar of `01-spec.md`, unchanged tags and attributes   | yes                    |
| Pages       | `<page name="…" about="…">` bodies for dynamic steps                 | structure yes, body no |

Worked source: `examples/05-maintainability/okf/compiler/charter.qtm`.

### The reserved vocabulary

The schema reserves a closed set of element names: the control grammar's `workflow`, `step`, `cycle`, `condition`, `when`, `default`, plus the source layer's `page`, `block`, `include`. Everything else in the file — `mission`, `forbidden`, `expectations`, any marker an author invents — is prose, never validated, never reserved. This is the mechanical form of the fourth constraint: prose and its markers stay free; the structure becomes a language.

A tag from the reserved set in a wrong place is a diagnostic. A tag outside the set is never a diagnostic. The boundary is a list, not a judgment.

### Declarations move into the frontmatter

Ownership follows who needs to override:

| Concern               | Home                                                                | Reason                                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `description`, `kind` | source frontmatter                                                  | identity; `loops` and `kind.ts` already read these                                                                                                     |
| `params`              | source frontmatter                                                  | intrinsic to the workflow contract                                                                                                                     |
| `probes`              | source frontmatter, emitted as the sidecar `probes.yaml` at compile | intrinsic; `core/eval`'s probes cycle consumes it                                                                                                      |
| `cmds`                | sidecar, unchanged                                                  | environment-bound; `core/eval/cmds.toml` states the rule — "Commands belong to the repo that declares them"; root precedence is the override mechanism |
| facts (`okf`, `adrs`) | engine, per connection                                              | not authored                                                                                                                                           |

`params` is a map of declarations, not values:

```yaml
params:
  lens:
    required: false
    about: the fidelity preset the parent loop requests
    values: [changelog, diagnosis]
```

### Pages

Dynamic step payloads live in the source file as `<page>` blocks after the tree. `<page name="compile" about="…">` carries the body that compiles to `steps/compile.md`. For oversized bodies, `<page name="…" src="steps/compile.qtm"/>` extracts — locality is tunable, not forced. The `about` line is the search affordance; it compiles to the page's frontmatter and is stripped at delivery.

### Interpolation

`{{ name }}` survives, at leaf positions only. Every name must resolve to a declared param or a known fact; anything else is a save-time diagnostic. Missing required param at `leap` returns the param sheet instead of a half-rendered page — the fail-loudly rule the spec already applies to missing dynamic instructions. Template control flow — `{% if %}`, `{% for %}`, dynamic includes — is gone; its jobs move to the tree (F7) and to `include` (F9). Substitution of declared names at leaves is the whole of the template layer; the `.qtm` path needs no template engine.

### Composition

Three constructs, all visible in source and to the LSP:

- `extend: <path>` in frontmatter, plus `<block name="…">` wrappers in prose. The child inherits every block it does not redeclare. This is Nunjucks inheritance minus the template mechanics — prose-level, schema-checked, and the reason YAML/TOML were never enough.
- `<include src="…" />` for fragments: static and required (`_os/interpreter`), or parametrized with a fallback body (the handoff presets — `src="presets/{{ lens }}"`, the missing-lens fallback being the current else-branch prose). Dynamic `src` resolves at serve time; a miss on a required include fails loudly.
- Routines. The create/refine switch dissolves: `core/workflow` becomes a redirecting base charter plus two routines — `core/create`, `core/refine` — each a small `.qtm` extending a shared `_authoring.qtm` fragment base. The caller leaps the routine directly; the engine's routine resolution (`seek`, `name` in `entries.ts`) already exists and changes nothing.

Rejected once and staying rejected: param guards in the tree (`<when param="kind" is="create">`). It would re-introduce an evaluator in miniature, and the corpus's only machine-switch case dissolves into routines instead.

The corpus's two live cases, translated:

The handoff preset — today a dynamic include inside an if/else — becomes an include with a fallback body:

```xml
<page name="presets" about="the fidelity preset for the requested lens">
  <include src="presets/{{ lens }}">
    Release again with a named lens to load the artifact expectations:

    - changelog
    - diagnosis

    Otherwise, continue with your own lens.
  </include>
</page>
```

The fallback body is the incumbent else-branch, verbatim. The difference is provenance: the include's resolution is declared, validated structurally, and visible to the LSP — the dynamic include was a string concatenation.

The create/refine switch — today two trees inside `{% if kind %}` — becomes two routines over a shared fragment base. The shared prose moves to a fragment the underscore convention already protects from the scan:

```text
# workflows/core/_authoring.qtm — the shared prose, one block per extension point
---
description: shared charter-authoring prose
---
<block name="forbidden">
  - Never re-interview.
  - Never write a page outside the picture.
  - Never copy the picture into the pages.
  - Never narrate reasoning or explain why a rule exists.
</block>
```

Each variant extends it and carries only its own tree:

```text
# workflows/core/create/charter.qtm
---
description: writes a loop's charter and step pages from an approved picture.
extend: ../_authoring.qtm
---
<workflow>
  <step name="validate" order="1" inline="true">Confirm from this conversation: …</step>
  <step name="spec" order="2"/>
  <step name="skill" order="3" inline="true">load the `instruct` skill.</step>
  <step name="charter" order="4"/>
  <cycle name="steps" order="5" each="every step in the approved picture" carry="the pages written so far" limit="40" overflow="halt and report the step that did not fit">
    <step name="step" order="1"/>
  </cycle>
  <step name="lint" order="6"/>
</workflow>
```

`core/refine/charter.qtm` is the same shape with its own tree. The incumbent's else-branch — "This loop flies two workflows. Re-leap with `params: { kind: 'create' }` …" — becomes the redirecting base charter's prose, re-pointed at the two routine names. The param sheet disappears; the caller leaps the routine directly.

### Compilation and delivery

The compiler is a pure function: source plus facts plus params to pages. Four transforms, each predictable by eye:

- Emit the charter page: prose and tree as written, frontmatter kept for `loops`.
- Emit `steps/<name>.md` per `<page>`, each carrying synthesized frontmatter — `name`, `loop`, `about` — which `leap` strips at delivery, exactly as it strips charter frontmatter today.
- Validate: reserved-vocabulary conformance, cycle-nesting and condition-form rules, order coverage, page existence per dynamic step, interpolation names.
- Emit `probes.yaml` from frontmatter.

Every diagnostic maps to a rule that already exists as prose somewhere in the corpus:

| Diagnostic                  | Rule                                                                             | Closes            |
| --------------------------- | -------------------------------------------------------------------------------- | ----------------- |
| `cycle` nested in `cycle`   | the nesting rule in `01-spec.md`                                                 | F2                |
| mixed condition forms       | guarding carries `guard` and direct children; selecting carries `when`/`default` | F2                |
| dynamic step without a page | the tree binds a page by name                                                    | F8                |
| orphan page                 | a page no tree node references                                                   | F8                |
| undeclared interpolation    | `{{ x }}` resolves to a param or a fact                                          | F6                |
| unknown frontmatter key     | the closed key set                                                               | format versioning |
| order gap or duplicate      | sibling `order` values are unique integers                                       | F2                |

The agent-visible text of a migrated routine is unchanged. The compiled files differ from today's step pages only by frontmatter the engine already strips. Just-in-time delivery is untouched: the compiler changes what authors and tools can see, not what the flying agent reads, when it arrives, or how it is addressed.

## The Standing Problems, Resolved

| ID  | Resolution                                                                                                                                                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | one source file per routine; `probes` folded in; `cmds` stays a sidecar by design                                                                                                                                  |
| F2  | the schema is the normative grammar; the cockpit stays as teaching; `core/workflow`'s `<pages>` prose shrinks to prose conventions                                                                                 |
| F3  | both house styles remain legal prose; the structural slots no longer depend on either                                                                                                                              |
| F4  | compiled pages carry frontmatter, so the existing `loops` frontmatter gate indexes them; the `kind` enum grows a `step` value — the one schema touch                                                               |
| F5  | steps become entries with descriptions; single-step flight is the `step.md` discipline served by the engine: an envelope of the charter's `identity`/`forbidden` slice, the page, and a fixed out-of-band preamble |
| F6  | params declared and validated; param sheets surfaced on `loops` matches and on missing-required `leap`                                                                                                             |
| F7  | template conditionals deleted; selection is the grammar's `condition` or the caller's routine choice                                                                                                               |
| F8  | tree-to-page references checked at compile; an unreferenced page and a pageless step are both diagnostics                                                                                                          |
| F9  | `extend`, `block`, `include` — schema-checked, LSP-visible                                                                                                                                                         |
| F10 | pages keep `{{ }}`; the cmds sidecar keeps `{okf}` — two layers, each documented at its own boundary                                                                                                               |

On F5, the envelope is deliberately the `step.md` discipline made an affordance, not a new execution mode: leap the slice, leap the page, run one step, stop. The engine composes the delivery; the semantics are the ones the discipline already teaches.

The envelope's delivered shape, for a solo leap on `okf/compiler`'s compile step:

```text
You are flying one step of okf/compiler, out of band.
The charter's mission does not apply. Run this step and stop.

<forbidden>
  - Never read a record document or write a wiki page.
  - Never edit, summarize, or fill gaps in specialist reports, contracts, or lint findings.
  - Never ask the human.
  - Never fix, grade, or settle a page yourself.
  - Never spawn a fresh lint session for a recheck.
</forbidden>

<!-- the compiled page for the requested step follows -->
```

The slice is the charter's `forbidden` block, carried as written — the compiler already has both texts in one file.

## Tooling: LSP First, Designer Later

Diagnostics are the schema's rules plus the reference checks (F8) — each row maps to a failure mode already tabulated in `01-spec.md`; the machine now catches what the table promised. Hover on a `<step>` shows the compiled page, rendered with sample facts — possible because compilation is pure. Hover on `{{ lens }}` shows the param card. Go-to-definition and rename work inside one file for the common case. The document outline is the tree.

The designer is the same AST drawn: steps as nodes, conditions as branches, cycles as regions, `include`/`extend` edges in a side panel. Nothing in the format blocks it; the preview pane is the hover renderer at a different scale.

## Extension Path: Hooks and Remote Agents

Boundary: the closed frontmatter key set and the closed tag set are the versioning surface. Unknown keys and unknown structural tags are diagnostics today, so `hooks:` or a `spawn` declaration can be added later without a format break and without silent misreading of old files.

Hooks — custom functions the engine may call at compile or serve time — declare in frontmatter, and pages reference them by name. The precedent for existence checking is already in the codebase: `cmds` warns when `_cmds/<file>` does not exist. Remote agents formalize what is prose today: `okf/compiler`'s "Commission `okf/distill on <folder>`" becomes a declared edge, and the designer draws it. Both fit the invariants — output stays a prompt, delivery stays just-in-time, prose guards stay unevaluated.

## Migration

Strangler, on edges the repo already runs:

- Stand up the `.qtm` schema, compiler, and diagnostics. The compiler's diagnostics run over the whole corpus before any conversion — the failure list is the migration backlog, and `docs/261218-01-workflow-audit` is the precedent for ruling on it.
- Convert one routine: `okf/compiler`, the worked example. The conversion passes the four proofs: diff the compiled pages' agent-visible text against the incumbent pages; fly the charter through the cockpit and compare the leap sequence; run `loops` over the corpus and confirm the new step matches resolve; confirm no compiled page carries another step's body.
- Point `core/workflow` at `.qtm` authoring. Its `<pages>` contract shrinks: the machine owns structure, the loop teaches prose.
- Convert opportunistically. Legacy `.njk`/`.md` keep resolving; compiled output goes to `dist`, following the repo's rule that derived content is build output, never a committed copy. The manifest stamps the source edge; loopback promotes `.qtm` sources.

Each step is reversible in git. Nunjucks keeps the legacy read path until the corpus drains.

## Worked Example

`examples/05-maintainability/okf/compiler/` holds the translation: `charter.qtm` is the whole routine in one file, and `compiled/` is the compiler's output.

Three things to verify by reading:

- Locality: the tree and all six step bodies sit in one file; `<step name="compile" order="2"/>` and the page it binds are 40 lines apart, not 40 lines and a directory apart.
- Search: every compiled step page carries `name`/`loop`/`about` frontmatter — the artifact the `loops` frontmatter gate needs to index steps.
- Unchanged delivery: `compiled/charter.md` and `compiled/steps/*.md` carry the incumbent text; the diff is frontmatter that `leap` strips.

## Risks and Open Questions

- Monofile size. `lean/code` as one `.qtm` is roughly 150 lines — within authoring range; `okf/lint` similar. The `src=` extraction exists for the pathological case. Hypothesis to validate on the first conversions.
- `order` renumbering stays manual — the spec makes `order` a lever, and automatic renumbering would hide it. An LSP code-action can offer the renumber; the format does not require it.
- Tree-level inheritance (merging parent and child trees by step name) is deferred. Blocks and includes cover every corpus case; tree merge is speculative until a routine needs it.
- Validation strictness on the legacy corpus is unmeasured. The diagnostic run over the 16 routines is the first migration gate; its output may be non-empty and is expected to be.
- Two formats coexist during migration. Cost is real and bounded by the drain rate.

## Verdict

The investigation's four constraints — prompt-native output, just-in-time delivery, LSP-enablement, free prose — are usually read as tension. They are not. The first two fix the compiler's output; the third fixes its input; the fourth fixes the boundary between them. A schema over the language the corpus already speaks satisfies all four, and the `.qtm` extension is already reserved for it at the top of `entries.ts`'s precedence list.

The maintainability failure was never Nunjucks or XML. It was the absence of a compiler: five formats, no validation, and rules maintained as prose in three places. The proposal adds the compiler and deletes the template engine's control flow — inheritance survives as `extend`/`block`/`include`, evaluation stays out of the engine, and the flying agent reads what it reads today.

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar
- `.agents/quantm/workflows/` — the live corpus, 16 routines
- `apps/loop/src/tools/loop/` — `leap`, `loops`, `entries`, `schemas`, `kind`
- `apps/loop/src/core/` — `markdown`, `ranker`, `renderer`, `datafile`
- `.agents/skills/qtm/references/step.md`, `.agents/skills/qtm/references/inline.md` — the run-one-step discipline and the cockpit
- `examples/05-maintainability/okf/compiler/` — the worked example
