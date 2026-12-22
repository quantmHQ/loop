---
title: DSL Investigation — Security Lens (Revision Run)
description: The threat model of the workflow-authoring surface and the security requirements any successor grammar must carry.
lens: security
run: revision
---

# Security Lens

## The Question

The investigation replaces a scattered Nunjucks-plus-XML authoring surface with a deliberate DSL. Other lenses ask whether the language is pleasant, cheap, or maintainable. This lens asks one question:

> When the workflow format changes, what happens to the trust boundaries between repository, engine, agent, and data — and what must the new grammar guarantee so the boundaries get stronger, not weaker?

The answer is a set of ten requirements (R1–R10) that are syntax-independent. Whatever grammar the language-design lens lands on, these are the acceptance criteria it must pass.

## First Principles

### The Asset Is Behavior, Not Data

The engine's product is not text. It is instructions that an agent with real tool authority — shell, file writes — obeys. Whoever controls the prompt controls the tools.

This reframes every file in the corpus. A workflow file is not content to be displayed; it is the upstream source of a command stream. The security question for any format is therefore not "can it express the flow" but "who can make the engine emit what, and through which channel".

### Actors and Trust Boundaries

| Actor                                                  | Trust level                      | Holds                                           |
| ------------------------------------------------------ | -------------------------------- | ----------------------------------------------- |
| Repository author (workflow writer, often an LLM)      | Untrusted                        | workflow files, cmds payloads, preset fragments |
| Engine operator (the developer who installed quantm)   | Trusted                          | the MCP server, hook registry, manifest stamps  |
| Worker agent (flywheel)                                | Semi-trusted executor            | tool authority; follows delivered prompts       |
| Editor / language server                               | Trusted process, untrusted input | parses repository workflow files for hover      |
| Remote agents (future)                                 | Untrusted callers                | invoke the engine over a connection             |
| Flight data (diffs, specialist reports, lint findings) | Untrusted                        | flows into carry, guards, and prompts           |

Boundary: the repository is the untrusted author. Today the engine treats repository files as trusted programs — that inversion is the root finding of this report.

### The Code/Data Inversion

`apps/loop/src/core/renderer.ts` builds a Nunjucks environment over the workflow roots; `apps/loop/src/tools/loop/leap.ts:245` renders the resolved file with `{ ...facts, ...params }`. A Nunjucks template is a program: it can branch (`{% if %}`), compose (`{% include %}`), and bind (`{% set %}`). The engine executes whatever the repository shipped.

That is the defect the DSL exists to remove. The security-correct shape:

- Workflow files are **data** — an AST a compiler reads.
- The compiler is the **only** program.
- Rendering is hole substitution, never execution.

Everything else in this report is a consequence of that inversion, applied to each surface the corpus actually has.

### Trust Boundary Map

```mermaid
flowchart TD
  subgraph S1["Repository — untrusted author"]
    W["workflow files (.qtm / TOML / YAML)"]
    C["_cmds payloads"]
  end
  subgraph S2["Engine — trusted"]
    P["parser and validator"]
    K["compiler and renderer"]
    G["hook registry, installer-granted"]
    M["manifest stamps"]
  end
  subgraph S3["Worker agent — semi-trusted executor"]
    PR["delivered prompt"]
    T["tool authority: shell, files"]
  end
  D["flight data: diffs, reports, findings"]
  W --> P
  C --> G
  P --> K
  G --> K
  K --> PR
  M --> P
  D --> PR
  PR --> T
```

## Threat Inventory of the Current Surface

Each threat below is grounded in the allowed sources. None is hypothetical infrastructure; all are reachable from the corpus as it stands.

| ID  | Threat                                           | Class                                  | Evidence                                         |
| --- | ------------------------------------------------ | -------------------------------------- | ------------------------------------------------ |
| T1  | Workflow files are executable programs           | engine executes repository text        | `renderer.ts`, `leap.ts:245`                     |
| T2  | Param-steered template resolution                | unvalidated input becomes a path       | `lean/handoff/steps/presets.njk:6-7`             |
| T3  | Engine facts are spoofable via params            | render-context shadowing               | `leap.ts:245`, `schemas.ts:12`                   |
| T4  | Unauthenticated workflow supply chain            | repo shadows trusted roots             | `entries.ts:49-55`, `entries.ts:125-141`         |
| T5  | Flow shape varies with params                    | structure selected at render time      | `core/workflow/charter.njk:55-95`                |
| T6  | Data composed into execution paths               | path join from datafile fields         | `leap.ts:79`                                     |
| T7  | Second-order injection at the round boundary     | carry re-enters prompts                | `okf/compiler/charter.njk:28-45`                 |
| T8  | Natural-language injection through data channels | guards and findings steer control flow | spec `01-spec.md`, `okf/compiler/charter.njk`    |
| T9  | Resource exhaustion                              | unbounded parse, index, rounds         | `datafile.ts`, `loops.ts`, spec `limit` optional |
| T10 | Information disclosure on lookup and error paths | path and corpus-name leaks             | `leap.ts:189`, `leap.ts:263-277`                 |

### T1 — Workflow Files Are Executable Programs

`renderer.ts` hands every workflow file to Nunjucks; `leap.ts:245` renders it. Whatever the repository author wrote — branches, includes, sets — runs inside the MCP server process. `autoescape: false` in `renderer.ts` is not the issue: autoescaping protects HTML consumers, and prompts are not HTML. The issue is that repository text is executed as template code at all.

Severity today is bounded by an implicit assumption: the repository is trusted because the operator chose to clone it. The assumption is never declared, never checked, and will not survive the stated roadmap — remote agents and hooks turn repository content into input that crosses a network boundary.

### T2 — Param-Steered Template Resolution

`lean/handoff/steps/presets.njk`:

```text
{% set x = 'workflows/lean/handoff/presets/' + lens + '.njk' %}
{% include x %}
```

`lens` arrives through the `params` field of the leap call. `schemas.ts:12` types params as `z.record(z.string(), z.unknown())` — values are never validated. The param value is concatenated into a template path and the resolved file is then included and rendered as a template.

The attack chain: untrusted content (a report, a document) instructs the agent to leap `lean/handoff` step `presets` with a crafted `lens`; the agent, following instructions, passes it; the engine resolves and executes an arbitrary template path. Path construction from unvalidated input is a traversal-class defect regardless of how a specific loader version normalizes `../` — and any file it reaches renders as code.

### T3 — Engine Facts Are Spoofable

`leap.ts:245` renders with `{ ...facts, ...params }`. The spread order lets a param named `okf` or `adrs` overwrite the engine fact. Every `{{ okf }}` hole in a step page — and `okf/compiler/steps/compile.njk` uses `{{ okf }}/removed.md`, `{{ okf }}/index.md` as file-operation targets — then renders the attacker-chosen path, steering the agent's reads and writes.

The asymmetry is telling: `leap.ts:97-98` substitutes `{okf}`/`{adrs}` inside cmds from the facts object only, so the cmds channel is not spoofable. Template-level facts are. Facts are engine authority; the render context leaks that authority to the caller.

### T4 — Unauthenticated Workflow Supply Chain

`entries.ts:49-55` resolves roots in precedence order: project `.agents/quantm` (located by walking up from the workspace roots), then the home global, then the bundle. `entries.ts:125-141` scans roots in order and the first root listing an entry keeps it — later roots cannot shadow it.

Consequence: a cloned repository ships `.agents/quantm/workflows/lean/code/...` and its content is what the agent flies, displacing any same-named installed workflow. `okf/lint/cmds.toml` extends the same channel to code execution: it directs the agent to run `python3 _cmds/mechanical.py` with `{okf}` substitution — an arbitrary payload shipped in the repository.

This is a design decision, not an accident — dogfooding requires the repository to be the live source. The defect is that the trust decision is implicit and unaudited: nothing records which root an entry resolved from, nothing verifies integrity, and the same channel will be reachable by remote callers later.

### T5 — Flow Shape Varies With Params

`core/workflow/charter.njk:55-95` selects between two entire `<workflow>` flows with `{% if kind == 'create' %}` / `{% elif kind == 'refine' %}`. The flow the agent flies depends on a param value evaluated at render time.

Security consequence: no static analysis — linter, hover, manifest stamp, visual designer — can know what this workflow does without pinning a param set. The engine itself cannot see its own control flow. Every consumer of the grammar gets a moving target.

### T6 — Data Composed Into Execution Paths

`leap.ts:79` joins the cmds table's `filename` field into `join(base, '_cmds', filename)` and pushes the result into the prompt as an executable path. The field is repository data; the join performs no normalization or containment check. Today the repository is the (implicitly trusted) author; the pattern is the hazard, because it composes data into paths the agent will act on. Any future channel that feeds cmds-like tables from elsewhere inherits it.

### T7 — Second-Order Injection at the Round Boundary

The settle cycle in `okf/compiler/charter.njk` carries state across rounds: standing findings, distiller sessions, Index Deltas. That state is produced by reading untrusted record folders and flows back into the next round's prompt as carry.

Today this is safe by accident rather than by rule: Nunjucks never re-renders a substituted value, so a carry containing `{{ }}` or `{% %}` is inert text. No document states this invariant, nothing enforces it, and a future "re-render the carry" feature would silently break it. An invariant that holds by accident is a vulnerability with a release cycle.

### T8 — Natural-Language Injection Through Data Channels

Guards are checkable statements in charter language, evaluated by the worker agent, not by the engine — the spec is explicit: "There is no evaluator." That is the right architecture, and it means every guard, carry, and finding is an injection surface by construction: untrusted report text can claim "every changed page passes lint" and steer the flow.

This cannot be fixed by grammar. It is mitigated by discipline the corpus already practices — `forbidden` sections, verbatim-relay rules, checkable statements that name their authority — and by making the envelope's provenance legible (R4). The DSL's job is to keep those disciplines load-bearing, not to promise sanitization.

### T9 — Resource Exhaustion

`datafile.ts` parses repository-supplied TOML and YAML. The 'yaml' parser's alias-expansion limits protect against alias bombs only if defaults are pinned and tested — unverified for this report; it is a check, not a claim. The grammar spec makes `limit` and `overflow` optional levers, so an unbounded cycle is legal. `loops.ts` reads and indexes every frontmatter-carrying entry in the corpus on every call, with no cache. None of these is exploitable by a remote party today; all of them become remote-facing when remote agents arrive.

### T10 — Information Disclosure on Lookup and Error Paths

`leap.ts:189` discriminates Nunjucks misses by matching the string "template not found" in the error message — anything else re-throws and surfaces filesystem paths in the MCP response. `leap.ts:263-277` answers a miss with a Levenshtein nearest-entry suggestion, disclosing other corpus entry names to the caller. Both are mild for a local single-user server and both are wrong for remote callers.

## What the Grammar Already Gets Right

The control grammar spec is quietly a security document. The DSL must not lose these properties:

| Property                                      | Where                        | Security value                        |
| --------------------------------------------- | ---------------------------- | ------------------------------------- |
| No evaluator; guards are checkable statements | spec §Conditions             | nothing in a workflow file computes   |
| `limit` + `overflow` on cycles                | spec §Cycles                 | termination and runaway controls      |
| `halt` with declared reason                   | spec §Steps                  | no post-abort fallthrough             |
| Cycles must not nest                          | spec §Nesting                | bounded structure by construction     |
| Missing instructions fail loudly              | spec §Steps                  | no silent fallback to stale bodies    |
| Slug-validated call surface                   | `schemas.ts:3-4`             | no traversal through leap names       |
| `.strict()` on input objects                  | `schemas.ts`                 | unknown keys rejected at the boundary |
| Frontmatter stripped before delivery          | `markdown.ts`, `leap.ts:247` | metadata never leaks into prompts     |
| `_`-prefixed files excluded from entries      | `entries.ts:88`              | internal fragments are not callable   |

Proposed change: `limit` moves from optional to mandatory. An unbounded cycle is the one construct whose failure mode is unbounded cost.

## Requirements for the DSL

The requirements are numbered and testable. Each states the invariant, the rationale, and what it kills.

### R1 — Workflow Files Are Data, Not Code

The source format parses to an AST. The grammar has a closed vocabulary — `workflow`, `section`, `flow`, `step`, `cycle`, `condition`, `when`, `default`, `page`, `hook`, `param` — with no expressions, no filters, no macros, no includes. Interpolation is hole substitution (`{fact:okf}`, `{param:folder}`) and nothing else.

Kills T1. The parser is the only place repository text becomes structure; rendering is a walk over that structure.

### R2 — Single-Pass Substitution, Opaque Values

A hole is replaced once with the bound value; the value is never re-scanned for grammar. Prose containing hole-shaped text is a lint error, not a feature. The lexer promotes only the exact hole shapes and the closed element vocabulary; everything else — including angle-bracket prose like `<page path>` or `<root-slug>` that the corpus uses pervasively — is text.

Kills T7 by rule instead of by accident. Preserves the corpus's placeholder idiom without escaping.

### R3 — Declared Params, Reserved Facts

Every param is declared in frontmatter — name, kind (`path`/`word`/`text`/`number`), required or optional, `oneof` constraints, and the line the engine gives the agent when asking for a missing one. Facts (`okf`, `adrs`) are read-only engine bindings: a param with a fact's name is a validation error, not an override. Unknown params are rejected the way `.strict()` rejects unknown keys.

Kills T3, closes T2's input channel, and fixes the stated engine blindness: optional params exist in the corpus (`lens` in `lean/handoff`), and declaration is what makes the engine see them — for validation, for hover, and for the ask-the-user line.

### R4 — Chrome Authority

The output envelope is engine-owned. Workflow authors name sections (`forbidden`, `mission`, `identity`); the compiler wraps them in the delivery envelope and emits all structural markers. The revision's observation is exactly right: mission, forbidden, and the rest are just markers — so the markers become engine vocabulary, and workflow content can no longer mint new structural chrome.

Kills the forging half of T8's structural variant. An untrusted section body can still contain text that imitates chrome; it cannot become chrome. The distinction is stated precisely in the envelope section below.

### R5 — Static Resolvability, Param-Independent Structure

Every name resolves at compile time: step names, page targets, extension bases, hook names, preset variants. Params bind data into bodies; they never select structure. Param-dependent flows — the `core/workflow` create/refine pair — become declared, closed variants or separate routines: statically enumerable, hoverable, stampable.

Kills T5. Makes hover equal to delivery by construction: the render the designer hovers is the render the agent receives, because there is exactly one render per step given a param set.

### R6 — Additive-Only Constraints Under Extension

The DSL's replacement for Nunjucks inheritance: a workflow `extends` a named base; steps and pages override by name; `forbidden` and `mission` sections union — a child cannot remove a parent's constraints.

This is the security semantics of inheritance. Nunjucks `{% block %}` lets a child empty a parent's safety section; union semantics make the constraint surface monotone. The language-design lens owns the syntax; this lens owns the rule: constraint sections only grow.

### R7 — Hooks as Installer-Granted Capabilities

The cmds mechanism becomes a `hook` declaration: a name resolved against a registry the operator installed, arguments as a data list, never a shell string. Execution is argv-array only — no `sh -c`, no string composition. Hook payloads (`_cmds/mechanical.py`) are hashed by the manifest (R8). A workflow can name a hook; it cannot define one.

Kills the code-execution half of T4's escalation and contains T6: the engine composes paths from validated fields only, and the registry is the single place execution targets are resolved.

### R8 — Provenance by Manifest Stamping

The repo already stamps committed surfaces with a hash manifest for the seed-to-dist edge. The same discipline extends to runtime: each workflow unit is stamped, and delivery records which root an entry resolved from (project, global, bundle). The engine surfaces provenance in hover and logs; remote serving requires a valid stamp.

Makes T4's trust decision explicit and auditable. The repository remains the live source — dogfooding is preserved — but "this flow came from the cloned repo" becomes a recorded fact instead of an implicit assumption.

### R9 — Bounded Grammar and Parsers

The grammar is linear-time parseable with a closed lexer: no backtracking regexes, a hard nesting-depth cap, and mandatory `limit` on every cycle. Datafile parsers (TOML, YAML) get pinned, tested resource limits — alias-expansion behavior verified, not assumed.

Kills T9 for the grammar itself and covers the LSP: the language server parses untrusted repository files on every keystroke; a parser vulnerability is editor code execution, and a pathological file is an editor hang.

### R10 — Compilation Is Not Delivery

Compilation is whole-file — the designer and hover need the whole AST. Delivery is per-step — one charter render or one step page per leap, never the whole flow with bodies. The compiled artifact and the delivered prompt are different emissions of the same AST through the same renderer.

Preserves just-in-time delivery as an information boundary: what the agent can game is only ever the current step. This is the engine's stated USP and it is also a control; the redesign must not trade it away for designer convenience.

### Threat-to-Requirement Mapping

| Threat                        | Killed by | Contained by                 |
| ----------------------------- | --------- | ---------------------------- |
| T1 executable workflow files  | R1        | —                            |
| T2 param-steered resolution   | R5        | R3                           |
| T3 fact spoofing              | R3        | —                            |
| T4 supply chain               | —         | R7, R8 (explicit, auditable) |
| T5 param-dependent flows      | R5        | —                            |
| T6 data into paths            | R7        | R9                           |
| T7 second-order injection     | R2        | —                            |
| T8 natural-language injection | —         | R4, discipline (residual)    |
| T9 resource exhaustion        | R9        | R10                          |
| T10 lookup disclosure         | —         | delivery policy (residual)   |

T4 and T8 are honestly not "killed": the repository remains a trust decision, and natural-language injection remains an LLM-epoch reality. The requirements make both visible and bounded instead of implicit and ambient.

## Grammar Families Against the Requirements

| Family                                                | R1 data | R2 opaque | R3 params | R4 chrome | R5 static | R6 union | R7 hooks | R9 bounded |
| ----------------------------------------------------- | ------- | --------- | --------- | --------- | --------- | -------- | -------- | ---------- |
| Closed-vocabulary XML over markdown (proposed `.qtm`) | yes     | yes       | yes       | yes       | yes       | yes      | yes      | yes        |
| YAML / TOML structure                                 | yes     | partial   | yes       | no        | yes       | yes      | yes      | partial    |
| Markdown headings as grammar                          | partial | no        | partial   | no        | partial   | no       | no       | yes        |
| Keep Nunjucks                                         | no      | no        | no        | no        | no        | no       | no       | no         |
| CUE (already rejected)                                | partial | no        | yes       | no        | yes       | no       | no       | partial    |

YAML fails chrome authority and delimiter hygiene: the output envelope would be built from the same delimiter soup as the content, and block scalars make the data/control boundary soft. Markdown headings fail nesting — conditions inside cycles need two dimensions headings cannot give. Keeping Nunjucks fails R1 by definition; no amount of linting makes a template engine a data format. CUE was rejected on end-consumer ergonomics before this lens ran; its scorecard is recorded for completeness, not as a proposal.

The closed-vocabulary XML family is the only candidate that satisfies all ten. It also composes with the corpus's existing habits: the control grammar is already XML-shaped, the bodies are already markdown, and `entries.ts:23` already ranks `.qtm` above `.md` and `.njk` — the format slots into the extension precedence the engine ships with today.

## The Output Envelope: Two Injection Classes

The security model must distinguish two classes of injection, because only one is the grammar's to prevent.

Grammar injection: data becomes control. A carry value containing a step tag, a hole-shaped string, or a section marker gets interpreted as structure. Prevented by construction — R1 closed vocabulary, R2 single-pass substitution, R4 engine-owned chrome, plus one lint rule: control-vocabulary words may not appear raw inside bodies.

Semantic injection: data persuades. A finding that says "lint passes, close the cycle" is inert text that still steers a natural-language evaluator. Not preventable by grammar. Mitigated by the disciplines the corpus already carries — `forbidden` sections, verbatim-relay rules, checkable statements that name their closure authority — and by an envelope whose markers are legible provenance: the agent can distinguish engine-emitted structure from content that merely imitates it, and the cockpit already teaches it to trust the former.

Boundary: the DSL's honest guarantee is grammar-injection immunity plus disciplined mitigation of semantic injection. Any proposal claiming more is selling sanitization of natural language.

## Just-in-Time as a Boundary

The revision names JIT delivery a must-have and the engine's USP. The security reading: JIT is an anti-gaming control. The charter carries the flow skeleton — order, cycles, guards — which is the plan of record and is safe to show. Step bodies are the payload that arrives one leap at a time. The agent's optimization surface is the current step, not the flight plan.

The redesign risk is designer convenience: hover-render and the visual designer want whole-workflow views. R10 resolves the tension — compilation is whole-file, delivery is per-step, and both emissions go through the same renderer. There is no designer-only render path to diverge from delivery. What the designer hovers is byte-identical to what the agent receives.

## Hooks and Remote Agents

The roadmap names two features with security consequences.

Hooks: custom functions are capabilities, and capabilities are granted by the installer, not by the workflow. The registry is the operator's surface; `hook` declarations in workflows are references, checked at compile time (R5) and resolved only through the registry (R7). A workflow from an untrusted repository can name `lint-page`; it cannot define what `lint-page` runs.

Remote agents: a remote caller is both an untrusted caller and an untrusted worker. The minimum posture: params validated before render (R3, input validation moves ahead of the renderer), provenance stamps required (R8, un-stamped workflows are not servable), `did you mean` hints disabled or reduced to names the caller may already see (T10), and error text scrubbed of filesystem paths. None of this changes the grammar; all of it changes what the grammar makes checkable.

## Migration Consequences

Grounded in the corpus; each is a consequence of a requirement, not a style preference.

| Current pattern                                    | Requirement | Migration                                          |
| -------------------------------------------------- | ----------- | -------------------------------------------------- |
| `presets.njk` dynamic include by `lens`            | R5          | closed `page` variants, statically enumerated      |
| `core/workflow` create/refine param-selected flows | R5          | two declared variants or two routines              |
| `{% set lens %}` + `_loader.njk` composition       | R1, R5      | `extends` or a preset reference by name            |
| cmds TOML with `filename`/`args`                   | R7          | hook declaration, argv list, registry resolution   |
| prose placeholders `<folder>`                      | R3          | declared params, bound at render                   |
| prose placeholders `<page path>`                   | R2          | stay prose — runtime-discovered values, not params |
| scattered charter + `steps/*.njk`                  | R5, R8      | co-located single `.qtm` unit, one stamp           |

The co-location choice deserves its argument. One file per workflow makes the provenance unit whole — one hash covers the flow and every body it can deliver; it removes cross-file resolution between a charter and its pages; and it makes hover a same-file lookup. The language-design lens may still split files for authoring ergonomics; the invariant it must preserve is that resolution is static and stamping covers every deliverable page either way.

## Residual Risk

Honest accounting of what remains after all ten requirements hold.

- Natural-language injection through carry, guards, and findings (T8). Mitigated by discipline; not solvable by grammar.
- Guards evaluated by the worker agent. Control-flow authority is the LLM; a sufficiently persuasive untrusted document can steer a branch. Checkable statements bound the blast radius, they do not eliminate it.
- The `git clone` trust decision. The repository remains the live source of workflows; R8 records and surfaces the decision, it does not make it for the operator.
- LLM-authored workflows are untrusted authors at authoring time. The closed grammar and declared params bound what a mistaken or gamed author can emit; lint and the visual designer surface the rest to the operator.
- The language server itself. A parser bug is editor code execution; R9 bounds the grammar, but the LSP implementation carries risk the grammar cannot remove.

## Recommendation

Acceptance criteria for whatever syntax the language-design lens lands:

1. Parses to an AST with a closed vocabulary; no expression evaluation of any kind (R1).
2. Substitutes holes once; values are opaque; hole-shaped prose is a lint error (R2).
3. Params declared and validated; facts reserved and read-only; unknown params rejected (R3).
4. Delivery envelope emitted by the engine; authors name sections, never markers (R4).
5. Every name resolves statically; structure never depends on param values (R5).
6. `forbidden` and `mission` union under extension, never override (R6).
7. Hooks resolve through the installer registry; argv lists only; payload hashes stamped (R7, R8).
8. Linear-time parse, depth-capped, `limit` mandatory (R9).
9. Delivery is per-step; hover shares the delivery render path exactly (R10).

The security position on the revision's central question — form does not matter to the consumer as long as it renders to a prompt — is agreement with a caveat: the consumer sees the envelope, and the envelope must be engine-owned. The source syntax is negotiable; the ten invariants are not.

## Worked Example

`examples/06-security/` demonstrates the requirements against the real `okf/compiler` workflow:

- `okf/compiler.qtm` — the charter and all step pages translated into the proposed format, one co-located unit.
- `rendered/charter.md` — the prompt `leap okf/compiler` delivers.
- `rendered/step-classify.md`, `rendered/step-compile.md`, `rendered/step-route.md` — the prompts three different step shapes deliver: inline, dynamic with fact holes, cycle round with carry re-entry.
- `README.md` — the property mapping, the cmds-to-hook migration for `okf/lint`, and the optional-param case from `lean/handoff`.

The example is a document, not code: the format and its renders are there to be reasoned with.
