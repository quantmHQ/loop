---
title: 'qtm DSL — the design from a distributed systems lens'
description: 'The charter, steps, cmds, and probes file boundaries read as protocols: six named failure modes, and a flat-declaration language that checks every join at compile time while keeping the leap round-trip load-bearing'
---

# qtm DSL — the design from a distributed systems lens

## The lens

A workflow is a distributed system. The charter is the control plane, the step pages are the data plane, the flight is the client, and every file boundary between them is a protocol. A protocol earns its keep by declaring its contract; today's authoring surface declares almost none. The joins are untyped string keys, resolved late, failing at the worst possible time — mid-flight, after spend.

The design principle carried through this report: convenience that hides a round-trip is a lie. The engine's core mechanism — one leap per step, instructions loaded just in time — is the product, not overhead. The language below never removes that round-trip. It makes both endpoints of it checkable at compile time, before any money is spent.

Boundary: `qtm` is a prompt compiler, not a deterministic execution engine. The DSL declares what to emit; the runtime is a harness; the LLM is the state machine.

## The problems

Each problem is named from the sources, not invented. Each has a recorded or derivable failure mode.

### P1 — The charter–steps join has no schema

`charter.md` carries the routing table (`<workflow>`), `steps/*.md` carry the payloads, and `step.name` is the foreign key between them. Nothing checks the join. A missing instruction page fails loudly at flight time — the grammar's own rule ("Missing instructions fail loudly rather than falling back to the body"), which is the right runtime behavior arrived at the wrong time: mid-flight, after spend, when it was decidable for free at authoring time.

Name drift is silent: rename a step in the charter and the orphaned page never surfaces. The recorded `cmds` failure is the same class in a sibling protocol — a table bound to step `mechanical`, a step that did not exist, caught only in review and rebound to `net-state` (cmds tables changelog). Reader cost is paid on every open: understanding one workflow requires a two-file join.

The discarded body compounds it. Under the grammar's default, the `<step>` body is documentation that looks like an instruction — an apparent fallback that the runtime discards by rule. That is a protocol lying about its own behavior.

### P2 — Dynamic includes are an undeclared routing table

`{% include 'presets/' + name + '.njk' %}` constructs a target client-side. The valid target set exists on disk, but nothing declares it, so resolution happens at render time and a miss fails late — or renders empty and fails never. No symbol exists to hover, no edge exists for a GUI to draw, and no rename exists to keep the charter and the preset in step.

The eval design depends on the branch inventory parsed from the workflow block (design run 3, §1). Include-computed branches are invisible to that inventory, so the coverage matrix quietly lies: a probe suite can show full coverage of a workflow whose real branch set is larger.

### P3 — Mode forks replicate state without a primary

Multi-mode workflows duplicate `<workflow>` blocks across `{% if %}` and `{% elif %}` branches. Two state machines in one file drift independently — a rename in one branch misses the other, and nothing diffs the pair.

There is no per-variant identity. The eval comparability key hashes the routine's files (design run 2, §2); a refine to either mode re-hashes the file and invalidates the other mode's history — the history cannot attribute a delta to a mode. Launch metadata cannot vary by mode because mode is a template branch, not a declared dimension.

### P4 — The caller boundary is untyped

`leap` passes `params` into the workflow with no declared contract. The workflow consumes them inside template prose. A wrong key renders empty; a wrong enum value falls through to the else branch; nothing fails anywhere. These are silent partial failures — the system does not error, it computes the wrong thing.

`kind` (`inline` / `agent`) is frontmatter, not boundary data. Callers need it before launch — the eval design must know and override it for its children (design run 1, §6 risk 2) — a fact that lives outside any protocol the caller can read.

### P5 — Modules resolve per file, not per unit

Root precedence selects the first root holding each file: project charter over home `probes.yaml` is a legal mixed resolution, because `cmds.toml` and `probes.yaml` resolve by their own file walk (probes changelog: "The first root whose file parses to a map wins, no merge"). Design run 1 names the hazard directly: a project-refined loop silently flying bundled probes (§0.2).

The module is not an atomic fail unit. Its parts can come from different roots, and no invariant states they cannot.

### P6 — Isolation is a convention, not a boundary

The gamification defense — flights must not see probes or future step pages — is enforced by file mechanics: `probes.yaml` is invisible because `scan()` admits only `.qtm/.md/.njk`, `_`-prefixed paths are skipped. This is load-bearing and it works. But nothing in the authoring surface states the boundary, so a language that compiled everything into prompts would dissolve it silently, and no compile-time check would notice.

## The laws

The language is designed under four laws. Each is a constraint from the engine's stated purpose, not a preference.

- L1 — The leap round-trip is the product. JIT loading, one page per step on demand, is the mechanism that counters recency bias and instruction gamification. The language must never inline the future.
- L2 — The map is public; the payloads are not. The charter is read whole — the workflow block with its step names and guards is flight-visible by design. Peek is loading a future step page early (design run 1, §6 risk 5).
- L3 — No evaluator, anywhere. Guards are checkable statements in charter language, never expressions. At compile time the same rule holds: the compiler matches, it never computes.
- L4 — Compiled output is markdown, not a program. The DSL declares what to emit — charter prompt, JIT step prompts, launch metadata — and nothing about how the harness schedules it.

## The language

### Module

A module is a path in the workflows tree, addressed exactly as `leap` addresses it today (`name`, `routine`). It materializes as one `.qtm` file or as a directory of `.qtm` files. Both are the same compilation unit: declarations from every `.qtm` file in the module merge into one flat symbol table, and a duplicate name is a compile error.

Module data files — `cmds.toml`/`cmds.yaml`, `probes.toml`/`probes.yaml`, `_cmds/` — are not compiled. They pass through as-is, are read by their own `leap` resolvers at flight or eval time, and stay overridable per root with the ship/modify contract the extensions landed. The compiler reads `cmds` for validation only; it never reads `probes` at all.

Boundary: root precedence selects the module, not the file. The first root whose tree holds the module path owns the whole module — charter, steps, cmds, probes, `_cmds/` together. Mixed-resolution modules (P5) become unrepresentable. The directory form carries module data; the file form is the lean form for control-only workflows, and promoting a file to a directory is a move, not a rewrite — the module path is the identity.

The module hash (content hash over module files) plus the caller's params form the variant identity.

### Declarations and the symbol table

Every declaration is `kind "name" { }`. Kinds: `workflow`, `step`, `cycle`, `condition`, `when`, `block`, `param`, `spawn`. `default` is unnamed — its symbol derives from the enclosing condition.

One rule carries the whole reuse story, and it is the grammar's own dynamic-loading semantics made static:

Choice: a declaration with a body declares; the same `kind "name"` with no body — only position attributes — references it. Any declaration may be written inline inside a container (the grammar's shape) or at module scope outside the workflow (the HCL flatness), and a bodyless occurrence anywhere references the named declaration.

This is what lets a step fly from two branches without duplicating its instruction — the exact shape the eval loop uses, with `fly` under both the `when` branch and the probes cycle (eval changelog). Today that sharing works because both positions dynamically load the same page by name; the DSL keeps the semantics and adds the compile-time guarantee that the instruction exists and is the same one.

The symbol table is flat, one row per name: kind, name, file, range, containment positions, summary (first prose line or `description`). Position attributes (`order`, `halt`) ride on the occurrence; instruction attributes (`inline`, the body) ride on the declaration. References resolve through the table — `blocks` lists, `persona`, `resume-at`, `spawn target`, import selections, and bodyless occurrences.

### Syntax

Attributes are `key = value` with string, integer, list-of-reference, or prose values. Prose bodies are bare: inside a declaration, once a line is neither an attribute nor a nested declaration, everything to the closing brace is verbatim prose. Attribute keys are a closed set per kind, so prose that happens to match `key =` surfaces as an unknown-attribute error instead of silently becoming an attribute. Comments are `#` to end of line. No interpolation exists anywhere in the language — not in prose, not in strings (L3, and the non-goals).

```text
workflow "review" {
  kind = "agent"                     # "inline" | "agent"; default "agent"
  description = "audit a diff and publish a verdict"
  persona = persona                  # block reference
  blocks = [flight, interpreter]     # ordered block references
  objective = <prose>
  forbidden = <prose>

  param "mode" {
    type = "enum"                    # "string" | "enum" | "int"
    values = ["docs", "code"]
    default = "code"
    description = "audit depth"
  }

  step "ingest" {                    # declaration: body present
    order = 1
    gather the diff and target specification
  }

  condition "diff-kind" {
    order = 2
    when "docs-only" {
      guard = "the diff only touches documentation"
      step "lint-docs" {
        order = 1
        inline = true
        halt = "documentation-only change verified; no code audit required"
        Run the markdown link checker on changed files and emit the report.
      }
    }
    default {
      step "index-targets" { order = 1 ... }
    }
  }

  cycle "audit-files" {
    order = 3
    each = "every code file in the diff"
    until = "a blocking defect is confirmed"
    carry = "accumulated findings across files"
    limit = 20
    overflow = "escalate remaining unreviewed files to human reviewer"
    ...
  }

  spawn "audit-child" {              # optional; target is a workflow reference
    order = 6
    target = review
    request = <prose>
  }
}
```

Shared instructions use the reference form:

```text
step "fly" {
  launch flywheel with the loop name and the request unchanged;
  keep the session it returns
}

workflow "eval" {
  kind = "inline"
  description = "fly a loop on a request and report what the flight cost"
  step "validate" { order = 1 }
  condition "request-shape" {
    order = 2
    when "given" {
      guard = "a request is given"
      step "fly" { order = 1 }       # reference: no body
    }
    default {
      cycle "probes" {
        order = 1
        each = "every saved probe of the loop under evaluation"
        carry = "the ledgers collected so far"
        step "fly" { order = 1 }     # same instruction, second position
      }
    }
  }
  step "evaluate" { order = 3 }
  step "report" { order = 4 }
}
```

`import` resolves at compile time and selects symbols by kind and name from another module; conflicts are duplicate-symbol errors:

```text
import "_os" { block "persona"; block "flight" }      # engine bundle namespace
import "../shared" { step "ingest" }                   # module-relative path
```

Proposed: import paths starting with `_` resolve against the engine's bundle (the `_os` fragments stay engine-owned, as they are today); other paths are module-relative. Untested — the engine namespace is a convention the compiler must adopt.

### Compile time and prompt time

Two phase families with disjoint keyword sets. Form confusion — the grammar's named failure — becomes impossible by construction, because no declaration can carry levers from both families.

| Family       | Constructs                                                                                     | Evaluator                                                                      | When                         |
| ------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------- |
| compile-time | `import`, `block`, `param`, `match`                                                            | the compiler; exact equality only                                              | at `leap`, before the flight |
| prompt-time  | `guard`, `until`, `each`, `carry`, `resume-at`, `resume`, `limit`, `overflow`, `halt`, `spawn` | the control plane and the flying LLM; checkable statements in charter language | during the flight            |

`match` is record equality, not an expression: every key in the `match` block must equal the caller's param of the same name, and a missing param means no match. There is no `or`, no `not`, no arithmetic, no concatenation. Compound selection is authored as two conditions or as an enumerated param value — the language refuses to grow an evaluator at compile time just as the grammar refuses one at flight time.

A `condition` carries exactly one of the three forms:

| Form      | Trigger                       | Children                        | Semantics                                                                          |
| --------- | ----------------------------- | ------------------------------- | ---------------------------------------------------------------------------------- |
| guarding  | `guard` (checkable statement) | direct                          | branch runs when the guard holds; otherwise flow passes by                         |
| selecting | none on `condition`           | `when` branches + one `default` | first true guard in declared order runs; `default` on no match; exactly one branch |
| matching  | `match` (param record)        | direct                          | children compile into the variant only when the match holds; otherwise pruned      |

The selecting form requires `default` — silent fallthrough is the failure the grammar's own table names. The matching form is the compile-time sibling of the other two: it selects what exists in the compiled variant, while `guard` selects what runs during the flight. A docs-mode branch that should not exist in a code-mode charter is `match`; a code file that happens to be documentation is `guard`.

### The typed boundary

`param` declarations type the module's `leap` boundary: `type` (`string`, `enum`, `int`), `values` for enums, optional `default`, `description`. `kind` and `description` ride on each `workflow`. The compiled launch metadata carries `kind`, `description`, and the params schema — the fields the problem statement names.

Invariants make the boundary real: a `match` key must name a declared param; a `match` value must be in the param's `values`; a caller param that is not declared is a compile error; a param with a `default` is satisfied when the caller omits it.

### Modes without replication

P3 dissolves along two granularities, both declared, checked, and inventoried:

- `match` on a `condition` inside one workflow — the shared map, pruned per variant. The fix for one routine's modes: one symbol, N variants, common steps and blocks authored once.
- Multiple `workflow` declarations in one module, discriminated by `match` at workflow level — for flight shapes that genuinely diverge, each with its own `kind`, `description`, and map, under one module path and one leap address.

Invariant: every legal param assignment selects exactly one workflow per module. The compiler enumerates the declared param space (finite for enums) and rejects gaps (unroutable assignments) and overlaps (ambiguity). Open `string` params matched at workflow level require one unmatched default workflow to absorb uncovered assignments.

A variant's identity is `(module hash, params)` — the axis the eval comparability key lacks today (P3).

Pruned variants may leave order gaps inside a container. This is the grammar's own instance rule carried forward: an instance omits what its flow cannot hit. Source-level orders stay unique and contiguous per container.

### The leap protocol, declared

Step bodies are the instruction source. This is the single largest change from today's layout, and it is what retires P1:

| `inline`          | Compiled surface                                                                             | Round-trip                                                           |
| ----------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| omitted / `false` | body compiles to a JIT step prompt; the charter's workflow block carries name and order only | one leap per step, preserved (L1)                                    |
| `true`            | body seals into the workflow block at its position                                           | the fetch is explicitly eliminated for trivial steps, by declaration |

The loud runtime miss ("missing instructions fail loudly") becomes a compile error: a step name with no body anywhere in the module does not compile. The failure moves from mid-flight to authoring time, and from paid to free. The compiled charter keeps the grammar's contract exactly — the workflow block never carries JIT bodies — so the flight's discipline rules, the frontier machine, and the peek definition are unchanged.

The `cmds` join is checked the same way: every key in the module's `cmds.toml`/`cmds.yaml` step tables must name a step in the module. The recorded `mechanical` → `net-state` rebound becomes a compile error instead of a review-time discovery. The resolver's own behavior is untouched — `filename` and `{okf}`/`{adrs}` resolution stay read-time engine facts, `{braced}` hints stay hints, the never-drop rule stays (cmds tables design).

### Isolation by construction

P6 is answered by making the compiled surface closed and giving probes no construct:

- The compiler emits exactly three surfaces: charter prompt, JIT step prompts, launch metadata. Nothing else.
- The language has no `probe` declaration and no attribute that can name one. A workflow author cannot express a reference to a probe, so no compiled prompt can carry one. Probes stay `probes.toml`/`probes.yaml` data files, resolved by `leap({probes})` for the evaluator, invisible to flights by the extension mechanics the probes changelog landed.
- `cmds` data is read for validation and never emitted into a prompt — command resolution stays engine facts plus hints, resolved at read time.

Boundary: isolation is enforced by the partition — the file extension rules and the closed emission surface — not by the compiler's good behavior. A future construct that wants flight-visible tool declarations must argue its way past this section.

## The compiler contract

The compiler is out of scope; its contract is not. `compile(module, params)` returns one charter prompt per selected workflow, the JIT step prompts for that variant, and the launch metadata. It is a pure function of the module files and the params: deterministic, no ambient state, cacheable by `(module hash, params)`.

When compilation runs — at `leap` time, per the read-time-resolution argument the cmds design settled, or ahead of time — is the compiler's decision. Purity is what the DSL owes: the same module and the same params must always produce the same bytes.

## Static invariants

The compiler rejects, at compile time:

| #   | Invariant                                                                                                                                           | Failure it retires                                   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| 1   | Every declaration name is unique per module; a step name has exactly one body; bodyless occurrences are references                                  | P1 name drift, orphaned pages                        |
| 2   | Every reference resolves — `blocks`, `persona`, `resume-at`, `spawn target`, import selections, bodyless occurrences                                | P2 undeclared targets                                |
| 3   | `match` keys name declared params; `match` values are in `values`; caller params are declared                                                       | P4 silent param failures                             |
| 4   | Every legal param assignment selects exactly one workflow; no gaps, no overlaps                                                                     | P4 wrong-mode fallthrough                            |
| 5   | A `condition` carries exactly one form — `guard`, or `when`+`default`, or `match`; selecting form has at least one `when` and exactly one `default` | form confusion (grammar's table)                     |
| 6   | `until` is present when `each` is absent; `limit` requires `overflow`                                                                               | spin, silent truncation at limit                     |
| 7   | No cycle nests within a cycle, directly or through conditions, on the reference-resolved tree                                                       | grammar nesting rule, now checked                    |
| 8   | Orders are unique and contiguous per container at source; a reference never occurs inside its own declaration's subtree                             | ordering drift, self-reference                       |
| 9   | `inline = true` requires a body; every step name has one body in the module                                                                         | missing-instruction loud miss, moved to compile time |
| 10  | Every `cmds` table key names a step in the module                                                                                                   | the `mechanical` → `net-state` class                 |
| 11  | Match pruning never removes all control declarations of a workflow                                                                                  | the hollow variant                                   |
| 12  | `halt` carries a non-empty reason                                                                                                                   | post-abort fallthrough (grammar's table)             |

Invariant 7 resolves references first: sharing a condition across containers makes the nesting check a tree-materialization check, not a syntax check.

## LSP

Hover on any name shows kind, summary, and positions. Go-to-definition works on every reference form — bodyless occurrences, `blocks` entries, `resume-at`, `spawn target`, `match` keys (jump to the `param`). Rename updates the declaration, every reference, and the import selections that name the symbol.

Rename does not edit module data files. A step rename orphans the matching `cmds` table key; the compiler diagnoses the orphan by invariant 10 and the owner edits the data file — the same one-writer discipline the sync and loopback edges already carry. Diagnosis, never silent fixing.

Diagnostics are the invariant table above, plus unknown attributes and prose-that-shapes-like-an-attribute — both cheap because attribute keys are closed vocabularies.

## The GUI graph

The graph is the symbol table rendered: nodes are declarations, containment edges carry `order`, reference edges are typed (`blocks`, `spawn`, `resume-at`). No prose is parsed to draw it.

The feature the exact-match rule buys: a variant toggle. The GUI takes params as input, evaluates `match` by record equality — no evaluator needed, because the language has none — and shows the pruned instance the flight will actually fly. Coverage gaps, hollow variants, and mode divergence are visible before compilation, because the same computation the compiler runs is drawable.

## What the extension systems gain

| System              | Today                                                                               | With the DSL                                                                      |
| ------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| eval comparability  | `loopHash` over routine files; modes are indistinguishable                          | variant identity `(module hash, params)`; deltas attribute to modes               |
| probe coverage      | `covers:` anchors are order addresses (`3`, `4.overflow`) — renumbering breaks them | named branches are stable anchors; rename-safe                                    |
| branch inventory    | parsed from the workflow block; include-computed branches invisible                 | complete by construction — every branch is a declaration                          |
| cmds binding        | step-key join unchecked; caught in review (the recorded rebound)                    | invariant 10, compile time                                                        |
| probes invisibility | extension mechanics alone, load-bearing but unstated                                | closed emission surface plus the extension mechanics, stated                      |
| frontier machine    | traverses the compiled XML                                                          | same traversal, over a checked map — orders, forms, and nesting already validated |

## Costs and trade-offs

- No interpolation means prose duplication across variants. Paid deliberately: every variant is explicit, inventory-able, and coverage-checkable. The DRY loss is the price of the branch inventory.
- Step bodies become load-bearing. The discarded-body era ends; migrating a charter is a rewrite. Backward compatibility is a stated non-goal.
- Module-wide name uniqueness is a discipline tax. Paid for the flat table: one key per instruction, hover and rename without qualification.
- `spawn` stays minimal — `target` as an optional checked reference, `request` as prose — because its rendering and agent mechanics are a declared non-goal. Dynamic launches (the eval loop's fly step) stay in prose, where the interpreter owns them.
- The file-module form carries no data files. Data-carrying workflows use the directory form; the asymmetry is stated rather than papered over with a naming convention.

Open questions: the `_`-prefixed engine import namespace is proposed and untested; cross-module step sharing via `import` is designed and unflown; whether invariant 10 should error or warn loudly is proposed as error — the read-time resolver's never-drop rule is untouched either way.

## References

- `docs/261210-01-control-grammer/01-spec.md` — steps, cycles, conditions, the failure-mode tables, the unified example
- `docs/261215-02-cmds-tools-dir/03-cmds-tables-design.md`, `05-cmds-tables-changelog.md` — cmds table shapes, resolution boundary, the `mechanical` → `net-state` rebound
- `docs/261215-02-cmds-tools-dir/01-install-first-design.md`, `02-install-first-changelog.md` — installed roots, per-entry precedence, as-is copy
- `docs/261214-02-loop-eval/01-design-run-1.md` §0.2, §6 — mixed-resolution probes hazard, inline-kind override risk
- `docs/261214-02-loop-eval/02-design-run-2.md` §2 — comparability keys, `loopHash`, per-step attribution
- `docs/261214-02-loop-eval/03-design-run-3.md` §1 — `covers:` order addresses, branch inventory
- `docs/261214-02-loop-eval/04-eval-changelog.md`, `05-probes-changelog.md` — the eval loop's workflow block (the `fly` sharing shape), `leap({probes})`, extension-based invisibility
