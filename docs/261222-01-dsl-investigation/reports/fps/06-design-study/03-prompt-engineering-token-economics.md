# 03 — Prompt Engineering and Token Economics

The lens for this study: a workflow file is a budget, every construct is a line item, and a construct that buys nothing at delivery time is deleted. The current corpus is priced first, the explored `.qtm` forms are priced against it, and the grammar is then reconstructed from the ledger up. The worked example is `examples/03-prompt-engineering-token-economics/`: `okf/compiler` rewritten end to end, with the prompts it renders to and the way it is tested.

## The lens: six budgets, not one

"Token economics" is usually read as delivery tokens — the prompt text a session pays for. That is one budget of six, and pricing only that one produces the wrong grammar: it rewards compression that punishes the author, the maintainer, and the evaluator.

| Budget      | Who pays                              | When                          | Unit                                                                     |
| ----------- | ------------------------------------- | ----------------------------- | ------------------------------------------------------------------------ |
| Delivery    | The flying agent's session            | Every flight                  | Prompt tokens per charter, per step leap, per command fetch              |
| Fixed       | The flying agent's session            | Every flight, before any work | Cockpit reference (`inline.md`), tool descriptions                       |
| Author      | The workflow designer, usually an LLM | Every write and every edit    | Tokens to reason about the whole workflow before changing it             |
| Validation  | Any session that mis-leaps            | On a bad call                 | Dead charter renders, wasted sessions, re-leap round trips               |
| Search      | The agent dispatching work            | At loop and step lookup       | Ranking signal — what the engine can index and find                      |
| Maintenance | The human reviewing a change          | Every diff                    | Files opened per review, formats held in the head, cross-file drift risk |

A grammar construct is justified when it earns its keep in at least one budget without raising another. A construct is deleted when it appears in no budget — that is the discipline applied throughout.

## First principles

### Three consumers, one file

A workflow file has three consumers with different token economies.

| Consumer                                       | Reads                                | Needs                                                          |
| ---------------------------------------------- | ------------------------------------ | -------------------------------------------------------------- |
| The LLM author                                 | The whole file, at write time        | Named things, one locality, no hidden indirection              |
| The engine (`leap`, `loops`, `cmds`, `probes`) | Parsed structure, at call time       | Addressable entries, declared metadata, validation hooks       |
| The flying agent                               | Rendered fragments, at delivery time | Prose and delimiters it can execute — markdown and XML markers |

The current format serves the third consumer well and the first two badly. The fix is not a new delivery format; it is a separation the current format never makes: the author's form and the delivery form become two things, connected by a compiler.

### The engine renders; it never interprets

This is the load-bearing fact for every design decision after it. `leap` resolves a path, renders one template through Nunjucks with `{ okf, adrs }` facts plus caller params, strips frontmatter, and returns the body (`apps/loop/src/tools/loop/leap.ts`). `loops` ranks full file text with BM25 and indexes only files carrying frontmatter (`apps/loop/src/tools/loop/loops.ts`). Nothing in the engine parses `<workflow>`, evaluates guards, counts rounds, or enforces `inline`.

The control grammar is a protocol in prompt text. The flying agent reads the charter's skeleton and executes it; the engine delivers the pages it asks for, one at a time. Two consequences follow.

First, the grammar's form is a prompt-engineering decision, not a parsing decision. Whatever the DSL looks like, its compiled output is text an LLM executes, so the output side is optimized for LLM reliability and token cost — and the author side is free to be optimized for reasoning.

Second, everything the engine should enforce is currently prose. `okf/distill`'s lens check is an `{% if %}` branch that renders an instruction to reload with the right param. The no-cycle-in-nested-cycle rule is a sentence in the control grammar spec. Neither is checkable by anything except an attentive LLM. A parsed author form moves both from prose to parse time.

### Just-in-time is a delivery contract, not a parsing feature

The engine's unique selling point survives this design unchanged, because the JIT line does not move. The charter render carries the frame and the flow skeleton; a step's body reaches the session only on its own leap. The `inline` flag stops meaning "the body lives in the charter file" — in a one-file grammar every body lives in the file — and starts meaning "the body compiles into the charter render." Delivery placement is a compile decision, decoupled from author locality.

The contract in the worked example: `renders/charter.md` delivers the frame, the nine-node skeleton, and five inline bodies; `compile`, `reroute`, `index`, `curator`, `log`, and `report` appear as bare names and cost nothing until their leap.

### What one flight pays today

Measured on `okf/compiler`, in this repository, with `wc` (bytes and words; token estimates are words × 1.3, the usual English heuristic — grammar-heavy lines tokenize denser than prose, so byte deltas overstate token savings and both are reported).

| Surface                            | Today                                 | Notes                                          |
| ---------------------------------- | ------------------------------------- | ---------------------------------------------- |
| Cockpit reference                  | 4,042 bytes, 655 words                | `inline.md`, fixed, every flight, ≈ 850 tokens |
| Charter delivery                   | ≈ 2,900 bytes, ≈ 377 words            | `charter.njk` minus frontmatter                |
| Flow skeleton within the charter   | 2,330 bytes, 282 words                | Includes the five inline bodies                |
| Step leaps (all six dynamic steps) | 6,339 bytes, 967 words                | Paid only as flown, one leap each              |
| Full-flight prompt content         | ≈ 2,000 words ≈ 2,600 tokens          | Frame + skeleton + all step bodies             |
| Author surface                     | 9,296 bytes across 7 files, 176 lines | `charter.njk` + six step files                 |
| Probes                             | none                                  | `okf/compiler` has no tests today              |

The fixed budget dwarfs the per-flight skeleton savings available from any grammar change. The cockpit alone is roughly the size of the whole charter. The honest conclusion, and the one this study builds on: the delivery budget has little room to win; the other five budgets are where the grammar pays.

## The audit — today's constructs priced

### The scatter tax

Making sense of one step of `okf/compiler` today means opening `charter.njk` for the skeleton, `steps/compile.njk` for the body, and knowing that `cmds.toml` and `probes.yaml` would live beside the charter if they existed. Four locations, three formats (Nunjucks, TOML, YAML), two extension conventions (`.njk`, `.md`) — and `.qtm` already sits unused in the engine's extension priority list.

The tax lands in the author and maintenance budgets: an LLM designing a change must hold the cross-file map in its head while editing, and a reviewer must diff four files to see one step's full behavior. The inheritance Nunjucks was chosen for exists to compensate for this scatter — the file-per-step convention is what forced composition across files in the first place.

### Construct-by-construct ledger

Each row prices one construct of the current form. "Pays" names the budget where it earns its tokens.

| Construct                                                              | Cost                                  | Pays                                                                                   |
| ---------------------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------- |
| Step `name`                                                            | One identifier                        | Delivery (leap addressing), search, maintenance — the anchor of everything             |
| `order` attribute                                                      | ≈ 3 tokens per node, every node       | Nothing position does not — deleted                                                    |
| XML tags and quoted attributes                                         | ≈ 8–10 tokens per element line        | Delivery legibility, marginally; mostly habit — bought down in the render              |
| `inline="true"`                                                        | 3 tokens + a cockpit rule             | Delivery placement — kept as a bare flag, bought down in the render                    |
| `halt` reason                                                          | The reason text                       | Delivery (termination contract) — kept verbatim                                        |
| Cycle levers (`until`, `carry`, `resume`, `limit`, `overflow`, `each`) | The lever text                        | Delivery (repetition contract) — kept verbatim                                         |
| Condition guard-as-prose                                               | The guard text                        | Delivery (branch selection an LLM can check) — kept verbatim                           |
| `<forbidden>`, `<mission>` markers                                     | ≈ 4 tokens per pair                   | Delivery (delimiter semantics the cockpit already teaches) — standardized, not deleted |
| Frontmatter `description`                                              | One line                              | Search (BM25 `desc` weight 2.5) and `loops` output — kept as a field                   |
| Frontmatter `kind`                                                     | One line                              | Dispatch (`agent` vs `inline`) — kept as a field                                       |
| Nunjucks `{% if %}` in charters                                        | Template logic interleaved with prose | Variants — replaced by one `when` mechanism                                            |
| `{{ okf }}`, `{{ lens }}` interpolation                                | ≈ 3 tokens per use                    | Grounding (facts and params without hardcoding) — kept, syntax unchanged               |
| Template-side param validation prose                                   | A branch plus a re-leap instruction   | Validation — moved to declarations                                                     |
| File-per-step convention                                               | Six files here; navigation every time | Nothing — deleted by one-file locality                                                 |
| `probes.yaml`                                                          | A second format beside the charter    | Testing transport — inlined as `probe` blocks                                          |
| `cmds.toml` + `_cmds/`                                                 | A third format beside the charter     | Commands and the override chain — inlined as `cmds` blocks, override chain preserved   |
| `at`-form entry addressing                                             | Free                                  | Content fetching — untouched by this study                                             |

### Constructs that buy nothing at delivery

Three deletions carry the argument, and each is also a correctness win.

`order` — position already carries sequence. Explicit numbers are a copy of position that must be maintained by hand and drifts on every reorder; the spec's own failure-mode table lists "ordering drift" as the enemy while the attribute is the drift source. Deleted; the render numbers nodes positionally.

Per-workflow marker invention — `frame`, `objective`, `probes`, `commands`, `checklist` markers in the eval steps, `## identity` headings in `lean/code`, XML markers in `okf`. Each author reinvents a dialect the consumer re-parses per charter. The vocabulary is not deleted — it is centralized: the render contract fixes what markers the compiler emits, and the cockpit teaches one grammar, versioned with the engine.

Template-side validation — `okf/distill` renders a prose instruction to reload with a lens. An LLM must notice it, comply, and spend a round trip. Declaration-side validation rejects the leap before any charter is delivered and lists the accepted values. Same tokens, different failure budget: reliability instead of hope.

## Verdict on the explored forms

### The XML charter (`charter.njk`)

Delivery-proven, author-hostile. The tags are token-dense noise to write, the attributes bury the levers, and the skeleton cannot be reasoned about without the step files open beside it. Its one durable idea — marker pairs as regions — survives into the render contract.

### The markdown/XML hybrid (`lean/code`, `core/eval`)

Two dialects in one file. `## identity` headings plus a `<workflow>` XML island means the author holds two grammars and the consumer sees two delimiter conventions for the same frame. It demonstrates the real problem: structure and content share one representation. The hybrid is the clearest evidence that the split, not the syntax, is the design.

### The HCL-style exploration (`compiler.qtm`)

Reads better than both and solves the locality problem — every body in one file, named blocks instead of attributes, bare `inline` instead of `inline="true"`. The verdict's "reads better" is confirmed; the shortcomings are priced below.

| Shortcoming                    | Price paid today                                                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| No tests in the file           | The workflow's probes live in `probes.yaml`, or do not exist — `okf/compiler` has none                                                      |
| No param declarations          | `distill`'s validation prose has nowhere to go; `leap` stays blind to accepted params                                                       |
| No cmds surface                | Commands stay in sibling `cmds.toml`; the scatter survives for the step's most operational surface                                          |
| `order N` on every node        | Authoring noise on all twelve nodes, drift risk on every reorder                                                                            |
| Bodies as free prose in braces | Ambiguous against brace-bearing prose (the JSON flag examples in `reroute`) and fence-bearing bodies (`index`) — no stated rule resolves it |
| No render contract             | Author form and delivery form are coupled; neither can be tightened without regressing the other                                            |
| No flow construct              | Steps float beside frame blocks; no tree root for the designer, no region for hover, no keyword for the cockpit to teach                    |

## Reconstruction — the block grammar

### Design laws

- One workflow, one file. Locality is the whole point; every cross-file reference must justify itself against the scatter it reintroduces.
- Structure and content are different materials. Structure is block grammar — parsed, validated, addressed. Content is prose — interpolated and delivered verbatim. Neither leaks into the other.
- The render is the product. The author form optimizes for reasoning; the delivery form optimizes for LLM execution and token cost; a compiler stands between them.
- Every construct names the budget it pays in. A construct that cannot is deleted — the litmus test from the repo's own deterministic-systems discipline, applied to grammar.
- One mechanism per concept. One conditional (`when`) at every scope; one interpolation (`{{ var }}`); one test shape (`probe`).

### The grammar

```
file       := workflow
workflow   := "workflow" slug "{" meta* params? frame* variant* flow probes? "}"
meta       := "description" string | "kind" ("agent" | "inline")
params     := "params" "{" decl+ "}"
decl       := slug ":" value ("|" value)* ("=" value)?
frame      := ("identity" | "frame" | "forbidden" | "mission") "{" content "}"
variant    := "when" expr "{" frame+ flow? "}"
flow       := "flow" "{" node+ "}"
node       := step | cycle | condition
step       := "step" slug params? flag* "{" content cmds? "}"
flag       := "inline" | "halt" string
cycle      := "cycle" slug "{" lever* node+ "}"
lever      := ("each" | "until" | "carry" | "resume" | "overflow") string | "limit" integer
condition  := "condition" string? "{" ( node+ | branch+ ) "}"
branch     := "when" string "{" node+ "}" | "default" "{" node+ "}"
cmds       := "cmds" "{" entry+ "}"
entry      := slug "=" string | slug "=" "{" ("command" | "script" | "args")+ "}"
probes     := "probes" "{" probe+ "}"
probe      := "probe" slug "{" "request" string "expect" string? "}"
content    := raw indented prose, "{{ var }}" interpolation, nested "when" expr "{" content "}"
expr       := slug "==" value
```

The worked example's `charter.qtm` is this grammar exercised at full depth: eleven step blocks across nine flow positions, a cycle with five levers, both condition forms, probes with expectations.

### Structure and content are different materials

The thesis, stated once. A step's levers, flags, and position are structure — the engine and the tooling parse them, validate them, and address them. A step's body is content — the flying agent reads it as prose, and no tool should ever need to understand it. The current formats fail by putting both in one representation: XML tags wrap prose, Nunjucks branches interleave with sentences, headings sometimes mean sections and sometimes mean frame blocks.

The grammar splits them. Blocks are structure down to the content line; content is inert text from there to the closing brace. The `condition` header guard is structure (it selects a branch); the guard's text is content (an LLM checks it). The split is what makes the hover, the designer, the search index, and the language server cheap: they consume the structure and never parse the prose.

### The brace rule

HCL-style bodies with brace-bearing and fence-bearing prose need one explicit rule, and the exploration never stated it: a content block closes only at a line whose first non-space character is `}` at the block header's own indentation. Every body line must be indented deeper than its block header. Braces and fences inside prose are inert at any deeper indent.

Under this rule `reroute`'s `{ "target": "<slug>", ... }` line and `index`'s fenced markdown template are ordinary prose. The rule is also what a tree-sitter HCL-family grammar needs to round-trip the file — the language-server requirement is the second customer of the same rule.

### The render contract

The compiler's output shapes, fixed once and versioned with the cockpit:

| Shape                             | Form                                                                                                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `identity`                        | Leading bare prose, first position in the charter — no marker, the strongest slot in the prompt                                                                           |
| `forbidden`, `mission`, `frame`   | Marker pairs, in that order                                                                                                                                               |
| `flow`                            | One `<flow>` region: a nested list skeleton, numbered per scope, inline bodies under their node, `cycle` levers as labeled lines, `when` guards as indented branch labels |
| Inline steps                      | The body renders under the node line — body present means fly now, body absent means leap when due                                                                        |
| Dynamic steps                     | The bare node line; the body arrives on `leap({ name, routine, step })`                                                                                                   |
| `halt`                            | Annotated on the node line                                                                                                                                                |
| Probes, cmds, params, description | Compiled out of the charter; served by their own tool surfaces                                                                                                            |

The skeleton grammar the flying agent reads — and all the cockpit needs to teach for it:

```text
1 classify
   Commission `okf/classify on <folder>` ...
2 compile
4 settle cycle
   until: every changed page passes lint with empty findings — the linter owns closure
   when any page has standing findings from the prior round:
   1 route
      For each failing page, resume ...
   select:
   first round →
      1 check
   otherwise →
      1 recheck
```

Body present, fly it here; body absent, leap it. Indented nodes belong to their parent. Numbered order is per scope. The `when` label runs its children when the guard holds; `select` runs exactly one arrow. The cockpit's `<steps>`/`<conditions>`/`<cycles>` sections — three taught attribute dialects — collapse into those six sentences.

Hypothesis: the nested-list skeleton is at least as execution-reliable as the XML form for the flying agent, at a lower token cost. It is testable with the existing machinery — `core/eval` flying a probe set before and after the render change is exactly the experiment it exists for.

### Deletions, priced

Each deletion is a construct from the current form or the user's sketch that fails the litmus test.

| Deleted                                        | Replaced by                                  | Why it fails                                                                                                            |
| ---------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `order`                                        | Position                                     | A hand-maintained copy of position; drifts on reorder; buys nothing at delivery                                         |
| `blocks = []` and top-level named blocks       | In-file blocks; the file is the sharing unit | Indirection with no corpus consumer — no shared `forbidden` or `mission` exists across workflows today                  |
| `control = ${name}` reference                  | An inline `flow` block in the workflow       | Same indirection, same emptiness; one flow per workflow in every corpus instance                                        |
| Nunjucks `{% if %}` in bodies                  | `when` groups at workflow and content scope  | The only template logic the corpus uses is param-conditional selection; one mechanism covers both scopes                |
| `{% include %}`-style composition              | Param-conditional content in the file        | One corpus consumer (`lean/handoff` presets), served by `when` at lower reasoning cost                                  |
| Frontmatter                                    | `description` and `kind` fields              | The flat-key frontmatter parser (`meta`) degrades block scalars; fields are parsed structure with the same BM25 surface |
| XML tags in the author form                    | Block headers                                | Author-side noise; the render emits whatever delimiters the consumer needs                                              |
| `{okf}` single-brace substitution in cmds args | `{{ okf }}` everywhere                       | Two fact syntaxes for one concept; the renderer already holds the facts at cmds-resolve time                            |

### The flow construct's name

The construct holding `step`, `cycle`, and `condition` needs a keyword. Candidates, priced against the corpus:

| Candidate | Corpus collision                                               | Read                                                                                                    |
| --------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `control` | none                                                           | Mechanism word — describes how, not what; already disliked                                              |
| `flow`    | none                                                           | The artifact word — the workflow's flow; a designer renders it, a cockpit teaches it, an LLM guesses it |
| `route`   | `okf/compiler` step `route`, "resume at route"                 | collides with a live step name in the same workflow family                                              |
| `arc`     | OKF evolution arcs (`curator`'s table, "one arc per document") | collides with the knowledge-graph domain term                                                           |
| `plan`    | `lean/code` step `plan`                                        | collides with a live step name                                                                          |
| `run`     | cmds semantics                                                 | a verb doing noun work                                                                                  |
| `script`  | `_cmds/` scripts                                               | collides with the command-script surface                                                                |

Recommendation: `flow`. It is one token, guessable by an LLM author writing its first workflow, empty of collisions, and it names the thing the visual designer draws. The cockpit teaches the same word it reads in the render.

## The economics after

### `okf/compiler`, before and after

Measured on the worked example:

| Surface          | Today                                       | Proposed                                      | Delta                                                           |
| ---------------- | ------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------- |
| Author surface   | 7 files, 176 lines, 9,296 bytes             | 1 file, 217 lines, 10,298 bytes               | +1,002 bytes, of which ≈ 700 is the new probe set; 7 files → 1  |
| Charter delivery | ≈ 2,900 bytes, ≈ 377 words                  | ≈ 2,340 bytes, ≈ 366 words                    | −19% bytes, −5% words ≈ −5–10% tokens                           |
| Flow skeleton    | 2,330 bytes, 282 words                      | 1,779 bytes, 268 words                        | −24% bytes, concentrated in tag and attribute noise             |
| Step leaps       | identical bodies, verbatim                  | identical                                     | 0 — content was never the problem                               |
| Probes           | none                                        | 3, ≈ 60 words per probes render               | new capability                                                  |
| Fixed cockpit    | 655 words teaching three attribute dialects | Strictly less — six sentences of list grammar | unmeasured until the cockpit is rewritten; direction is certain |

The honest reading: delivery saves single-digit percent; authoring holds tokens flat while collapsing seven localities to one; validation, search, and testing gain capabilities that did not exist. The grammar's case does not rest on delivery tokens and should not be argued as if it did.

### The params dividend

`okf/distill` today validates its lens inside the template. The no-lens call renders a short charter whose entire content is an instruction to reload with a param — a dead delivery, an agent round trip, and correctness resting on the LLM noticing the instruction. With declared params, `leap` rejects the call before render and returns the accepted values, the same `not_found`-style channel the cockpit already teaches agents to respect.

`leap`'s param bag is a free-form `z.record` today — the engine forwards params it cannot check. Declarations give the engine the check without changing the tool contract. `loops` matches can then carry the param signature beside `about`, and the agent dispatching work sees what a loop accepts before committing a session to it. The `one-test` step's `kind` param moves the same way, one scope down: `params` inside the step block, validated on the step leap.

```qtm
workflow distill {
  description "Distills one record into domain or concept pages, by lens; repairs one page on a fix commission."

  params {
    lens: domain | concept
    mode: distill | fix = distill
  }

  when mode == fix {
    identity { ... }
    forbidden { ... }
    mission { ... }
    flow {
      step repair { inline ... }
      step output { }
    }
  }

  identity { ... }
  forbidden {
    - Never re-classify — the classification is provided; never read unrouted record documents.
    when lens == domain {
      - Never read outside the record handed to you, your root domain, and the knowledge graph index.
    }
  }
  flow { ... }
}
```

Variants are the one cross-cutting construct the corpus actually exercises, and they exist because commissions carry params — `okf/distill on <page path> mode: fix` is a dispatch, and splitting it into a second workflow would break the commissioning vocabulary. A matching `when` group shadows the default blocks it names; two matching groups naming the same block is a parse error.

### The testing dividend

Probes move from `probes.yaml` — a second format, a sibling file, absent from most workflows — into the file they test. The dividend is not the format; it is the coupling. A flow edit that invalidates a probe becomes a same-file review. A workflow without tests is visible in the same read as the workflow itself. The eval story is a first-class subject of this study and has its own section below.

## The surfaces the grammar buys

The grammar's structure layer is what makes four planned surfaces cheap. Each consumes parsed structure and never the prose.

### Hover-render

Hovering `step compile` in `flow` renders the prompt that step compiles to: the leap call, the frame already delivered, the body with facts interpolated. The worked example's `renders/hover-compile.md` is the artifact. Today the same question costs two file opens and a mental template render; the grammar makes it one index lookup plus one block compile — the same code path the engine runs at delivery, which is what makes the hover truthful by construction.

### The language server

HCL-family line-oriented grammar, one closing-brace rule, no prose parsing. Diagnostics fall out of the parse: cycle nested in cycle, a selecting `condition` carrying bare nodes, a guarding `condition` carrying `when`, a `when` referencing an undeclared param, a `halt` on a node inside a `default` branch with siblings after it. Tree-sitter grammars for HCL exist; the brace rule is the one extension they need. Completions: block keywords, declared param names, step names within the flow. "If possible — served by a language server" is the requirement this settles.

### The visual designer

The `flow` block is the tree the designer draws: steps as nodes, `cycle` as a bounded loop region with its levers as properties, `condition` as a branch, `when` groups as conditional subgraphs, `inline` and `halt` as node badges. Round-tripping is regular because the grammar is positional and indentation-scoped — the designer writes the same text an author would. The hover-render and the designer share the compile path: what the designer shows under a node is what the agent receives at leap.

### Step lookup

Today `loops` indexes only files with frontmatter, and step pages carry none — steps are invisible to search, and the run-one-step discipline (`step.md`: leap the charter, leap the step, run one step, stop) is the only path. With parsed steps, the engine emits a virtual entry per step — the `steps/` namespace preserved as addresses — with a derived search record: the step name, the workflow's `description`, the body's first line. `leap({ name, routine, step })` already addresses steps; only the index changes. The discipline stays, now cheaper to follow: `loops` finds the step, two leaps execute it with full frame context.

### Deferred: hooks and remote agents

Hooks — custom functions — already have their socket: the `cmds` block points at scripts, `_cmds/` stays the script home, and `{{ okf }}` interpolates engine facts into arguments. Future function-call forms would extend the expression layer, which is one mechanism (`{{ var }}`) today and stays minimal until a consumer exists. Remote agents ride the existing commissioning prose (`okf/distill on <folder> lens: domain` is already a remote dispatch in prose form); a transport-specific construct is deferred until there is a transport. Both are growth axes the structure layer can absorb; neither justifies grammar today.

## The testing story, first-class

The prior studies never priced `probes.yaml` or `core/eval`. The testing story has three parts and one gate.

### The probe block

```qtm
probe single-root {
  request "compile the record folder docs/261210-01-control-grammer"
  expect "one root domain page created or updated, one log entry, index refreshed, zero halted pages"
}
```

`request` is the flight's input, verbatim — the same contract `probes.yaml` carries today. `expect` is the one addition: a checkable statement the evaluator holds the flight's record against. Without it a probe is a benchmark — it measures what the flight cost, not what it produced. With it, the probe is a test. The price is ≈ 25 tokens per probe; the buyer is the `evaluate` step, which stops improvising quality judgment.

### The flight harness

`core/eval` flies the probe set unchanged: `validate` fetches the probes render, `fly` launches `flywheel` per probe with the request verbatim, `evaluate` reads the harness record, `report` emits the per-step metrics with a baseline note. The probes render extends the existing `name: request` line format with an indented `expect` line — the flight never sees either; the eval agent is forbidden from letting a flight see its probes.

Each probe is a full paid session — cockpit, charter, steps as flown. That price disciplines the set: one probe per distinct control shape in the flow (linear, cycle-bounded, condition-branched), not one per step. Three probes for `okf/compiler`'s three shapes.

### The loopback gate

The repository's working agreement already states the gate: loopback never runs before an eval, and an eval is sanctioned by a human. In-file probes make the gate operational — promotion of a live workflow to the seed requires a probe flight record for the changed workflow, the probe set is reviewed beside the flow it covers, and the eval report's baseline gives promotion a before/after in tokens and time. The full worked testing story, including the eval workflow's own `cmds` in the proposed format, is `examples/03-prompt-engineering-token-economics/testing.md`.

Scope note: `expect` lines are prose checkable by the evaluating agent, not machine assertions. Machine-checkable outcomes would need the harness to parse artifacts — a different study, and not pretended here.

## Migration

The file slot already exists: the engine's extension priority is `.qtm`, then `.md`, then `.njk` (`apps/loop/src/tools/loop/entries.ts`), and `seek` resolves the routine charter from the `charter` base name — so `workflows/okf/compiler/charter.qtm` occupies the same entry, the same `leap({ name: 'okf', routine: 'compiler' })` call, and the same roots precedence as `charter.njk` today. The migration is one workflow at a time, one render-path change:

- The engine's render path learns the `.qtm` case — parse, then render the compiled view through the existing Nunjucks body renderer for interpolation. `leap`, `loops`, `cmds`, `probes` keep their schemas and output shapes; the probes and cmds resolvers read parsed blocks instead of sibling files.
- Override chains are preserved: a repo's own `cmds.toml` still outranks the `.qtm`'s declared commands, because root precedence is unchanged.
- The cockpit rewrite lands with the first migrated workflow — the render contract and its teaching version together, never separately.
- Every migration is gated by a probe flight before and after: same probes, same workflow, records compared. The render change is a hypothesis until `core/eval` has flown it.

The repo's own discipline holds: the seed is the single truth, and no compiled intermediate is ever committed — the `.qtm` is both source and runtime, rendered per call, exactly as the `.njk` files are today.

## Open questions

- Cockpit token delta after the rewrite — the direction is certain, the number is not, and the number is the fixed budget every flight pays.
- Render reliability of the list skeleton versus XML — the hypothesis above, testable with the existing eval machinery on one migrated workflow.
- Whether `description` should also seed the probes render or the hover title — a small surface with two readers; decide when the hover ships.
- Probe fixtures: the worked example's requests name record folder slugs; real probe sets need folders cheap to compile and safe to mutate, or a fixtures convention under the workflow's directory.
- The `condition` header guard (quoted prose in the block header) versus a `guard` field inside — readability is equal, the header form is one line shorter, and the field form is more regular; unresolved, low stakes.

## The contract, checked

| Goal from the study brief                                    | Where this design answers it                                                                                              |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Consumer-indifferent form; designer-reasonable; LLM-authored | Author form and render form split; HCL-family blocks with named, positional, indentation-scoped structure                 |
| Just-in-time delivery                                        | Unchanged contract — skeleton at charter, bodies per leap; `inline` becomes a compile placement                           |
| DX: one step without opening files                           | One file; hover-render composes the step's prompt from the same compile path the engine runs                              |
| Visual designer                                              | The `flow` block is the tree; round-trip is textual; hover and designer share the compiler                                |
| Arbitrary XML markers                                        | Marker vocabulary centralized in the render contract, versioned with the cockpit                                          |
| Testing story first-class                                    | `probe` blocks with `expect`, `core/eval` as the harness, loopback as the gate                                            |
| The flow construct's name                                    | `flow` — priced against collisions; recommendation, not decree                                                            |
| Step lookup                                                  | Steps indexed as virtual entries with derived search records; the two-leap discipline retained and made cheap             |
| Params blindness                                             | `params` declarations at workflow and step scope; rejection at leap; signatures in `loops` matches                        |
| Rust-style inline tests                                      | Probes in the file, beside the flow they test                                                                             |
| Hooks and remote agents later                                | The `cmds` block is the hook socket; commissioning prose is the remote dispatch; grammar deferred until a consumer exists |

## References

- `docs/261210-01-control-grammer/01-spec.md` — the control grammar spec: step, cycle, condition, and their levers
- `.agents/quantm/workflows/` — the live corpus priced in the audit
- `apps/loop/src/tools/loop/` — `leap`, `loops`, `entries`, `schemas`, `kind`: the engine surface
- `apps/loop/src/core/` — the renderer, the BM25 ranker, the frontmatter parser
- `apps/loop/src/prompts/skills/qtm/references/step.md` — the run-one-step discipline
- `.agents/skills/qtm/references/inline.md` — the cockpit reference, the fixed per-flight budget
- `docs/261222-01-dsl-investigation/reports/fps/02-step-n-lookup/examples/01-compiler-design/compiler.qtm` — the HCL-style exploration this study builds on
- `examples/03-prompt-engineering-token-economics/` — the worked example this study ships
