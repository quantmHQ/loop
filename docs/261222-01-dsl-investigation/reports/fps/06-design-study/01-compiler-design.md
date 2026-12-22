---
title: Design Study 01 — Compiler Design
lens: compiler-design
status: proposed
---

# The .qtm Grammar: A Compiler Design

## Position

This is the reconstruction study. The verdict on the prior explorations is the contract: the HCL-style `.qtm` form reads best but has shortcomings; the testing story (`probes.yaml`, `core/eval`) was never explored and is a first-class subject; the flow construct (`step`, `cycle`, `condition`) needs a name.

The lens is compiler design. The claim this study defends: Quantm's control plane is already a compiler — workflow definitions are source, delivered prompts are object code — but it ships as a one-stage template render. Every pain in the brief (scattered templates, broken DX, invisible params, no step lookup, untested flows) is a missing compiler stage, not a missing template feature. The fix is a pipeline with an intermediate representation, and a source grammar designed for that IR rather than for the render engine.

A worked example against `okf/compiler` lives at [examples/01-compiler-design/](examples/01-compiler-design/).

## First Principles

### The system is a compiler that never named its stages

Strip the product language and look at the data path:

| Substance      | Today's carrier                                                                              |
| -------------- | -------------------------------------------------------------------------------------------- |
| Source         | charter files, `steps/*.njk`, `cmds.toml`, `probes.yaml` — four kinds, two template dialects |
| Transformation | nunjucks `render(file, {...facts, ...params})` in `leap`                                     |
| Object code    | prompt text, frontmatter stripped                                                            |
| Loader         | the `leap` MCP tool, per call                                                                |
| Runtime        | the flight agent — it interprets the flow, judges the guards, holds the carry                |

There is a lexer-by-accident (frontmatter stripping in `meta`), no parser, no checker, no symbol table, no IR. The object code is emitted by string interpolation over the source. That is the root cause under every symptom in the brief: a construct you cannot lower to a named stage does not ship — and today, nothing lowers anywhere.

### Three concerns are fused in the source files

Every current workflow file answers three questions at once:

- Storage — where does a step's instruction live (charter body vs `steps/<name>.njk`).
- Delivery — when does the flight agent see it (charter leap vs step leap).
- Envelope — which delimiters wrap it (`<mission>`, `<forbidden>`, `## identity`, `<objective>` — per workflow, hand-rolled).

The fusion produces the observed failures. Just-in-time delivery — the engine's USP — is implemented as a storage split, so the only way to hide a step's body is to put it in another file, and the only way to see it while authoring is to open that file. That is the broken DX, verbatim: _making sense of a step means opening another file_. The markers are arbitrary because each author re-invents the envelope the LLM ultimately reads.

Boundary: storage, delivery, and envelope are three separate decisions. The grammar fixes storage; the render stage fixes delivery and envelope. Neither may constrain the other.

### Binding time is the grammar's load-bearing wall

The corpus contains two kinds of variability, today blurred into one template soup:

- Engine-bound: `okf/distill`'s `{% if lens == 'domain' %}` selects content on a declared param the engine can compare at render time.
- Agent-judged: `<condition guard="...">` statements only the flight agent can evaluate mid-flight. The spec's invariant holds: there is no evaluator, and conditions are checkable statements, never expressions.

Nunjucks cannot tell these apart — `{% if lens %}` and `<condition guard>` live in the same text with the same authority. A grammar that names them gives each the machinery it deserves: the engine-bound kind gets compile-time checking; the agent-judged kind stays a statement and stays unevaluated.

### Consumers

One source, three consumers, three projections:

- The flight agent reads rendered markdown with delimiters. It never sees the source form — the engine loads the grammar reference (`inline.md`), not the workflow file.
- The workflow designer — increasingly an LLM — reads the source. Named steps, one file, positional errors it can repair.
- Tools — language server, visual designer, eval harness — need the AST: a tree with names, references, and positions.

The current form serves the first consumer by accident (it IS the prompt) and starves the other two.

## What Exists

### The scatter, measured

`.agents/quantm/workflows/` — 15 routines, 83 files (a `.pyc` build artifact excluded):

| Routine       | Charter     | Steps                 | cmds.toml | probes.yaml | Specials                         | Files |
| ------------- | ----------- | --------------------- | --------- | ----------- | -------------------------------- | ----- |
| core/eval     | charter.md  | 4 (.md)               | yes       | —           | —                                | 6     |
| core/workflow | charter.njk | 4 (.njk)              | —         | —           | includes `_os/interpreter.njk`   | 5     |
| lab           | charter.njk | 3 (.njk)              | —         | —           | —                                | 4     |
| lean/bugfix   | charter.njk | 5 (.njk)              | —         | —           | —                                | 6     |
| lean/code     | charter.md  | 10 (.md + .njk mixed) | yes       | yes         | —                                | 13    |
| lean/commit   | charter.md  | 0                     | —         | —           | —                                | 1     |
| lean/handoff  | charter.md  | 5 (.md + .njk)        | —         | —           | `_loader.njk`, `presets/*.njk`   | 9     |
| lean/merge    | charter.md  | 0                     | —         | —           | —                                | 1     |
| lean/pr       | charter.md  | 0                     | —         | —           | —                                | 1     |
| okf/classify  | charter.njk | 3 (.njk)              | —         | —           | —                                | 4     |
| okf/compiler  | charter.njk | 6 (.njk)              | —         | —           | —                                | 7     |
| okf/distill   | charter.njk | 6 (.njk)              | —         | —           | —                                | 7     |
| okf/indexer   | charter.njk | 5 (.njk)              | —         | —           | —                                | 6     |
| okf/lint      | charter.njk | 8 (.njk)              | yes       | —           | `_cmds/mechanical.py` + its test | 13    |
| okf/specs     | charter.njk | 0                     | —         | —           | —                                | 1     |

Three observations:

- The same routine mixes `.md` and `.njk` steps (`lean/code` steps: nine `.md`, one `.njk` — the `.njk` exists because that step, and only that step, needs `{{ lens }}` and an include). The extension is a proxy for "does this file need template features", decided per file.
- The `inline="true"` lever is load-balancing between the two storage layouts: trivial bodies inline to avoid a file, real bodies out to `steps/` to keep the charter lean. The lever exists because storage and delivery are fused.
- Charter-only routines (`lean/merge`, `lean/commit`, `lean/pr`, `okf/specs`) are already single-file workflows — everything inline, the whole flow in one charter. The corpus itself says the single file is the natural shape; the `steps/` split is a workaround for the JIT conflation, adopted only where bodies are large.

### The engine surfaces

| Surface                           | Reads                               | Resolution                                                                                |
| --------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------- |
| `leap {name}` / `{name, routine}` | the charter file                    | `seek` candidates → nunjucks render → frontmatter stripped                                |
| `leap {name, routine, step}`      | `steps/<step>.<ext>`                | same render path; body is the whole instruction                                           |
| `leap {cmds}`                     | `cmds.toml`/`.yaml`, `[step]` table | first root wins; `_cmds/` filename refs; `{okf}`/`{adrs}` fact substitution               |
| `leap {probes}`                   | `probes.yaml`/`.toml`               | first root wins; `name: request` pairs                                                    |
| `loops {query}`                   | every file with frontmatter         | BM25 over title/desc/body; steps and bare files are never indexed                         |
| `params` on any leap              | nothing                             | rendered into the nunjucks context; no workflow declares its params — the engine is blind |

### What the corpus actually uses the template engine for

Grep over all live workflow templates — three patterns, and nothing else:

| Pattern                             | Where                                                                                                                            | Form today                                             |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Interpolation                       | 15 files (every `{{ okf }}`, `{{ adrs }}`, `{{ lens }}`)                                                                         | nunjucks expression                                    |
| Param-conditional sections          | okf/distill (charter, `draft`, `write`), core/workflow charter                                                                   | `{% if lens == 'domain' %} … {% else %} … {% endif %}` |
| Shared fragment + binding           | lean/bugfix and lean/code `steps/handoff.njk` both `{% set lens = '…' %}` + `{% include 'workflows/lean/handoff/_loader.njk' %}` | set + include                                          |
| Fragment selected by param          | lean/handoff `steps/presets.njk` includes `presets/<lens>.njk` by computed path                                                  | include with computed name                             |
| `extends`, `macro`, `filter`, loops | nowhere in workflows                                                                                                             | unused                                                 |

This is the middle ground the brief asks for, measured. Nunjucks was chosen for inheritance; the workflows use none of it. The reuse actually needed is three constructs: interpolation, param-conditional selection, and include-with-bindings. CUE was rejected for being a language; the finding here is sharper — the corpus does not even need a template _language_, it needs three checked constructs.

## Requirements

The brief's goals and verdict, restated as checks this design must pass:

| #   | Requirement                                                                   | Where satisfied                                                |
| --- | ----------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 1   | Form irrelevant to the consumer; LLM-legible output; designer-friendly source | Grammar design rules; envelope stage                           |
| 2   | Just-in-time delivery — the USP                                               | Delivery decoupled from storage; charter map carries no bodies |
| 3   | Single-file DX; named steps; hover a step to render its prompt                | One `.qtm` per routine; LSP hover = render                     |
| 4   | Visual designer on the roadmap; grammar enables it and hover-render           | AST is the shared IR for both projections                      |
| 5   | Arbitrary XML markers stop being authored                                     | Frame blocks in; envelope out                                  |
| 6   | Testing story first-class (probes + core/eval)                                | Probe blocks; eval as harness; judged expects                  |
| 7   | Engine sees params                                                            | Declared params; generated table and gate                      |
| 8   | One step runnable/searchable outside its workflow                             | Per-step index entries; self-grounded step renders             |
| 9   | Hooks and remote agents eventually                                            | Closed keyword set + engine-side block registry                |
| 10  | Keep the HCL reading the prior study liked; fix its shortcomings              | Departures table below                                         |

## The Grammar

### Design rules

- Line-oriented and brace-delimited. Blocks open with `keyword [args] {` and close with a line that is exactly `}`.
- Bodies are raw markdown. Everything after the levers in a block is body text, untouched by the parser except for interpolation scanning.
- Levers come first. Within a block, lever and sub-block lines precede the body; the first unrecognized line begins the body. A lever after body text is a parse error with its line number. Deterministic parse, one rule to teach.
- Fence-aware termination. A body region ends at the first standalone `}` line outside an open markdown code fence. The fence tracker is the same discipline `markdown.ts`'s section splitter already uses.
- Closed keyword set. The parser knows the structural keywords; anything else in lever position is an error listing the known set. LLM authors repair what errors name.
- Positions everywhere. Every block and lever carries line/column. Diagnostics, hover, outline, and the visual designer all consume the same positioned tree.

### The shape

The smallest real workflow in the corpus (`lean/merge`), ported whole:

```text
workflow merge {
  description "Lands the sanctioned pull request — merge under the recorded contract, then main follows origin."
  kind inline

  identity {
    The release steward — the human decided to land; the flow executes the landing and leaves the workspace square with origin.
  }

  forbidden {
    - Never merge without the human's sanction — the decision is theirs; the flow is its executor.
    - Never rewrite the completed work — the landing's rebase rewrites; the flow does not.
    - Never push `main` — `main` follows origin after the landing.
    - Never treat branch shas as the record — the work's identity is content: subjects and diffs.
  }

  mission {
    Success: the sanctioned pull request is landed under the recorded contract, the workspace's `main` is square with origin, and the release that follows is named.
  }

  flow {
    condition select {
      when "the human sanctions the merge" {
        step verify {
          brief "check the pr's gates before anything merges"
          the pr is ready: ci green, reviews settled, no unresolved conversations. A red gate stops the flow before anything merges.
        }
      }
      default {
        step stop-nosanction {
          halt "no sanction — nothing merges"
          Report that the merge awaits the human's decision.
        }
      }
    }

    step merge {
      brief "rebase-merge under the recorded landing contract"
      merge the pr with the recorded landing contract: rebase-merge. The landing rewrites every sha, deletes the branch, and `main` gains rewritten commits — the work's identity is content: subjects and diffs, not shas.
    }

    step reconcile {
      brief "put main on origin's position after the landing"
      fetch, and put `main` on origin's position: when the local `main` carried pre-landing shas, reset it to `origin/main` — the rewritten commits replace them. Confirm the landed subjects match the pr's by content.
    }

    step report {
      halt "the landing is reported"
      Report the landing: the pr, the rewritten shas next to the pr's, and the release the publish workflow fires on `main`.
    }
  }
}
```

### Keyword inventory

| Keyword            | Kind             | Form                                                       | Role                                                                   |
| ------------------ | ---------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------- |
| `workflow`         | root block       | `workflow <slug> { … }`                                    | file root; slug must equal the file stem                               |
| `description`      | lever            | `description "…"`                                          | the `loops` index description                                          |
| `kind`             | lever            | `kind inline`                                              | preserves the frontmatter flag; default `agent`                        |
| `param`            | lever            | `param <name> "<doc>" [required] [of [a, b]]`              | declared input; `of` declares the enum domain                          |
| frame blocks       | content block    | `identity { … }`, `forbidden { … }`, any non-reserved word | named frame sections; the envelope wraps each with its name as marker  |
| `flow`             | structural block | `flow { … }`                                               | the flow construct — the one structural root                           |
| `step`             | block            | `step <name> { levers; body }`                             | sequence; source position is the order                                 |
| `cycle`            | block            | `cycle <name> { levers; children }`                        | guarded repetition; children are `step`/`condition`                    |
| `condition guard`  | block            | `condition guard "<statement>" { children }`               | the guarding form — runs children when the statement holds, else skips |
| `condition select` | block            | `condition select { when… default… }`                      | the selecting form — exactly one branch runs                           |
| `when`             | block            | `when "<statement>" { children }`                          | select branch, first match wins                                        |
| `default`          | block            | `default { children }`                                     | select fallback, required                                              |
| `brief`            | lever            | `brief "…"`                                                | step one-liner for the flow map and the search index                   |
| `halt`             | lever            | `halt "…"`                                                 | terminate the workflow after this step                                 |
| `each`             | lever            | `each "<statement>"`                                       | bounded set, control-plane cursor                                      |
| `until`            | lever            | `until "<statement>"`                                      | closure statement + authority                                          |
| `carry`            | lever            | `carry "…"`                                                | state across rounds                                                    |
| `resume`           | lever            | `resume <step> "<delta rule>"`                             | re-entry point — the step name is a symbol the checker resolves        |
| `limit`            | lever            | `limit <n>`                                                | maximum rounds                                                         |
| `overflow`         | lever            | `overflow "<action>"`                                      | fires at limit                                                         |
| `variant`          | block            | `variant <param> = <literal> { body }`                     | engine-bound content selection, inside any body-holding block          |
| `use`              | lever            | `use <at> with <name> = <literal>…`                        | include a fragment with checked bindings                               |
| `fragment`         | block            | `fragment <name> { params; body }`                         | shared body, declared in any `.qtm`, referenced by path                |
| `probe`            | block            | `probe <name> { request; expects }`                        | inline test                                                            |
| `request`          | lever            | `request "…"`                                              | the probe's flight input                                               |
| `expect`           | lever            | `expect "<statement>"`                                     | judged assertion; repeatable                                           |
| `cmds`             | block            | `cmds { <name> = "…" }`                                    | step-scoped commands; may reference `_cmds/` files                     |

Cycle lever vocabulary is preserved verbatim from the control grammar spec — `each`, `until`, `carry`, `resume`, `limit`, `overflow` already name their failure modes, and the failure-mode tables in that spec transfer unchanged.

### The binding-time triangle

Three selection constructs, one axis — who decides:

| Construct                     | Decides                             | When        | Failure mode it kills                                      |
| ----------------------------- | ----------------------------------- | ----------- | ---------------------------------------------------------- |
| `condition guard` / `when`    | the flight agent judges a statement | mid-flight  | improvised branching; the engine never evaluates semantics |
| `variant <param> = <literal>` | the engine compares a bound param   | render time | the silent `{% if lens == 'domian' %}` never-match typo    |
| `{{ var }}`                   | the engine substitutes              | render time | nunjucks' silent undefined-renders-empty                   |

Rules that keep the triangle honest:

- Variants never appear in `flow`. Structural branching is agent-judged by definition; if the engine could decide structure, the workflow would not need an agent. A variant inside `flow` is a check error.
- Guards never compare params. A guard is a statement for the agent; param equality is the engine's job. If a guard reads "lens is domain", it is misauthored — the checker flags guards that parrot a declared param's name as a suspected variant.
- Variants are coverage-checked. When a param declared `of [domain, concept]` has variants in a block, the checker warns on uncovered values — a value that would render no content at all.
- Interpolation is symbol-checked. `{{ var }}` must resolve to a declared param or an engine fact (`okf`, `adrs`); anything else is a check error, not an empty string.

### Departures from the 02 exploration

The HCL reading is kept — brace blocks, named steps, bodies as markdown. Five departures, each resolving a named shortcoming:

| Shortcoming in 02's `compiler.qtm`                                                                                                            | Resolution                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Steps with bodies but no `inline` — under current semantics those bodies are discarded at runtime; the file reads as if they are instructions | One delivery rule: every step body renders on its step leap. The `inline` lever is deleted; storage no longer encodes delivery |
| `order N` on every block — authored sequence numbers that drift on every insertion                                                            | Source position is the order. The render numbers steps mechanically ("2 of 9"); insertion never renumbers                      |
| Guarding and selecting conditions distinguished only by shape — the spec's own "form confusion" failure mode                                  | Explicit form keywords: `condition guard "…"` and `condition select { … }`                                                     |
| The flow has no name and no boundary — steps, cycles, and conditions sit mixed among frame blocks                                             | `flow { }` — one structural root, named, walkable, the designer's graph                                                        |
| Frame content (`identity`, `forbidden`, `mission`) and flow share one namespace of block kinds                                                | Frame blocks and structural blocks are separated by keyword; frame names stay open (any non-reserved word)                     |

## The Pipeline

Named stages, each owning its failures. This is the construct the whole study lowers to:

```text
locate → parse → check → index → render → deliver
```

| Stage   | Input                        | Output                                                           | Owns                                                                   |
| ------- | ---------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------- |
| locate  | leap call                    | candidate files (root precedence, `.qtm` shadows routine folder) | resolution, root precedence                                            |
| parse   | file text                    | CST with positions                                               | unknown keywords, malformed levers, unterminated blocks                |
| check   | CST                          | AST + symbol table                                               | duplicates, unresolved references, form rules, nesting rules, coverage |
| index   | AST                          | search entries (workflow + per-step)                             | the `loops` corpus                                                     |
| render  | AST + stage + facts + params | prompt text                                                      | param gate, interpolation, variant selection, envelope                 |
| deliver | prompt text                  | MCP content blocks                                               | the leap contract — unchanged                                          |

### Failures move left

The spec's failure-mode tables map every construct to a runtime discipline. The pipeline converts the mechanical ones to load-time errors:

| Failure                                  | Today                                                              | In the design                                                          |
| ---------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Misspelled construct in a body           | renders as prose, or a nunjucks error at flight time               | parse error, position-precise, listing known keywords                  |
| Duplicate step name in a flow            | ambiguous dynamic lookup                                           | check error, both positions named                                      |
| `resume` names a step not in the cycle   | never caught — the rule is prose inside a string                   | check error — `resume <step>` is a symbol                              |
| Cycle nested in a cycle                  | spec rule, hand-enforced                                           | check error, nesting walk                                              |
| Selecting condition without `default`    | spec rule, hand-enforced                                           | check error                                                            |
| Guard/select form mixed                  | spec rule, hand-enforced                                           | parse error — the form keyword is explicit                             |
| Variant literal outside the param's enum | silent no-match (the `domian` class)                               | check warning, uncovered value named                                   |
| `{{ var }}` typo                         | silent empty string in the prompt                                  | check error, symbol table                                              |
| Missing required param                   | hand-authored re-leap prose (okf/distill's lens gate), drift-prone | render-time gate, engine-generated, identical shape for every workflow |
| Step with no body                        | `not_found` at flight time — loud but late                         | check error at load — loud and early                                   |
| `cmds` filename not on disk              | warn at the cmds leap, mid-flight                                  | check warning at load                                                  |

Boundary: agent-judged failures (a guard that never holds, a carry that loses state, an `until` that spins to `limit`) stay runtime disciplines. The engine has no evaluator and gains none; `probes` exist precisely to test what the compiler cannot.

## Delivery

### Four renders, one envelope policy

The render stage is a pure function of (AST, stage, facts, params). The stages:

| Stage   | Triggered by                 | Contains                                                                                            |
| ------- | ---------------------------- | --------------------------------------------------------------------------------------------------- |
| charter | `leap {name[, routine]}`     | frame blocks, params table, flow map — no step bodies                                               |
| step    | `leap {name, routine, step}` | compact frame, params bound, cycle contract (if inside a cycle), step body, step cmds (if declared) |
| probes  | `leap {probes}`              | the probe manifest — requests and expects, for eval only                                            |
| cmds    | `leap {cmds}`                | a step's command table — retained for compatibility; the step render already carries it             |

The envelope — markers, ordering, framing of each section — is engine-owned and versioned. Workflows stop hand-rolling `<mission>`; the render emits a fixed marker vocabulary around frame blocks. Body-internal markers (a step's own `<objective>`, `<checklist>`) remain author freedom inside the raw region.

Render policy invariants:

- The charter render never contains a step body. The flow map carries names, briefs, guards, and cycle shapes — the table of contents, not the chapters. This is stricter than today, where every `inline` body ships at charter time.
- Flight renders never contain probe content. `core/eval`'s forbidden — "never let a flight see its probes" — becomes structural rather than disciplined.
- Probes and cmds are never indexed into the flight-visible corpus.

### The param gate

A declared `param folder required` produces, on a charter leap without `folder` bound:

```text
missing required param: folder — the record folder path to compile.
re-leap with params: { folder: <value> }
```

with `isError: true`, exactly the shape `okf/distill` hand-authors today for `lens`. One gate, generated for every workflow, impossible to forget or typo. Optional params render their table entry and default to empty.

### The cockpit shrinks

`inline.md` — the grammar reference the engine loads per flight — loses the `inline` lever explanation and gains named condition forms. Sketch of the new steps section:

```text
- `step`: load the named step and work it as written. Every step loads the same way.
- `halt`: fly the step, then eject and radio the reason. Nothing after it exists.
- `condition guard "…"`: fly what's inside only if the statement holds; otherwise fly past.
- `condition select`: check `when` statements top to bottom; first match flies; none match, `default` flies. One branch, never two.
```

The reference teaches less because the grammar enforces more.

### The reorientation tax, stated honestly

The step render re-delivers the frame (identity, forbidden, mission — roughly nine lines) on every step leap. Today the frame ships once, at charter time. A nine-step flight pays the frame eight extra times.

This is a deliberate purchase, not an accident: the product's thesis is that every transition is a chance to reorient, filter, and re-teach — long sessions lose the early charter to context gravity, and the frame is the countermeasure. Steps inside cycles additionally re-deliver the cycle contract (`until`, `carry`, `resume`, `limit`, `overflow`), which today lives only in the charter the agent read many steps ago.

The envelope policy is engine-owned and tunable — frame-on-every-step can be relaxed to forbidden-plus-mission without touching a single workflow file. That is the point of owning the envelope in the render stage rather than in the source.

## The Flow Construct

Decision: `flow`.

| Candidate | Verdict                                                                                                                                                                                   |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `control` | rejected — disliked in the brief; and in compiler terms it names the wrong thing (the block holds _a_ flow, not control in the abstract)                                                  |
| `flow`    | chosen — the brief's own word for it ("hovering a step inside the flow"); the compiler-native term (flow graph); neutral to the aviation language; names what the visual designer renders |
| `route`   | rejected — collides with `okf/compiler`'s existing `route` step; suggests exactly one path through                                                                                        |
| `flight`  | rejected — the product's word for one _run_ of a workflow (core/eval flies flights); the block names the plan, not an execution                                                           |
| `circuit` | rejected — evocative for cycles, obscure for straight-line flows                                                                                                                          |

The grammar's structural root is `flow { }`; the spec's title becomes the Flow Grammar; the constructs stay `step`, `cycle`, `condition`. Nothing else in the vocabulary moves.

## Params

The blindness today is total: `leap` accepts `params: record<string, unknown>` and renders them into the nunjucks context, but no workflow declares what it accepts. The contract is hand-taught — `lean/code`'s classify step carries prose ("Load one-test with `params: { kind: … }`"), and `okf/distill`'s charter hand-authors a gate. Both drift; neither is searchable; neither is hoverable.

Declared params fix all four consumers at once:

- The charter render carries a generated params table — the agent stops learning params from prose and starts reading a manifest.
- The gate is generated (above).
- `variant` and `{{ var }}` resolve against the declaration — checked.
- Probes can be authored against the declared surface; the LSP hovers the table.

Proposed authoring burden: one lever line per input. The corpus's actual param surfaces are small — `lens` (distill, handoff), `kind` (core/workflow, one-test) — each one line.

## Step Lookup

Two changes make a step a first-class addressable object:

- The index stage emits a per-step entry: id `okf/compiler/compile`, title the step name, desc the `brief`, body the step body. `loops {query: "removed routing"}` finds the `compile` step, not just the workflow.
- The step render is self-grounded: frame, params, cycle contract, body. A step leapt outside its workflow carries its own charter context, so the `step.md` discipline — "leap the loop's charter first, leap the step page next, run one step, stop" — collapses to "search, leap the step, run it, stop".

The step page remains one leap, not two. The discipline file shrinks accordingly, and the two-leap pattern it currently patches over disappears with the thing it patched.

## Testing

### Probes are inline tests

The Rust analogy is exact enough to name the mapping:

| Rust                            | Quantm                                                                    |
| ------------------------------- | ------------------------------------------------------------------------- |
| `#[test] fn` beside the code    | `probe <name>` block beside the flow                                      |
| the test body's input           | `request "…"` — the flight's input, verbatim                              |
| `assert!` statements            | `expect "…"` statements                                                   |
| `cargo test` discovers and runs | `core/eval` enumerates via `leap {probes}`, flies each in a fresh session |
| test output / stdout            | the harness session record                                                |
| pass/fail report                | eval's `report` step                                                      |

The discipline that matters: expects are checkable statements in charter language, judged by eval's evaluate step against the flight record — the same no-evaluator invariant the control grammar holds. The engine never asserts; the harness judges. An `expect` like "the report lists zero halted pages" is checked by reading the flight's actual output, not by evaluating an expression.

A probe with no `expect` is a smoke probe — it flies and bills, measuring cost and drift only. Probes bind nothing else; params flow through the request prose, exactly as a user would pass them.

### What the harness keeps

`core/eval`'s existing shape carries over untouched — validate, fly (once for a named request, or the cycle over every saved probe), evaluate, report. Two things improve:

- The probes manifest it reads now carries expects, so `evaluate` has assertions to check instead of only a cost checklist. Its checklist — time, tokens, per-step cost, agonizing, skipped — remains the flight recorder; expects add the outcome oracle.
- Probes live in the same file as the flow, so a workflow and its tests version together — the drift that lets `probes.yaml` describe a workflow that no longer exists becomes a check-time reference, not a discovery at eval time.

### Cost honesty

Every probe is a fresh paid session — the bill discipline (`core/eval`'s forbidden: never launch a flight before the bill is stated) applies to the whole manifest. The probes render therefore leads with the count. Four probes on `okf/compiler` is four flights; the design does nothing to make that cheaper, and should not — the eval is the product's own gate for loopback, and this grammar makes what it flies explicit.

## Composition

The middle ground between Nunjucks and YAML, as measured in the corpus:

| Need                       | Construct                           | Checked                                             |
| -------------------------- | ----------------------------------- | --------------------------------------------------- |
| Variable text              | `{{ var }}`                         | symbol: param or fact                               |
| Param-conditional sections | `variant <param> = <literal> { … }` | literal ∈ enum; coverage warning                    |
| Shared fragment            | `use <at> with <name> = <literal>`  | fragment exists; bindings match its declared params |

The `use` form replaces the loader pattern — `lean/bugfix`'s handoff step becomes `use workflows/lean/handoff/loader with lens = 'diagnosis'`, and the loader becomes a `fragment` declaring `param lens`. The dynamic include (`presets/<lens>.njk`) becomes variants inside the step, or one fragment per preset with `use` selected per variant — the same text, now checked.

Rejected, with reasons:

- `extends`/block-override inheritance — used nowhere in the workflow corpus; inheritance trees are where template maintenance goes to die, and scattered-across-files is precisely the disease this study cures. `use` is include-with-bindings: one level, no override graph.
- Filters, loops, `set`, arithmetic in bodies — every one of these moves the source toward a programming language. CUE was rejected for being a plumber's language; a template dialect with control flow is the same rejection one level up. The three constructs above are the complete measured need.

Boundary: the agent surfaces (`apps/loop/src/prompts/agents/*.njk` composing `_os/*` fragments) keep nunjucks. They are engine-authored, engine-versioned, and not part of the workflow-designer surface. One template engine in the engine's own house; a checked grammar in the designers'.

## Extensibility

### Hooks

The parser's keyword set is closed but registry-backed: an engine build registers block kinds beyond the built-ins, each carrying its own check and render. An unregistered keyword in lever position stays a parse error listing the known set — LLM authors get repairable errors, never silent prose.

A future hook (a custom function block, a policy gate) therefore lands without grammar surgery: register the keyword, ship its checker and renderer. The grammar's contract is positional lines and raw bodies; hooks compose with it by construction.

### Remote agents

Today's delegation is prose: step bodies carry "Commission `okf/distill on <folder> lens: domain`", and the engine cannot see the spawn graph — eval's ledger traces one session, not the fan-out. The growth path is a registered `spawn` block that formalizes what the prose already says — a call graph in the AST, per-spawn cost in the eval ledger, remote agent endpoints as spawn targets. Nothing in v1 requires it; nothing in v1 blocks it. The bodies' commission prose and a future `spawn` block can coexist during any transition.

## Language Server

The LSP surface falls out of the positioned CST — no additional artifacts:

| Feature                | Source                                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------------------------- |
| diagnostics            | parse + check errors, with line/col; the moved-left table is the diagnostic list                            |
| hover on a step header | `render(step)` — the actual prompt the step produces, facts substituted, params at defaults or placeholders |
| hover on a param       | the generated table entry                                                                                   |
| hover on a variant     | the branch content and its coverage status                                                                  |
| outline                | the block tree                                                                                              |
| goto / rename          | intra-file symbols (steps, params, probes, fragments); `use`-sites to fragment declarations                 |
| formatting             | canonical CST serialization — one blank line between blocks, levers before bodies                           |

The hover-render is the feature that fixes the brief's DX complaint — "hovering a step inside the flow to render what the prompt becomes for that step" — and it exists only because delivery was decoupled from authoring. In the current system the render of a step depends on a separate file, a nunjucks environment, and runtime params; there is nothing stable to hover. In this design the render is a pure function of the file plus declared inputs. Hover is a render call.

## Visual Designer

The designer consumes the checked AST and produces a graph; no body parsing required:

- Nodes: steps, labeled with name and brief.
- Edges: source order — the position that replaced `order`.
- Condition guard: a guarded region with skip-exit.
- Condition select: a one-in, branch-out join with first-match ordering.
- Cycle: a subgraph with a back-edge to the `resume` step, exit edges labeled `until`/`each` exhaustion, and a `limit`/`overflow` boundary.
- Halt: a terminal node.

Every datum the designer needs — name, brief, guards, until, resume, limit, overflow, halt — is a lever or block header in the AST. The graph view and the prompt renders are two projections of one IR; the designer cannot drift from the engine because both read the same tree. Node detail on click is the hover render — the same function again.

## Migration

The landing pad is already poured: `entries.ts` ranks extensions `.qtm` > `.md` > `.njk`. The engine prefers `.qtm` files today; none exist yet.

Proposed cutover, per routine:

1. Write `workflows/<name>/<routine>.qtm` beside the existing folder — the file shadows the folder by the same precedence rule that already governs extensions.
2. Port mechanically: frame bodies from the charter, step bodies from `steps/*` (set→`use`, if→`variant`, `{{}}` kept), `cmds.toml` tables into step `cmds` blocks, `probes.yaml` into `probe` blocks. Add `brief` levers and `param` declarations — the only authored deltas.
3. Fly eval probes against the shadowed workflow — the eval is the sanction, per the loopback discipline.
4. Delete the folder.

The MCP schemas do not change. `leap`'s four forms, `loops`' contract, the cmds/probes resolvers, and root precedence all keep their shapes; resolution gains a `.qtm` route (parse-and-render from the AST instead of file-seek). External `cmds.toml`/`probes.yaml` overrides at earlier roots keep outranking the workflow's own declarations — the bundled defaults become the `.qtm`'s blocks, last in the chain, exactly where the bundled files sit today.

The corpus at this grammar: 83 files → 15 `.qtm` files, plus `okf/lint`'s `_cmds/mechanical.py` and its test (command payloads, not templates — untouched) and the agent/skill surfaces (out of scope).

## Non-Goals

- No evaluator, ever — the spec's invariant. Guards and expects stay statements; the engine compares only param literals at render.
- No logic in bodies — no filters, loops, or arithmetic. Three composition constructs, measured against the corpus.
- No cross-workflow inheritance — `use` is one-level include with checked bindings.
- No workflow-level `extends` — the corpus does not use it; the maintenance cost is the disease under treatment.
- No new MCP tools — the fixes are inside resolution and render; the contract stays stable for every existing harness.
- No visual designer in this study — the grammar's job is to make one possible; the AST carries the graph.

## Risks and Open Questions

- Body terminator ambiguity: a standalone `}` line in prose, outside a fence, ends the block. Fences cover the real corpus cases (template blocks with braces live inside fences); residual risk is a parse error that names its line — recoverable, but annoying. Open: whether the terminator should require the brace to be followed by end-of-file or a known block keyword.
- Authoring burden of `brief`: optional with a first-line fallback, but the flow map's quality is the map's usefulness. Hypothesis: LLM authors write briefs willingly because the map is what they read next flight. Unvalidated.
- The reorientation tax: eight extra frame deliveries per nine-step flight. Acceptable under the product thesis; the envelope policy can compress it without grammar change. Unmeasured.
- Migration trust: a wrong port is silent until a probe catches it — the eval-before-cutover step exists for this, and only `lean/code` has probes today. Porting the other fourteen means authoring probes as part of each migration, which is the testing story doing double duty as the migration gate.
- Unknown: whether per-step search entries pollute `loops` results for workflow-level queries. Mitigation if observed: a `step:` prefix filter in the query grammar, not a separate index.

## Verdict

The HCL block form survives; `order`, `inline`, and the guard-in-name-slot do not. The grammar is smaller than the exploration it replaces — fewer levers, two keywords gained (`flow`, `variant`), one file per routine — because the pipeline, not the source, now owns delivery, numbering, envelopes, gates, and tests.

The flow construct is named `flow`. The testing story is closed: probes are blocks, `core/eval` is the harness, expects are judged statements, and the manifest carries its own bill. The engine's two blind spots — params and steps — become declarations and index entries, both of which fall out of the same AST that feeds the LSP, the visual designer, and the render stage.

One source, six stages, three projections. That is a compiler; it ships.

## References

- Control grammar spec: `docs/261210-01-control-grammer/01-spec.md`
- HCL exploration: `docs/261222-01-dsl-investigation/reports/fps/02-step-n-lookup/examples/01-compiler-design/compiler.qtm`
- Engine MCP surface: `apps/loop/src/tools/loop/` (`leap.ts`, `loops.ts`, `entries.ts`, `schemas.ts`)
- Core: `apps/loop/src/core/` (`renderer.ts`, `prompts.ts`, `markdown.ts`, `datafile.ts`, `ranker.ts`)
- Run-one-step discipline: `apps/loop/src/prompts/skills/qtm/references/step.md`
- Loaded grammar reference: `.agents/skills/qtm/references/inline.md`
- Eval workflow: `.agents/quantm/workflows/core/eval/`
- Worked example: `docs/261222-01-dsl-investigation/reports/fps/06-design-study/examples/01-compiler-design/`
