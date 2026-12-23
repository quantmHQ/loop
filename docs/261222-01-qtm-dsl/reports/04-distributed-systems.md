---
title: 'the .qtm module language — a distributed-systems design'
description: 'The four charter flaws read as broken protocols; a flat-declaration module language with a compile-time/prompt-time plane split that moves every checkable failure from flight time to author time while preserving the blind flight'
---

# The `.qtm` module language — a distributed-systems design

## The problem, read as protocols

Every file boundary in the charter tree is a protocol. The current layout fails not because its files are many but because the protocols between them are implicit, untyped, and checked at the most expensive node: the flight. Money is spent before the break is found.

| Flaw                                                     | The protocol it breaks                                                          | Where the break surfaces                                                                         |
| -------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| control map in `charter.md`, prompts in `steps/*.md`     | the name-keyed edge between the `<workflow>` block and the step pages           | flight time — "missing instructions fail loudly rather than falling back" (control grammar spec) |
| conditional `{% include %}` with path concatenation      | the include edge: valid targets undeclared, the address computed at render time | flight time — a `not_found` after the session started                                            |
| one-charter-per-folder, `<workflow>` duplicated per mode | no linkage edge exists at all, so modes copy the map                            | author drift — copies diverge silently                                                           |
| `kind` and `params` undeclared at the boundary           | the launch contract between caller and workflow                                 | routing misuse, silent dead branches                                                             |

Two costs compound the placement. A failure found at flight time is paid in tokens and session time; the same failure found at author time is free. And a failure enforced only in prose — `lint.njk` checking step-name ↔ page match, cycle nesting, condition form — is enforced by prayer, because the checker is an LLM reading prose, not a parser reading structure.

The design premise: the separation that matters is at the output boundary, not the input boundary. The current tree enforces blind flight through authoring inconvenience — prompts must live in `steps/*.md` so the control plane can load them one at a time. That conflates what the author holds with what the flight sees. The `.qtm` language lets the author hold the map and the prompts together, and makes the compiler produce the split: the charter carries the map, the bodies become just-in-time pages, the flight sees one page per leap. Blindness is enforced by emission, not by inconvenience.

## The partition map

The system has six nodes. Each edge is a named protocol with a defined timing.

| Node             | Reads                                            | Writes                                                     | When               |
| ---------------- | ------------------------------------------------ | ---------------------------------------------------------- | ------------------ |
| author           | `.qtm` modules                                   | `.qtm` modules                                             | authoring          |
| compiler         | `.qtm` modules + leap params                     | charter prompt, JIT step pages, launch metadata, datafiles | launch (read-time) |
| router (qtm)     | launch metadata                                  | the leap call                                              | routing            |
| flight           | charter once, one JIT page per leap              | nothing                                                    | flight             |
| engine resolvers | `cmds.toml` / `probes.yaml` at the served path   | nothing                                                    | read-time          |
| eval             | module view (branch inventory), charter, ledgers | verdicts                                                   | post-flight        |

Ruled from the sources, kept as-is:

- Root precedence is per entry: project `.agents/quantm/workflows` → `~/.agents/quantm/workflows` → bundled `dist/prompts`; first root wins, no merge. The probes resolver already walks exactly this.
- Install copies the tree as-is; nothing is baked at install. The cmds design ruled the same for paths: read-time resolution self-heals, baked paths go stale. The compiler runs at leap, when the caller's params are known — that is why the compilation model takes `*.qtm module + leap params` as input.
- The flight stays blind. The charter is read whole and carries the whole `<workflow>` block — seeing step names is not peeking; peeking is loading a future step page before its turn. That output shape is preserved.
- Probes stay flight-invisible by format, not by politeness: emitted as non-scanned files beside the module, never compiled into charter, pages, or metadata.

The edge this design adds is the one the tree lacks today: the import edge between modules, and the declaration edge between the map and its prompts. Both are static, named, and resolved before launch.

## The module model

A module is a path, not a file. `workflows/lean/code.qtm` and `workflows/lean/code/` (all `*.qtm` under it) are the same module — one flat symbol table, built identically from either form. File boundaries inside a module are layout, not semantics.

Rules:

- A name collision anywhere in the module is a compile error. One name, one origin — the flat table is the LSP contract, and shadowing would break rename and go-to-definition.
- Both forms present in the same parent (`code.qtm` and `code/`) is a compile error. Ambiguity is a protocol violation; loud beats silent.
- A declared symbol may compose at multiple sites. One `step "ingest"` declaration, two references in the map; one JIT page, two visits in the ledger.
- Imports: `import { source = "../shared.qtm", symbols = [docs-only, escalate] }` — relative path, explicit symbol list, no re-export (importing a module gives its declared symbols, not what it imported). The import graph must be acyclic and closed under `workflows/`; escaping the tree is a compile error.

Choice: explicit symbol lists over star imports. A rename in the origin module then breaks importers loudly at compile time — the explicit list is what makes renames safe instead of silent.

The directory form additionally carries assets and datafile emissions (`_cmds/`, compiled `cmds.toml` / `probes.yaml`). The single-file form is declaration-only; a `cmd` entry naming a `filename` inside a single-file module is a compile error telling the author to use the directory form.

## The language

HCL supplies the shape: labeled blocks, attributes, heredoc prose. Every declaration is `kind "name" { ... }` or `kind name` (a bare reference in a composition). The control grammar keeps its construct names and levers — `step`, `cycle`, `condition`, `guard`, `until`, `each`, `carry`, `resume`, `limit`, `overflow`, `halt`, `inline` — and any of them can be declared outside the workflow body, at module level, and composed by reference.

### The two zones

A block has a lever zone and a prose zone. The lever zone is machine-parsed: attributes (`key = value`) and nested blocks. The prose zone is a heredoc (`prompt = <<EOT … EOT`) whose content is opaque bytes — never parsed, never substituted. There is no `${...}`, no `{% %}`, no operators anywhere in the language, so template injection is impossible by construction, not by discipline.

### Declarations

| Kind        | Name                        | Levers                                                                                                                                                       | Prose                             |
| ----------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- |
| `workflow`  | required, one per module    | `description`, `kind` (`inline` \| `agent`, default `agent` — matching `kind.ts`), `persona`, `objective`, `forbidden` (list), `blocks` (ordered references) | none; body is composition         |
| `step`      | required — the leap JIT key | `inline` (bool, default false), `halt` (string), `spawn` (module reference or param symbol), `cmd` (alias map)                                               | `prompt` heredoc, required        |
| `cycle`     | required — ledger identity  | `each`, `until`, `carry`, `resume` (charter-language strings), `limit` (positive integer), `overflow` (string)                                               | none; body is composition         |
| `condition` | optional                    | exactly one of: `guard` (charter language), `match` (param equality map), or `when`/`default` children                                                       | none; body is composition         |
| `param`     | required                    | `type` (`string` \| `enum` \| `number` \| `boolean`), `values` (enum), `default` xor `required`                                                              | none                              |
| `block`     | required                    | none                                                                                                                                                         | `text` heredoc                    |
| `probe`     | required                    | none                                                                                                                                                         | `request` (single line, required) |

A `condition` in the selecting form holds `when` children plus `default`; each `when` carries `guard` or `match`. `match` on the guarding form and `match` on a `when` are the same lever — the selecting-branch generalization of the model's `condition.match`.

`spawn` is a step lever whose value is a static module reference or a param symbol (the eval loop launches a runtime-named target). Its rendering — how the child launch is expressed to the flight — is the interpreter's, and is out of scope here by the given boundary. v1 passes no params to spawned children; a child with required params cannot be spawned (its compilation fails with the param named).

### Order is derived, not authored

Siblings in a composition are the sequence. The compiler numbers them 1..n within each container, exactly the shape the unified example carries (branch children numbered from 1 inside their branch). The authored `order` lever disappears; the emitted `<workflow>` keeps `order` attributes, so the eval frontier machine keeps parsing what it parses today. The failure mode "ordering drift / skipped work" is satisfied by construction rather than by a hand-maintained number.

### The example shape

```hcl
workflow "code-review" {
  description = "audit a diff against the charter's rules, one file at a time"
  kind        = "inline"
  persona     = "You are the code-review flywheel."
  objective   = "Confirm or refute every suspicion in the diff with quoted evidence."
  forbidden   = [
    "never review a file the diff does not name",
    "never let a finding pass without a quoted line",
  ]

  step "ingest"

  condition {
    when guard = "the diff only touches documentation" {
      step "lint-docs" {
        inline = true
        halt   = "documentation-only change verified; no code audit required"
      }
    }
    default { step "index-targets" }
  }

  cycle "audit-files" {
    each     = "every code file in the diff"
    until    = "a blocking defect is confirmed"
    carry    = "accumulated findings across files"
    limit    = 20
    overflow = "escalate remaining unreviewed files to human reviewer"

    step "inspect-file"
    condition guard = "the current file cannot be parsed or lacks required context" {
      step "escalate-unreadable" {
        inline = true
        halt   = "blocked on unreadable or ungrounded file"
      }
    }
    step "record-finding" { inline = true }
  }

  condition guard = "findings exist in the carry" {
    step "draft-remediation"
  }

  step "publish" { inline = true }
}

step "ingest" {
  prompt = <<EOT
gather the diff and target specification
EOT
}

step "lint-docs" {
  prompt = <<EOT
Run the markdown link checker on changed files and emit the report.
EOT
}
```

The full transliteration of the grammar's unified example, plus the mode-param variant, is in `04-distributed-systems-example/`.

## The two planes

The load-bearing rule of the language: compile-time resolution and prompt-time instructions are separate planes, and no construct crosses them.

| Plane        | Constructs                                                                        | Authority                           | Timing          |
| ------------ | --------------------------------------------------------------------------------- | ----------------------------------- | --------------- |
| compile-time | `import`, symbol references, `block`, `param`, `match`                            | the compiler — deterministic, total | author + launch |
| prompt-time  | `guard`, `until`, `each`, `carry`, `resume`, `limit`, `overflow`, `halt`, `spawn` | the flight LLM + the control plane  | flight          |

`match` is the one deterministic evaluation in the system, and it is deliberately minimal: a map of param names to literals, holding iff every key is present in the launch params with exactly equal value — after defaults are materialized. No boolean operators; conjunction is map membership. It runs in the compiler, before the flight exists.

Everything the flight judges stays checkable-statement prose, exactly as the grammar rules it: "Conditions in attributes are checkable statements in charter language, never expressions. There is no evaluator." The DSL does not add an evaluator; it adds a checker.

Choice: params select structure, never render prose. A `match` key must be a declared `param`; a param may never appear inside a heredoc — there is no mechanism by which it could. This kills the whole class of template-slot failures, and it has a systems consequence: step prose is param-invariant, so a step's JIT page is byte-identical across modes. Params choose which steps exist in a compilation, never what they say. Eval's paired-delta discipline — like-for-like comparison — inherits that for free.

## Static invariants

Each invariant names where the failure used to surface. Errors are compile-time and loud; warnings are compile-time and visible; nothing waits for the flight.

| #   | Invariant                                                                                              | Class   | Used to surface                                 |
| --- | ------------------------------------------------------------------------------------------------------ | ------- | ----------------------------------------------- |
| 1   | every referenced symbol resolves to a declaration                                                      | error   | flight time, "missing instructions fail loudly" |
| 2   | every symbol name unique in the module table                                                           | error   | leap serving the wrong page                     |
| 3   | single-file and directory module forms not both present                                                | error   | silent ambiguity                                |
| 4   | `cycle` never inside a `cycle`                                                                         | error   | prose lint, best effort                         |
| 5   | a `condition` carries exactly one selection mechanism                                                  | error   | prose lint ("never mix them")                   |
| 6   | every `match` key is a declared `param`                                                                | error   | silent dead branch, forever                     |
| 7   | required params present at launch                                                                      | error   | misuse discovered mid-flight                    |
| 8   | every declared `param` is consumed by some `match`                                                     | warning | interface lie                                   |
| 9   | every declared `step` composes somewhere                                                               | warning | dead prompt                                     |
| 10  | every `step` carries a `prompt`                                                                        | error   | flight time, missing page                       |
| 11  | `limit` a positive integer; `overflow` only with `limit`; `until` optional only when `each` is present | error   | charter prose rules                             |
| 12  | `cmd` filenames exist in the module's `_cmds/`                                                         | error   | resolver warning at flight time                 |
| 13  | `probe` request single-line                                                                            | error   | corrupted flattened return                      |
| 14  | import targets resolve, symbols exist, no collisions, graph acyclic                                    | error   | render-time include failure                     |
| 15  | `spawn` targets resolve (static targets at compile; param-ref targets per compilation)                 | error   | flight `not_found`                              |

The runtime backstops stay. The cmds resolver still warns and never drops when a served tree has drifted; the compiler's error is the author-time guarantee, the resolver's warning is the deployed-tree backstop. Two checkpoints, different nodes, different times — defense in depth, not redundancy.

## The compiled surface

The compiler emits the three artifacts the model names, plus the datafile surfaces the engine already walks.

Charter prompt — persona, `<forbidden>`, objective, blocks each wrapped in delimiter tags, then the `<workflow>` block: the specialized control map, XML-shaped, with derived orders, inline step bodies inline, and non-matching `match` branches pruned. The flight reads the specialized map, never the mode knobs: the compiler resolves, the flight sees consequences.

JIT step prompts — one page per `inline = false` step, keyed by step name, content the step's `prompt` wrapped in delimiter tags. The page protocol is unchanged; `leap` renders any step on demand.

Launch metadata — `{ module, kind, description, params }` with typed params, the MCP-facing contract. The router stops guessing what a workflow accepts; the leap schema's `params` gains a per-module declaration to validate against.

Datafile emissions — `cmd` maps compile to `cmds.toml` and `probe` declarations to `probes.yaml` at the served path, byte-compatible with the resolvers' walk (`workflows/{name}/{routine}/cmds.toml`; toml outranks yaml). Boundary decision, stated plainly: the model names three outputs; this adds the datafile emissions because the module is the single authoring truth — the repo's own discipline, "the seed is the single truth; derived content is build output" — and because the step-name keying of `cmds.toml` tables is exactly the kind of implicit cross-file protocol that must be a symbol reference, checked where it is cheap. The alternative — leaving `cmds.toml` and `probes.yaml` as hand-authored siblings — preserves the three-output model but keeps an unchecked edge between `cmds` table keys and step declarations.

Protocol stability, node by node:

| Engine surface         | Today                                 | With `.qtm`                  | Change                                  |
| ---------------------- | ------------------------------------- | ---------------------------- | --------------------------------------- |
| leap step pages        | `steps/*.md` keyed by step name       | JIT pages keyed by step name | none — emission only                    |
| charter workflow block | XML, hand-numbered `order`            | XML, derived `order`         | shape unchanged                         |
| cmds resolver          | read-time, warn-never-drop            | same file, compiler-written  | none                                    |
| probes resolver        | flight-invisible by extension         | same                         | none                                    |
| `kind`                 | charter frontmatter                   | launch metadata              | origin moves, semantics unchanged       |
| leap `params`          | schema-typed, undeclared per workflow | declared per module          | new contract                            |
| eval `loopHash`        | charter + steps content hash          | module source hash           | hash input changes, mechanism unchanged |

Two views, one writer. The module view — all declarations, all modes — serves the LSP, the branch inventory, and probe coverage matrices. The launch view — the specialized map — is what the flight reads. The compiler is the only edge between them, which is what makes eval's coverage keying possible: probes address the module view (`4.overflow`), flights see the launch view, and neither confuses the other.

## Failure modes moved or killed

The report's claim in one table: every checkable failure either moves earlier or becomes impossible. Nothing that the flight legitimately judges — guard truth, closure, each-membership — moves at all.

| Failure mode today                    | Discovery site                | Mechanism in `.qtm`                            | Discovery site now |
| ------------------------------------- | ----------------------------- | ---------------------------------------------- | ------------------ |
| step named in the map, page missing   | flight (tokens spent)         | invariant 1, 10                                | compile            |
| computed include target               | render time                   | imports are static paths; no expressions exist | compile            |
| `<workflow>` duplicated per mode      | author drift                  | one workflow + `match` branches                | impossible         |
| `kind`/`params` undeclared            | routing misuse                | launch metadata + typed params                 | compile + launch   |
| cycle nested in cycle                 | prose lint                    | invariant 4                                    | compile            |
| condition form confusion              | prose lint                    | invariant 5                                    | compile            |
| `match` key typo                      | silent dead branch            | invariant 6                                    | compile            |
| order renumbering drift               | flight ledger                 | positional composition, derived orders         | impossible         |
| cmds table keyed to unknown step      | never — table never served    | `cmd` is a step-scoped declaration             | compile            |
| multi-line probe request              | flattened return corrupted    | invariant 13                                   | compile            |
| chatty charter body discarded by rule | author confusion, wasted body | one `prompt`, one destination                  | impossible         |
| prose drifting with params            | template injection            | params select structure, never render          | impossible         |
| spawn target missing                  | flight `not_found`            | invariant 15                                   | compile            |

## What the design refuses

Refusal is the design. Each convenience rejected here is a coupling prevented.

- Param-to-prose injection. Prose is param-invariant; modes that need different words are different branches with different steps, and the difference is visible in the map.
- Computed addresses. Every edge — reference, import, spawn, cmd filename — is a literal or a declared symbol, resolved before the flight exists.
- An expression evaluator. `match` is literal equality; nothing else computes. The grammar's "there is no evaluator" survives the compilation boundary.
- Silent defaults. Missing is loud, at the cheapest node that can see it.
- Re-declaration and shadowing. One name, one origin, renames safe, importers broken loudly.
- The runtime. No execution semantics are defined or implied; the LLM remains the state machine, the control plane remains the scheduler, and this language remains a compiler input.

## Open edges

- Spawn param-passing. A `with` map for spawned children is plausible but unsourced; the eval loop's spawn carries a target and a request, nothing else. Not designed.
- Adopter override moves up one level. Today a repo edits the installed `probes.yaml` and the next eval flies theirs. With `.qtm`, the project root shadows the bundle with source modules and the engine compiles at leap. The ship/modify contract holds; the edited artifact changes. Needs dogfooding.
- Compiled-artifact materialization. Ephemeral per session or cached by `(module hash, params hash)` — compiler internals, out of scope by the given boundary.
- Eval-side follow-ups. `loopHash` keys on module source; probe `covers:` addresses should key the module view, not the specialized map. Both are eval changes, noted here so they are not surprises.
- Heredoc delimiters and attribute syntax are illustrative, not ruled. The invariants they serve — prose opaque, levers parsed, one flat table — are the design; the surface syntax is a proposal.

## References

- `docs/261210-01-control-grammer/01-spec.md` — construct names, levers, no-evaluator rule, the unified example
- `docs/261215-02-cmds-tools-dir/` — read-time resolution, warn-never-drop, engine-held facts vs hints, install-copies-as-is, root precedence
- `docs/261214-02-loop-eval/` — leap `{name, routine, step, params}` shape, `leap({probes})` resolver, flight-invisibility by format, frontier machine, blind-flight contract, `kind` semantics
- Worked example: `04-distributed-systems-example/`
