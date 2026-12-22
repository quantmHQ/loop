---
title: The .qtm Grammar — A Language Design
description: Reconstructing the workflow language from first principles; one file per loop, a tiny closed grammar over markdown prose, params the engine can see, and a first-class testing story.
---

# The .qtm Grammar — A Language Design

## Scope

This study designs the authoring language for loops: the file format that replaces `charter.njk`/`charter.md`, `steps/*.njk`/`steps/*.md`, `cmds.toml`, and `probes.yaml` with one artifact. It does not touch `agents/`, `skills/`, or the `_os/` fragments beyond making them includable; those are prompts, not loops.

Sources: the control grammar spec (261210-01), the live corpus under `.agents/quantm/workflows/`, the engine surface (`apps/loop/src/tools/loop/`, `apps/loop/src/core/`), the run-one-step discipline, the inline grammar reference, and the HCL-style exploration in `02-step-n-lookup`.

## Reading the Problem

A language is read a hundred times more than it is written. Before choosing a shape, count the readers and their frequencies:

| Reader                                | Reads                                              | Frequency                          | Needs                                                       |
| ------------------------------------- | -------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------- |
| The flying agent                      | rendered charter, then one rendered step at a time | every flight, thousands of times   | clear markers, no future leakage, self-contained step pages |
| The workflow author (an LLM, usually) | the whole file while writing it                    | tens of times per loop             | one file, named steps, obvious delivery channel per step    |
| The maintainer (human or agent)       | the whole file while changing it                   | dozens of times over a loop's life | find the step, see its tests, change it, know what broke    |
| The engine                            | the file as data                                   | every leap                         | step extraction, param validation, probe discovery          |
| The tools (LSP, designer)             | the parsed file                                    | every keystroke                    | positions, outline, render preview                          |

The current format serves the first reader well — the XML control grammar is proven, and leap delivers the charter body verbatim, so what the author writes is what the agent sees. It fails readers two through five: making sense of a step means opening another file; params exist only in prose; tests live in a separate YAML the studies never even examined; there is nothing for a tool to hold onto because there is no parser, only a template engine.

Two properties of the current system are load-bearing and must survive any reconstruction:

- Just-in-time delivery. Future steps are hidden and fed one at a time; this is the engine's reason to exist.
- WYSIWYG delivery. `leap` renders the file body through Nunjucks and delivers it. The author reasons about the same text the agent receives.

## What the Corpus Already Says

### The format inventory

| Workflow                                                        | Charter       | Steps                                    | Extra files                        |
| --------------------------------------------------------------- | ------------- | ---------------------------------------- | ---------------------------------- |
| okf/classify, okf/compiler, okf/distill, okf/indexer, okf/specs | `charter.njk` | `steps/*.njk`                            | —                                  |
| okf/lint                                                        | `charter.njk` | `steps/*.njk`                            | `cmds.toml`, `_cmds/mechanical.py` |
| core/eval                                                       | `charter.md`  | `steps/*.md`                             | `cmds.toml`                        |
| core/workflow                                                   | `charter.njk` | `steps/*.njk`                            | —                                  |
| lean/bugfix                                                     | `charter.njk` | `steps/*.njk`                            | —                                  |
| lean/code                                                       | `charter.md`  | `steps/*.md` **and** `steps/handoff.njk` | `cmds.toml`, `probes.yaml`         |
| lean/commit, lean/merge, lean/pr                                | `charter.md`  | all inline                               | —                                  |
| lean/handoff                                                    | `charter.md`  | `steps/*.md`                             | `presets/*.njk`, `_loader.njk`     |
| lab                                                             | `charter.njk` | `steps/*.njk`                            | —                                  |

Five formats across one corpus, with `.md` and `.njk` mixed inside a single workflow. Maintenance pain is structural, not disciplinary.

### The Nunjucks subset actually used

Grep across every `.njk` in the corpus:

- Variable substitution: `{{ okf }}`, `{{ adrs }}` (engine facts), `{{ lens }}`, `{{ kind }}` (params). Pervasive.
- Conditionals: `{% if lens == 'domain' %}`, `{% elif kind == 'refine' %}`, `{% else %}` — used to select prose sections and, in `core/workflow`, entire `<workflow>` blocks.
- Includes: `{% include '_os/interpreter.njk' %}`, `{% include 'workflows/lean/handoff/_loader.njk' %}`, and a dynamic include (`{% set x = '...presets/' + lens + '.njk' %}{% include x %}`).
- Inheritance: zero uses of `extends` or `block` anywhere in the corpus.

Nunjucks was chosen for its inheritance; the corpus never uses it. The real requirements are substitution, selection on params, and shared fragments. This shrinks the language design problem considerably.

### The variant problem

The same concept — one loop, several shapes — exists as two unrelated mechanisms:

- Engine routines: `workflows/okf/compiler/` is `{name: 'okf', routine: 'compiler'}` — a whole directory tree per variant.
- Template conditionals: `core/workflow` carries `{% if kind == 'create' %}<workflow>…{% elif kind == 'refine' %}<workflow>…{% else %}guidance{% endif %}` — whole flows selected by an undeclared param.

Both are in production. Neither can see the other.

### The params problem

Params are prose discipline. `lean/code` teaches its agent: "Load one-test with `params: { kind: 'deterministic' | 'eval' }`". `okf/distill` references `{{ lens }}` in its charter with no declaration anywhere. The engine's `params` field is `record(string, unknown)` — anything passes, nothing is discovered. The failure mode is silent: Nunjucks renders a missing param as an empty string. A flight that forgets `lens` flies a charter with holes in it and nobody fails loudly.

### The discard rule

The spec says a non-inline step's body is discarded at execution time — the body in the XML flow is dead weight, the real instruction lives in `steps/<name>.njk`. The rule exists because the XML source conflates two documents: the flow skeleton and the step pages. Any redesign that gives the body one live meaning removes the rule.

### The cmds and probes indirection

`core/eval`'s evaluate step teaches its agent to call `leap({ cmds: { name: 'core', routine: 'eval', step: 'evaluate' } })` — a leap inside a leap, a third file (`cmds.toml`) opened to learn three command lines. Probes are a flat `name: request` map in `probes.yaml`, discovered only by `core/eval`'s validate step, never checked, never versioned with the steps they test.

## Requirements

1. The rendered prompt stays markdown-and-markers; LLMs read it without training. The source form is free to change; the render is the product.
2. Just-in-time delivery survives: dynamic step bodies never ship in the charter render.
3. One file per loop. Seeing a whole step — body, commands, tests — requires no other file.
4. Steps are named and addressable; a step is searchable by its body, and runnable alone.
5. Params are declared. The engine validates them, the charter render states them, and a missing param fails loudly.
6. Tests are first-class: inline in the file, discovered mechanically, flown by the existing eval loop.
7. The grammar is a closed, small keyword set over open-vocabulary prose sections. LLM authors learn it once.
8. A real parser with positions: diagnostics, hover-render, outline, and a graph projection for the future visual designer.
9. The render matrix (every enum param combination) compiles and renders clean before anything flies.
10. Error messages are the product: every failure names the file, the line, the actor, and the fix.

## Design Principles

### One form

The source grammar and the rendered prompt are the same shape. Hover shows exactly what the agent receives. The author never translates between an authoring form and a delivery form. This preserves the current system's best property — `leap` delivers the body verbatim — while changing the shape of the body itself.

### Two phases, one grammar

Compile-time truth (params, known before the flight) and runtime truth (world state, discovered during the flight) are different phases, but the grammar gives them one shape: `when`. A compile-time `when` selects on a declared param's value and is statically verified. A runtime `condition` selects on a charter-language guard and has no evaluator, exactly as the control grammar spec demands. The failure modes differ in kind: a compile-time miss is a compiler error; a runtime miss is the agent's judgment.

### Prose is markdown

Instruction bodies are markdown. XML markers (`<objective>`, `<frame>`, `<commands>`) survive as prose inside bodies — the corpus convention, and LLM-readable. The grammar does not own them; it carries them. Substitution (`{{ okf }}`) applies to prose outside code fences; fenced blocks are verbatim.

### Tiny closed grammar, open sections

Keywords: `workflow, description, kind, param, flow, step, cycle, condition, when, default, else, probe, include, from, cmds, inline, halt, order, each, until, carry, resume, limit, overflow, request, expect, fixture, required`. Everything else — `identity`, `forbidden`, `mission`, `tone`, `engine`, any future section — is an open-vocabulary prose block with the same shape as the closed ones. Learning the grammar is learning twenty-eight words and one block shape.

### Locality

A step's body, its commands, and its probes sit inside or beside the step's block. Nothing about a step requires opening another file to understand.

## The Grammar

### File shape

One file per loop, named for its address. The file at `workflows/okf/compiler.qtm`:

```text
workflow okf/compiler {
  description "Compiles one record folder into the wiki."

  identity { …markdown prose… }
  forbidden { - Never … }
  mission { … }

  param lens (domain | concept) required "…"

  flow { …the control grammar… }

  probe clean-compile { … }
}
```

The declaration must match the file's path, Rust-style: rename the file, the lint names the mismatch. The loop's leap address is unchanged from today: `leap({ name: 'okf', routine: 'compiler' })` — the engine already resolves `workflows/okf/compiler` and already ranks `.qtm` above `.md` and `.njk` in `entries.ts`.

Sections appear in any order after the headers; the compiler preserves declared order in the render. `description` and `kind` (`agent` | `inline`) are fields, not frontmatter; frontmatter dies with the split files.

### The flow construct

The block that holds `step`, `cycle`, and `condition` is named `flow`.

| Candidate | Verdict                                                                             |
| --------- | ----------------------------------------------------------------------------------- |
| `control` | Rejected — user dislikes; also describes the writer, not the thing                  |
| `flight`  | Rejected — collides with `core/eval`'s flights (a flight is an eval session)        |
| `route`   | Rejected — `route` is a step name in okf/compiler and okf/distill                   |
| `plan`    | Rejected — `plan` is a step name in lean/code                                       |
| `arc`     | Rejected — evolution arcs are curator state, a different concept                    |
| `flow`    | Chosen — the corpus's own word ("the flow that holds", "Path flown"), no collisions |

Renaming also fixes a latent naming bug: today the flow block is tagged `<workflow>` inside a workflow's charter. The file is the workflow; the block is its flow. A file may carry one default flow plus optional named flows (`flow refactor { … }`), reachable as routines — the directory-per-routine mechanism and the `{% if kind %}` mechanism collapse into one.

### Steps

```text
step classify {
  order 1
  inline
  Commission `okf/classify on <folder>` with only the record folder path.
}

step compile {
  order 2
  Project the classification, then spawn the specialists. …
}
```

The `inline` keyword is the delivery channel, and it is the only difference:

- `inline` present: the body ships in the charter render. No separate load. For trivial, gamification-insensitive instructions.
- `inline` absent: the body is hidden from the charter and delivered at the step's leap. Just-in-time. For sensitive, long, or easily-gamed instructions.

The discard rule dies. A body always has exactly one live meaning: it is the step's instruction, and the keyword picks the channel. The inline/dynamic decision keeps the pedagogy `core/workflow` already teaches — gamification sensitivity — and gains a mechanical guardrail: the compiler warns when an inline body exceeds a configurable line count, because inline bodies leak future steps into the charter.

Long or sensitive bodies can stay out of the flow file without resurrecting the directory scatter:

```text
step index {
  order 6
  from "steps/index.qtm"
}
```

`from` is the exception, not the default. It exists because single-file moves the just-in-time hiding invariant from the filesystem to the compiler: today the charter file physically excludes future step bodies; in one file, the render must project them out. An agent that reads the raw file can always peek — that was true yesterday too (it could read `steps/*.md`), and the cockpit's "never peek" rule exists for exactly that reason. But `from` gives the author a pressure valve for the most gameable bodies. Trade-off stated, lever provided.

### Cycles and conditions

Cycles carry their levers as fields, the shape the liked exploration already had:

```text
cycle settle {
  order 4
  until "every changed page passes lint with empty findings — the linter owns closure"
  carry "per changed page: its lint session, standing findings, owning distiller session, and Index Delta"
  resume "at route — process only pages with standing findings; recheck resumes their existing lint sessions"
  limit 3
  overflow "mark any remaining failing page halted …"
  …children…
}
```

`each` is one more field. The no-nesting rule (cycle never inside cycle) is unchanged and compiler-enforced.

Conditions keep the spec's two forms, distinguished at a glance — a quoted guard after the keyword selects the guarding form; a bare keyword promises `when` + `default` children:

```text
condition "any page has standing findings from the prior round" {
  order 1
  …children…
}

condition {
  order 2
  when "first round" { step check { order 1, inline, … } }
  default            { step recheck { order 1, inline, … } }
}
```

One inline-field shorthand (`order 1, inline, …` fields comma-separated on one line) is allowed because most cycle children are small; the block form remains equivalent.

### Params and facts

```text
param lens (domain | concept) required "The distillation lens; scopes the charter and the write targets."
param kind (create | refine) required "The authoring mode of core/workflow."
```

- Enum values in parens; `required` opts in; a trailing string is the charter-language description.
- Free-form params (`param folder string`) pass through unvalidated — for future hooks; the corpus has no use today, so they are supported but not matrix-checked.
- Facts (`{{ okf }}`, `{{ adrs }}`) need no declaration; the compiler knows them.

What the declaration buys:

| Capability      | Mechanism                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| Leap validation | missing required param → `not_found`-style loud error listing accepted values                         |
| Charter render  | the agent sees a params line: what this loop accepts, what the values mean                            |
| Search          | `loops` results can state a loop's params                                                             |
| LSP             | completion on values, hover on the param                                                              |
| Render matrix   | every enum combination must compile and render — the silent-empty failure class becomes a build error |

Referencing rules, the small type system: substitution `{{ lens }}` is valid for required params, facts, and inside a `when` block that guarantees the param. An optional param referenced bare is a compile error, not an empty string. The message says which of the two fixes applies.

### Compile-time selection

```text
when kind = create {
  flow { … }
}
when kind = refine {
  flow { … }
}
else {
  This loop flies two modes. Re-leap with params: { kind: 'create' } or { kind: 'refine' }.
}
```

`when` blocks select prose sections, whole flows, or single sections inside `identity`. The compiler verifies what Nunjucks could not:

- Every referenced value is in the param's enum.
- Values across `when` blocks over one param are distinct (branches are exclusive by construction).
- Either the blocks cover the enum exhaustively or an `else` exists.

The dynamic-include pattern from `lean/handoff` presets becomes the same rule: `include lens` under `presets/` resolves per value; every enum value must resolve or the author declares the fallback in `else`.

### Commands

```text
step net-state {
  order 4
  cmds {
    lint = "python3 _cmds/mechanical.py --wiki {{ okf }} --changed"
  }
  Read the page and run the mechanical linter on it. …
}
```

`cmds` blocks live inside the step that uses them and render with the step's leap — one prompt, body plus its commands. The leap-inside-a-leap (`leap({ cmds: … })` taught in prose) and the separate `cmds.toml` both disappear. Scripts stay as sibling files under `_cmds/`; the compiler checks existence. Substitution is `{{ okf }}` everywhere — the `{okf}` single-brace form in today's args dies with the toml.

Hooks are a declared seam, not a design: a `cmds` entry is a named string today; a future lifecycle form (`before`/`after` a step, on overflow) extends the same block. Remote agents are the same shape at the flow level — commissioning prose (`okf/distill on <folder> lens: domain`) is already structured enough to parse, and a future `call` construct can formalize it without disturbing the grammar around it.

### Probes

```text
probe clean-compile {
  request "compile the record folder docs/261210-01-control-grammer into the wiki"
  expect "the report names the record folder compiled"
  expect "the log gains one entry"
}

probe removed-ledger {
  request "compile the record folder 261218-04 with removed.md present"
  fixture "fixtures/removed-ledger"
  expect "removed.md is deleted after routing"
}
```

Rust-style: the test lives next to the code it tests. `request` is the prompt the flight receives, verbatim, unchanged — the eval loop's rule. `expect` lines are charter-language checkable statements, answered from the record after the flight lands. No expression evaluator, ever: the same discipline as guards, with the eval reader as the authority. `fixture` names a folder beside the workflow; the eval harness materializes it into the flight's workspace before launch — the one genuinely new engine behavior the testing story requires.

## The Testing Story

The pipeline maps onto cargo's, and every layer is enabled by the language having a parser:

| Layer | Analogy       | What runs                                                            | Cost                                  |
| ----- | ------------- | -------------------------------------------------------------------- | ------------------------------------- |
| check | `cargo check` | parse; all diagnostics; flow validity                                | free, mechanical                      |
| build | `cargo build` | render the matrix: charter + every step under every enum combination | cheap, mechanical                     |
| test  | `cargo test`  | fly each probe via `core/eval`; report cost and expectations         | expensive, one paid session per probe |

Today none of these layers exists mechanically. A typo'd guard ships silently. A missing param renders as holes. Probes are a flat map no tool checks. The language is what makes the loop testable — the argument for a DSL over "just templates": the artifact gains a check/build/test pipeline while the runtime stays evaluator-free.

`core/eval` keeps its shape. Its validate step's `leap({ probes: { name, routine } })` lists probes from the parsed file instead of `probes.yaml` — same tool, same output shape (`probe: request` lines), so the eval charter's flow does not change. The fly step gains the fixture materialization before launch; the flight still never sees its probes or its record. The report step answers each `expect` from the ledger, marking it met, unmet, or unobservable — the reader never judges quality, only record-grounded fact.

## The Compiler and Its Messages

### Pipeline

Parse → resolve (params, includes, `from`) → check (diagnostics) → render (charter projection, step pages, cmds) → matrix. The compiler is a library; `leap` calls it at render time with the caller's params, so just-in-time delivery and parametrized rendering are unchanged from today's architecture. Only the input changes: a parsed document instead of a directory of templates.

### Charter projection

The charter render is the file minus: the `workflow` wrapper line, `description`/`kind` fields (search metadata), `param` blocks (replaced by one rendered params line), probes, and the bodies of non-inline steps. Inline bodies stay. The render is exactly what the agent flies; the hover is exactly the render.

### Diagnostics catalog

Messages follow the house voice the corpus already uses (`Delegation failed: missing or invalid Index Delta.`): name the actor, state the failure, give the fix, fail loud.

| Code | Condition                           | Message                                                                                                                        |
| ---- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| E01  | unknown reference in `{{ }}`        | `step 'compile' references '{{ folder }}' — not a declared param or engine fact (okf, adrs). Declare it or fix the reference.` |
| E02  | required param missing at leap      | `leap okf/distill without 'lens' — required. Values: domain, concept.`                                                         |
| E03  | duplicate step name                 | `step 'compile' declared twice: 12:1 and 58:1. Step names are leap keys — duplicates hijack the lookup.`                       |
| E04  | cycle nested in cycle               | `cycle 'hold' inside cycle 'ground' at 44:3 — cycles must not nest. Split the repetition or guard it.`                         |
| E05  | order gap                           | `orders 1, 2, 4 in flow 'default' — gap before 4. Renumber or add the missing step.`                                           |
| E06  | selecting condition without default | `condition at 34:3 has 'when' branches and no 'default'. Add one, or use the guarding form.`                                   |
| E07  | when value outside enum             | `when lens = 'draft' at 9:1 — 'lens' accepts domain, concept.`                                                                 |
| E08  | duplicate when value                | `when lens = domain at 10:1 and 15:1 — same value twice; the second never fires.`                                              |
| E09  | include not found                   | `include _os/interpreter — no such partial under any root (project, global, bundle).`                                          |
| E10  | `from` file missing                 | `step 'index' from 'steps/index.qtm' — the file does not exist beside the workflow.`                                           |
| E11  | path mismatch                       | `file workflows/okf/compiler.qtm declares 'okf/distill' — path and declaration must match.`                                    |
| E12  | empty dynamic body                  | `step 'aggregate' has no body and no 'from' — it renders empty at its leap.`                                                   |
| W01  | oversized inline body               | `step 'index' is inline with 38 lines — inline ships in the charter; consider making it dynamic.`                              |
| W02  | bare optional substitution          | `'{{ lens }}' at 27:9 — 'lens' is optional; reference it inside a when block or make it required.`                             |
| W03  | probe without expects               | `probe 'clean-compile' has no expectations — the report can measure cost but not correctness.`                                 |

Every diagnostic carries file:line:column. The `did you mean` behavior leap already implements (Levenshtein nearest) extends to param names and step names — E01 and E03 suggest the nearest declared name.

## Tooling Contracts

### The language server

| Capability             | Contract                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| hover on a step name   | renders that step's prompt — the exact text the agent receives at its leap, facts substituted — plus position ("step 2 of 9, dynamic, no params") |
| hover on `{{ param }}` | the param's declaration and values                                                                                                                |
| go-to-definition       | on `include`, `from`, and step names referenced in commissioning prose                                                                            |
| documentSymbol         | the outline: sections + flow tree — the editor outline is the workflow map                                                                        |
| completion             | section names, control keywords, param values                                                                                                     |
| diagnostics            | the catalog above, on keystroke                                                                                                                   |

The hover is the DX fix: making sense of a step stops meaning opening a file, because the step's rendered prompt is one hover away, and it is identical to what flies.

### Search and the standalone step

With a parser, `loops` indexes more than frontmatter-carrying charters: every step body and every probe joins the BM25 index, results carrying their full leap keys (`{ name, routine, step }`). A step becomes findable by what it does. Running it alone already works — `leap({ name, routine, step })` renders the step page without the charter; the stateless engine cannot know whether the charter was leapt first, so self-containedness stays an authoring rule (the corpus already teaches it: step pages carry `frame` and `objective`). For humans, the hover digest (mission one-liner + step body) covers the context gap without touching the engine's contract.

### The visual designer

The flow is a reducible graph by construction:

- Nodes: steps, `when`/`default` branches, cycle bodies.
- Edges: `order` (sequence), guard text (branch label), `each`/`until`/`limit` (cycle annotations), `resume` (back-edge).

The grammar's existing constraints are exactly the drawability invariants: no nested cycles bounds the graph's depth; contiguous orders give a canonical horizontal reading; exactly-one-branch in the selecting form makes branch points unambiguous. A designer edits the graph and serializes back through the same AST; layout lives in a sidecar file, the source stays clean.

## The Worked Example

`examples/02-language-design/` carries `okf/compiler` end to end in the proposed format:

| Artifact                   | Shows                                                                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `compiler.qtm`             | all nine steps verbatim from the live corpus, one file, the settle cycle, both condition forms, inline and dynamic steps side by side, two probes |
| `rendered/charter.md`      | the prompt the agent receives at `leap({ name: 'okf', routine: 'compiler' })` — dynamic bodies projected out                                      |
| `rendered/step-compile.md` | the prompt delivered at the compile step's leap — just-in-time, facts substituted                                                                 |
| `testing.md`               | check, build (the matrix, with okf/distill's lens as the non-trivial case), and the two probe flights through `core/eval`                         |

## Migration

| Phase | Change                                                                                            | Engine cost                                                                                                                                                                           |
| ----- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0    | author inline-heavy loops (lean/pr shape) as `.qtm` today                                         | zero — Nunjucks passes brace grammar through untouched and `.qtm` already outranks `.md`/`.njk`; the wrapper and `description` lines ship in the render as noise until P1 strips them |
| P1    | parser in `leap`: step extraction from the file, param validation, probes and cmds from the parse | contained in `seek` + the render call                                                                                                                                                 |
| P2    | compiler: full diagnostics, render matrix, charter projection                                     | new module, engine calls it                                                                                                                                                           |
| P3    | language server                                                                                   | compiler as a library                                                                                                                                                                 |
| P4    | visual designer                                                                                   | graph projection over the AST                                                                                                                                                         |

Old formats coexist throughout; `entries.ts` extension ranking already prefers `.qtm`. The seed/installed split and the loopback workflow are untouched — the manifest stamps workflow files, whatever their format. Loops migrate one file at a time, oldest- or most-changed-first; there is no flag day.

## Rejected Alternatives

| Alternative                           | Why rejected                                                                                                                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| YAML or TOML workflows                | no selection mechanism, hostile to multi-line markdown bodies, indentation errors are the classic LLM authoring failure; the inheritance YAML was wanted for does not exist in the corpus |
| CUE                                   | already rejected in earlier studies — a language for plumbers, not prompt designers or their LLMs                                                                                         |
| Pure markdown with XML flow blocks    | the current `charter.md` shape; keeps the two-document conflation and the discard rule; nothing for a parser to hold                                                                      |
| Keep Nunjucks as-is                   | the corpus uses 3 of its features; the other 40 are uncheckable surface area; silent-empty params are unfixable without a declaration site                                                |
| Multi-file as default                 | re-creates the scatter and the cross-file drift; single-file with a `from` valve keeps the exit                                                                                           |
| A real expression language for guards | violates the spec's core stance — guards are checkable statements in charter language, the evaluator is the agent                                                                         |

## Risks and Open Questions

- The just-in-time hiding invariant moves from the filesystem to the compiler's charter projection. Peeking was always possible; the discipline (`never peek`) carries the load, and `from` externalizes the most gameable bodies. This is the central trade-off of single-file and it is accepted deliberately.
- Engine vocabulary is due an alignment pass — the corpus calls one address a loop, a workflow, and a routine in different documents. This study fixes the file's name (`workflow <path>`) and the flow block's name (`flow`); the leap API's `{ name, routine, step }` fields are untouched for compatibility and should be revisited once the format lands.
- Param defaults (`param lens = domain`) were cut — no corpus need. The render matrix makes them cheap to add later.
- Fixture materialization is new engine behavior in the eval flight path; the harness must own the workspace copy or the flight sees the repo as-is, which is today's behavior and today's bug.
- The compiler becomes load-bearing: a bug in the charter projection leaks future steps into charters. The projection needs its own probe — a check that no step body text appears in any charter render where the step is dynamic.
