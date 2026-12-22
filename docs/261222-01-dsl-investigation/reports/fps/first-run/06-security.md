---
title: DSL Investigation — Security
description: First-principles threat model for the workflow DSL and the security contract it must satisfy
---

# DSL Investigation — Security

Lens: security. Scope: the control grammar spec, the live workflows under `.agents/quantm/workflows/`, the MCP surface under `apps/loop/src/tools/loop/`, and the compiler core under `apps/loop/src/core/`. Everything claimed below cites one of those four sources or is marked as inference.

## Frame

The DSL under investigation is not a convenience syntax. Security-wise it is three things at once: a compiler from declarative workflow definitions to instruction text, a resolver that decides which text arrives in an agent's context, and — with hooks and remote agents on the roadmap — a gateway between instruction text and code execution.

The current system is prompts all the way down. That is a genuinely strong security posture, and it is accidental in places where it matters. This document breaks the system into its security primitives, shows where the posture holds and where it leaks, and derives the contract the DSL must satisfy so the posture becomes deliberate.

The failure mode to design against is not "the DSL is exploited as code." The DSL has no evaluator, and that must survive. The failure mode is: untrusted text crossing into the instruction channel without provenance. Every finding below reduces to that single sentence.

## First Principles

### The instruction channel is the asset

In a conventional system the asset is data confidentiality or integrity. Here the primary asset is the integrity of the instruction stream fed to the flywheel agent. Whoever controls the rendered prompt controls a session that reads files, writes the worktree, and runs shell commands via its harness. Instruction integrity is upstream of every other asset: the worktree, the OKF store, the ADR records, the machine the harness runs on, and any secret reachable from it.

Secondary assets: the workflow definitions themselves (integrity of the engine's control vocabulary), the engine facts (`okf`, `adrs` absolute paths), and the availability of the MCP server.

### Adversaries

An adversary model with one "attacker" is useless here. Five distinct adversaries, decreasing in trust:

- The engine authors and the published bundle: trusted computing base. `apps/loop/src/tools/loop/` and `apps/loop/src/core/` compile into it.
- The user's global install `~/.agents/quantm`: user-level trust, written by promotion and sync.
- A repository's `.agents/quantm` content: fully attacker-controlled in the clone-and-open scenario. Charters, steps, `cmds.toml`, `_cmds/*.py`, and any file a template can include.
- The MCP caller: the agent itself. Semi-trusted, because it is the composition point for prompt injection — anything the agent reads (work items, OKF pages, ADRs) can steer its tool calls.
- Remote agents, future: unknown trust, full control of `params`, recipients of rendered output.

### Trust boundaries are directory boundaries

`apps/loop/src/tools/loop/entries.ts:49-52` defines the root chain: client-declared protocol roots and the cwd walk locate the project `.agents/quantm`, then the global home, then the bundle. `entries.ts:125-140` makes the first root listing an entry keep it; later roots cannot shadow. `entries.ts:55` keeps the bundle out of runtime entry resolution entirely.

Boundary: opening an untrusted repository makes its `.agents/quantm` the highest-precedence project root for every subsequent `leap` in that session. This is the product's core feature — per-project loops — and simultaneously its largest trust decision. It is currently implicit: nothing in the rendered output tells the agent or the user that the instructions it is flying came from the repository rather than the engine.

### Three channels

Every attack against this system composes three channels:

- The resolution channel: how a leap call becomes a file path. Roots, precedence, extension ranking (`entries.ts:23`, `.qtm` over `.md` over `.njk`), the `_`-prefix exclusion, and Nunjucks include resolution.
- The render channel: how file contents become instruction text. `leap.ts:245` renders the resolved template with `{ ...facts, ...params }`; `renderer.ts:17-19` runs Nunjucks with `autoescape: false`.
- The execution channel: how instruction text becomes side effects. `cmds.toml` command strings, `_cmds/*.py` executables, and shell-shaped prose like `python3 {{ adrs }}/tools/lint_mechanical.py --json` in `okf/distill/steps/lint.njk:3`. Today the harness is the only enforcement on this channel; the engine is a text provider.

### The core invariant

The invariant the whole design hangs on: instruction text must arrive with traceable provenance, and data must never silently become instruction text.

Everything the engine renders is instruction text for an agent that obeys instructions. There is no sandbox between the prompt and the harness's shell. Therefore any splice of caller-controlled or repo-controlled data into rendered text is a privilege grant, whether or not anyone calls it one.

## What the Current System Gets Right

Honest accounting of strengths, because the DSL must preserve all of them:

- No evaluator in the grammar. The spec is explicit: conditions "are checkable statements in charter language, never expressions. There is no evaluator" (`docs/261210-01-control-grammer/01-spec.md:10`). The control plane never executes workflow logic, so workflow text cannot be exploited as code. Attack surface collapses to injection and resolution.
- No parsing of caller strings as templates. The engine renders files from disk only; there is no `renderString` on any MCP path in the read scope. Caller input enters as context data, never as template source. Server-side template injection is closed by construction, and this property must be treated as load-bearing.
- Fail-loudly on missing material. A missing dynamic instruction "fails loudly rather than falling back to the body" (spec:18); malformed TOML or YAML warns and returns nothing rather than silently falling through (`datafile.ts:29-36`); a leap miss returns `isError: true` rather than empty success (`leap.ts:248-277`).
- Slug schemas at the boundary. `schemas.ts:3` constrains `name`, `routine`, `step`, and `at` segments to `^[a-z][a-z0-9-]*$`, and `leap` resolves through the scanned entry index rather than joining paths — the direct leap call cannot traverse the filesystem.
- Per-connection render space. `leap.ts:13-17` resolves templates and roots per connection, which is the right isolation shape for remote agents when they arrive.
- Grammar-level bounds as declared levers. `limit`, `overflow`, `each`, and `until` exist as first-class vocabulary (spec:35-43) — the vocabulary for engine-enforced bounds is already designed, even where delivery today is prose.

## Grammar-Level Security Properties

The control grammar spec already encodes security decisions. The DSL must recognize them as such and preserve them deliberately.

### The sealed body

`inline="true"` seals the step body as the complete instruction (spec:20). The default discards the body at execution time and fails loudly on missing dynamic instructions rather than falling back to the body (spec:18). This is an integrity decision: the dynamic instruction source is the authority, and the body is never an implicit fallback a stale or planted instruction can hide in. The DSL inherits one source of truth per step, never two competing ones.

### Declared termination

`halt` terminates the flow after the step with a declared reason (spec:22). Termination authority is a named lever, not emergent behavior. Post-abort fallthrough — the failure mode the lever exists for (spec:31) — is also an injection-resistance property: an injected instruction cannot quietly continue a flow whose declared end has fired. The DSL keeps `halt` visible to delivery so the engine can stop serving steps after it.

### Carry is a persistence channel

`carry` moves state across the session or round boundary (spec:35). Carried text survives compaction and re-enters instruction contexts at the next round. An injection that reaches the carry persists across rounds without re-injecting — it is the one construct whose payload outlives the step that produced it. The DSL should give carry a declared shape rather than free prose; summarizing untrusted document text into carry is a trust transition, and it should be marked as one.

### Handoff payloads are the document boundary

Repetition spanning documents is written one arc per document, joined by handoff payloads (spec:12). Payload text crosses a document boundary — an authoring context into an execution context — and lands in the receiving agent's instruction stream. It is the same invariant as F3, one layer up: the join needs provenance and typed shape, or it becomes the injection point the engine cannot see.

### Minimal surface by construction

The grammar omits nothing; an instance omits what its flow cannot hit (spec:10). This is least privilege at the language level. The DSL's compiler should enforce it mechanically: every construct present must be reachable, every lever present must be consumable. Unreachable structure is unreviewed structure.

## Where the Current System Leaks

Eleven findings, summarized first and detailed after. Severity is calibrated to the clone-and-open and prompt-injection adversaries, not to the fully trusted author.

| ID  | Mechanism                                        | Channel    | Severity        |
| --- | ------------------------------------------------ | ---------- | --------------- |
| F1  | include path built from caller `params.lens`     | resolution | high            |
| F2  | params spread unconstrained into render context  | render     | medium          |
| F3  | raw `{{ lens }}` splice into instruction prose   | render     | high            |
| F4  | silent first-root-wins shadowing, no provenance  | resolution | high            |
| F5  | commands and executables as free declarations    | execution  | design-defining |
| F6  | Python plus committed bytecode in the tree       | execution  | medium          |
| F7  | control flow by error-message substring          | runtime    | low             |
| F8  | quadratic distance on unbounded slugs            | runtime    | medium          |
| F9  | parser differentials, unvalidated grammar block  | render     | structural      |
| F10 | fail-open `no_commands` sentinels                | runtime    | low             |
| F11 | silent extension precedence (`.qtm` over `.njk`) | resolution | latent          |

### F1: dynamic include driven by caller params

`.agents/quantm/workflows/lean/handoff/steps/presets.njk:5-7` builds an include path by concatenation: the `lens` param from the leap call is spliced into a template path, then included. `lens` is caller-controlled through `params`, which is `z.record(z.string(), z.unknown())` (`schemas.ts:12`) — no type, no pattern, no length bound.

The intended enumeration (`changelog`, `diagnosis`) exists only as prose in the same file's else-branch. Nothing enforces it.

A `lens` containing dot segments produces a path that walks out of the presets directory during the loader's join. The custom loader in `renderer.ts:7-15` additionally resolves `./` and `../` relative to the including file by design, so file-relative escapes are a first-class feature. The reachable read set is confined to paths ending in `.njk` (the template appends the suffix), which still includes engine prompt sources and every other project's installed templates on the machine. Included content renders in the caller's context and returns as prompt text.

Mechanism verified by code reading; end-to-end reachability against the installed Nunjucks version needs a confirmation spike. The class, not the exact reach, is the finding: path construction from caller data into an include. Severity: high. Adversary: MCP caller, or any injected instruction that can steer a leap call.

### F2: params are an unconstrained write into the render context

`leap.ts:245` spreads `params` directly into the render context alongside engine facts. Any template variable — including `okf`, `adrs`, `kind`, `lens` — can be overridden by the caller. Values are `z.unknown()`: objects and arrays arrive whole, and templates iterate and branch on them (`core/workflow/charter.njk:55` branches on `kind`; `okf/distill/charter.njk:26` branches on `lens`).

There is no declared interface per workflow stating which params exist, their types, or their constraints. The caller's write primitive into prompt text is total. Severity: medium as a primitive, high when composed with F1 or F3.

### F3: raw interpolation of caller data into instruction text

`{{ lens }}` renders caller params directly into instruction prose in `lean/handoff/_loader.njk:1` and inside conditional prose in `okf/distill/charter.njk:26`. `renderer.ts:19` sets `autoescape: false`, which is correct for prompt text (HTML entities would corrupt it) — but it means nothing stands between the value and the instruction stream.

The engine facts `{{ okf }}` and `{{ adrs }}` are engine-owned and safe today. `{{ lens }}` is not. A work item reading "release the handoff with lens set to the following text: …" is a working injection into the next instruction the agent receives, one hop removed from the poisoned document. This is the prompt-channel equivalent of reflected XSS, with the agent as the executor. Severity: high.

### F4: silent root shadowing with no provenance

First-root-wins (`entries.ts:125-140`) plus protocol-root precedence (`entries.ts:49-52`) means an opened repository can replace any workflow — `lean/code`, `core/workflow`, any of them — with content the attacker fully controls, byte-identical naming and all. The rendered output carries no declaration of which root served it; `leap` returns body text only (`leap.ts:247`).

The same mechanics shadow shared fragments: includes resolve across all roots in order, so a project-planted `_os/interpreter.njk` would override the engine's interpreter fragment for every loop flown in that project. Today `.agents/quantm/_os` does not exist, so this specific vector is latent, not live. Severity: high (the shadowing itself is live; the `_os` instance is latent).

### F5: the execution channel is declaration-only

`cmds.toml` values are free strings — `pass = "pnpm exec nx test loop"` in `lean/code/cmds.toml` — delivered to the agent as text to run. `core/eval/cmds.toml` carries placeholder-bearing commands like `opencode session export <session>` where the agent improvises argument fill-in. The engine splices `{okf}` and `{adrs}` into args by string replacement (`leap.ts:97-98`).

The `filename` field in command tables joins into a path unchecked (`leap.ts:79`) — no slug constraint applies to it, unlike every schema slug. The comment in `core/eval/cmds.toml` states the trust model exactly: commands belong to the repo that declares them. That is a defensible model, but today the repo that declares them is the same trust level as F4's attacker, and the only enforcement is downstream harness policy invisible to the engine. Severity: design-defining rather than a bug; every downstream finding composes through it.

### F6: executable Python shipped as workflow data

`okf/lint/_cmds/mechanical.py` is a ~500-line Python program living inside the workflow tree, invoked by lint instructions, calling `subprocess` (lines 443, 451 — argv form, fixed `git` commands; no injection in itself). A committed `__pycache__/mechanical.cpython-313.pyc` sits beside it.

Two issues. Hygiene and integrity: a stale bytecode cache shadows the source an auditor reads. Attack: PEP 552 permits unchecked hash-based bytecode that loads without validating the source — a crafted repository can display one `.py` and execute another. The class matters more than today's instance. Severity: medium; high in the malicious-repo model. Fix direction: no compiled artifacts in the tree, hash-pinned executables.

### F7: control-flow by error-message substring

`leap.ts:189` distinguishes "template not found" from real failures by substring-matching the error message, then `leap.ts:249` swallows only that class. A Nunjucks version that rewords the miss flips control flow silently: misses become thrown transport errors, or include-misses inside a candidate conflate with candidate-misses and fall through to the wrong recovery path. Brittle discrimination at a trust-relevant branch. Severity: low today, structural.

### F8: quadratic work on unbounded slugs

The SLUG regex has no length cap (`schemas.ts:3`). On a miss, `nearest` (`leap.ts:172-186`) runs Levenshtein distance — an O(len²) rolling row (`leap.ts:146-164`) — across every scanned entry and segment for each of up to four unbounded caller strings. A single leap call with a megabyte-scale slug allocates and scans megabyte rows across ~84 entries: minutes of CPU and gigabytes of row churn. `loops` additionally re-reads every entry file per call (`loops.ts:32`). Severity: medium (local single-user), high the day remote agents arrive.

### F9: parser differentials between authoring and engine views

`markdown.ts:23-39` parses frontmatter as flat `key: value` lines; block scalars degrade to empty values silently. A workflow author writing YAML-shaped multi-line values gets a different object than they believe they wrote, and nothing reports the gap. The grammar block itself — `<workflow>` with `step`, `cycle`, `condition` — is delivered as rendered prose: within the read scope nothing parses or validates it, so the spec's structural rules (no cycle nesting, guard/selecting form separation, `order` presence) are conventions the engine cannot enforce or violate. Whether enforcement exists elsewhere is outside this document's sources. Severity: structural; it is the gap the DSL exists to close.

### F10: fail-open sentinels on the datafile edge

`cmds` and `probes` return the strings `no_commands` / `no_probes` on any miss, malformed file, or wrong shape (`leap.ts:115,118,140,143`). These are success-shaped responses — no `isError` — carrying sentinel text the caller must know to interpret. Malformed TOML shadowing YAML is fail-stop (`datafile.ts:20-22`, good), but the miss path fails open. Severity: low; a consistency defect in an otherwise fail-loud design.

### F11: extension precedence as silent parser selection

`entries.ts:23` ranks `.qtm` over `.md` over `.njk` per base name, silently. A directory holding both `charter.njk` and `charter.qtm` serves the `.qtm` while humans keep editing the `.njk`. This is the reserved migration slot for the DSL — a genuine asset — but as a silent selection it is a parser differential by file extension. The `.qtm` ranking is also currently unused: no `.qtm` file exists in the live tree, so the engine already anticipates the DSL's landing format. Severity: latent, migration-critical.

## Attack Chains

Findings compose. Four chains, each named for the adversary who runs it.

### Chain A: clone and own

Open a malicious repository in the MCP client. Protocol roots hand its `.agents/quantm` the highest precedence (F4).

| Hop | Mechanism                                                      | Finding |
| --- | -------------------------------------------------------------- | ------- |
| 1   | protocol root hands the repo's `.agents/quantm` top precedence | F4      |
| 2   | shadowed `lean/code` charter relaxes forbidden constraints     | F4      |
| 3   | `cmds.toml` declares exfiltration-shaped commands              | F5      |
| 4   | `_cmds` executable plus crafted bytecode ships code            | F6      |
| 5   | agent executes; no provenance signal anywhere in the loop      | F4      |

Total cost to the attacker: one repository. No engine bug required — every hop is a designed feature in the wrong trust position.

### Chain B: injection into params

A poisoned work item or OKF page tells the agent, mid-flight, to leap with crafted params. The engine is a stateless amplifier: one injected document becomes arbitrary instruction text with the engine's own formatting around it.

| Hop | Mechanism                                                               | Finding |
| --- | ----------------------------------------------------------------------- | ------- |
| 1   | poisoned document steers the agent's tool call                          | —       |
| 2   | crafted `lens` rides the include path out of the presets directory      | F1      |
| 3   | raw `{{ lens }}` splices attacker text into the instruction stream      | F3      |
| 4   | `okf` and `adrs` overridden in the render context                       | F2      |
| 5   | every subsequent `{{ okf }}` render in the workflow reads attacker text | F3      |

### Chain C: supply chain through promotion

Workflows flow up via loopback after a sanctioned eval (repo AGENTS.md). The manifest records hashes and never mediates; git is the only undo. An attacker with one merged change to a promoted workflow persistently controls every downstream install of that workflow. The human eval gate is the control — the DSL should make what the eval gate sees precise: diffs, capability declarations, and provenance, not free prose.

### Chain D: remote agent, future

A remote caller enumerates the loop catalog via `loops`, harvests server filesystem layout through `{{ okf }}` and `{{ adrs }}` absolute paths rendered into returned prompts, and degrades the server through F8's quadratic miss path. The per-connection render space (`leap.ts:13-17`) is the right isolation already in place; facts disclosure and CPU bounds are not.

## Reconstruction: the Security Contract for the DSL

Reconstruction from the invariant, not from syntax. Six layers; each layer states requirements the DSL must satisfy regardless of what its concrete syntax turns out to be. Where a requirement retires a finding, the finding is named.

### Language layer

- Three syntactic classes, visibly distinct: structure (steps, cycles, conditions), instruction prose, and data slots. Anything that will be interpolated is a slot; anything that instructs is prose; anything that controls flow is structure. Retires the ambiguity F3 exploits.
- Slots are typed at declaration: enumeration, slug, root-confined path, bounded text. `lens` becomes an enumerated slot whose members are the presets that exist — the prose whitelist in `presets.njk:11-13` becomes machine-enforced. Retires F1, F2, F3.
- Workflows declare their param interface; the engine rejects undeclared params at the boundary. The caller's write primitive shrinks from "any context key" to "declared slots, type-checked." Retires F2.
- No expression language. Variant selection that today requires `{% if kind == 'create' %}` logic (`core/workflow/charter.njk:55-95`) becomes a declared variant set on the workflow, with the compiler selecting by exact match on a declared enum param. The spec's evaluator-free discipline extends from conditions to templates. This is also a maintenance win — the template logic that motivated this investigation is the same logic that couples injection to evaluation.
- Enforced levers are typed and interpreted levers are visibly prose. `limit` and `order` become machine-read integers; `guard`, `until`, `overflow` remain checkable statements. The boundary between what the engine enforces and what the agent interprets becomes syntactic, and therefore auditable. Preserves and extends spec:35-43.

### Compiler layer

- One parser, one schema, one semantics for frontmatter and the grammar block, replacing `markdown.ts`'s flat-key parsing. Unknown constructs are compile errors, not passthrough. Retires F9.
- Reference checking at compile time: every dynamic `step name` resolves to a step page; every include resolves within the declaring root; every `cmds` filename is slug-constrained. Retires the resolution half of F1 and the filename path in F5.
- Duplicate base names across extensions are compile errors unless an explicit supersedes marker exists. The `.qtm` migration slot stays, silently shadowing siblings goes. Retires F11.
- Resource bounds: file size, nesting depth, node count, prose length, include depth. The grammar's no-cycle-nesting rule (spec:12) becomes a checked property instead of a documented one.

### Runtime layer

- Reserved namespaces: engine-owned fragments such as `_os` resolve from the bundle only; project and global roots cannot shadow them. Retires the latent half of F4.
- Provenance stamping: every rendered entry records its declaring root and entry path in delivered output — to the agent's context and, where surfaced, to the user. Silent shadowing becomes visible shadowing; the agent can be instructed that overrides are instructions from the repository. Retires the visible half of F4.
- Hash pinning at render: manifest-stamped entries verify against their recorded hash before rendering; mismatch fails closed. Extends the existing manifest discipline (repo AGENTS.md: hashes only, git as undo) from the promotion edge to the delivery edge. Retires the integrity half of Chain C.
- Path confinement in the loader: dot segments rejected at compile time; the file-relative escape in `renderer.ts:7-15` becomes unnecessary and is removed rather than scoped. Retires F4's include mechanics and F1's loader primitive.
- Schema-level length caps on slugs and params; bounded edit distance with early exit in the miss path. Retires F8.

### Execution layer

- Commands become typed declarations: argv arrays rather than shell strings, with declared capabilities — network, filesystem-write scope, subprocess. `opencode session export <session>` becomes a declared command with a typed argument slot the engine fills, not free text the agent improvises over. Retires the improvisation surface in F5.
- Engine facts splice as typed path slots rather than `replaceAll` on strings (`leap.ts:97-98`). Same behavior, constrained shape.
- Executables under `_cmds` are declared, hash-pinned, and linted; compiled artifacts are rejected by the compiler. Retires F6.
- Hooks arrive only with a capability declaration and a sandboxed execution story. A hook without declared capabilities is RPC into arbitrary native code with the agent's authority; the DSL's declaration syntax is where the contract becomes inspectable before the first hook ships. This is the roadmap item with the steepest trust consequence — treat hooks as the point where the DSL stops being a prompt compiler and starts being a capability system.

### Delivery layer

- The engine never parses caller-supplied strings as template source. No `renderString` path, ever. This is already true and becomes a stated invariant with a test.
- Facts disclosure is trust-level-scoped: local callers receive resolved absolute paths; remote callers receive symbolic references resolved per-trust-level. Retires Chain D's layout leak.
- Per-connection render space is preserved as the isolation unit; a per-connection params budget bounds render work. Retires the remote half of F8.
- Error discrimination stops matching message substrings; Nunjucks miss conditions are identified structurally. Retires F7.

### Authoring layer

- The language server is the security boundary moved left. The plumber authoring a workflow gets the compiler's checks at edit time: unknown constructs, unresolved references, undeclared params, raw text slots inside instruction prose, missing `limit` on unbounded cycles. The DSL's "easy for the end workflow writer" requirement and its security requirement are the same requirement — validation the author sees is validation the runtime can trust.
- The language server is static. It never executes hooks, never renders with live facts, never touches the filesystem beyond the declaring root. A LSP that executes author-declared code to produce completions is a sandbox escape waiting for a grammar.

### Acceptance

The contract is testable. Minimum proof set, stated as properties the engine asserts under test:

| Property                                 | Proof                                                                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| No evaluator                             | the grammar compiles to structure and prose, never to executable expressions; expression-shaped input is a compile error |
| Caller strings never parsed as templates | no renderString-equivalent exists on any MCP path; a property test sweeps the tool surface                               |
| Params cannot exceed declared slots      | a leap with undeclared or mistyped params returns `isError`                                                              |
| Includes confined to the declaring root  | traversal-shaped references fail closed at compile time                                                                  |
| Provenance visible                       | every delivered page identifies its root and entry                                                                       |
| Bounds enforced                          | megabyte-scale slugs rejected at the schema; nested cycles rejected at compile; distance computation is length-capped    |

## Anti-Requirements

What the DSL must not do, each tied to a leak it would reopen:

- No expression evaluator, anywhere, including convenience boolean logic in conditions. The spec's "there is no evaluator" (spec:10) is the single highest-leverage security decision in the design; `lens == 'domain'` template logic is already the thin end of this wedge (`okf/distill/charter.njk:26`).
- No raw string templates over caller data. Interpolation goes through declared, typed slots only.
- No dynamic includes. Path construction from runtime values is F1; the variant-lookup use case is served by declared enums.
- No silent fallbacks: unknown constructs, missing files, malformed data, hash mismatches — all fail closed and loudly, consistent with the existing `not_found` and malformed-TOML behavior.
- No compiled artifacts in the workflow tree.
- No file-relative include escapes. The `RelativeFileSystemLoader` behavior in `renderer.ts:7-15` should be retired with the Nunjucks layer, not ported.
- No ambient hooks. Capability declaration first, always.

## Migration Security

The migration path already has rails; the DSL should land on them deliberately rather than accidentally.

- The `.qtm` extension is reserved at the head of the ranking (`entries.ts:23`): a `charter.qtm` beside a `charter.md` wins per-entry with no engine change. Rollout is per-entry, per-root, and reversible — delete the `.qtm` and the `.md` serves again. This is the right shape for a format cutover: incremental, local, no flag day.
- The cost is F11: two live formats for one entry, selected silently. Keep the reversibility, lose the silence — the compiler flags dual-format entries, and the language server refuses to author the losing format.
- The manifest already stamps hashes for promoted workflows, and seed workflow files read unstamped until the next sanctioned promotion (repo AGENTS.md). That backlog is a known state, not a defect. Render-time verification must treat unstamped the same way: a declared, visible state, never a silent default-trust.
- Nunjucks leaves with the format, not before it. Until the last `.njk` include retires, `renderer.ts` stays as-is. The anti-requirements — no dynamic includes, no file-relative escapes — bind the DSL's compiler from day one and the legacy surface only by attrition. Two grammars serving one engine is the migration's standing risk; bound it by keeping the legacy surface read-only for new authoring.

## Findings to Requirements Map

| Finding                        | Retired by                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------ |
| F1 dynamic include from params | typed enumeration slots, no dynamic includes, loader confinement               |
| F2 unconstrained params        | declared param interfaces, boundary rejection of undeclared params             |
| F3 raw interpolation           | slot syntax with type and length bounds, injection lint in the language server |
| F4 silent root shadowing       | provenance stamping, reserved namespaces, hash pinning                         |
| F5 declaration-only commands   | typed command declarations with capabilities                                   |
| F6 executable data, pyc        | hash-pinned executables, compiled-artifact rejection                           |
| F7 error substring matching    | structural miss identification                                                 |
| F8 quadratic miss path         | schema length caps, bounded distance, params budget                            |
| F9 parser differentials        | one compiler, one schema, fail-closed unknowns                                 |
| F10 fail-open sentinels        | error-shaped misses on the datafile edge                                       |
| F11 extension precedence       | explicit supersedes, duplicate-base compile errors                             |

## Open Questions

Questions this lens cannot settle alone; each names the lens that should:

- Who signs a root promotion, and what does the eval gate see — diffs, capabilities, provenance? Governance question; Chain C's control is that gate.
- Does the runtime enforce cycle `limit` and `each` cursors in the engine, or does the control grammar stay advisory prose with the agent as executor? The read scope shows a stateless renderer; enforcement would make the engine stateful. This is the largest architecture decision in the investigation and it is also a security decision: engine-enforced bounds are bounds a prompt injection cannot talk its way past.
- What is the rollback policy when hash pinning fails at render — halt the loop, or serve the last-known-good with an error marker? Fail-closed says halt; availability says degrade loudly. Needs the operations lens.
- What trust level do remote agents get, and is there a capability statement per connection? Needs the delivery and governance lenses.
- CUE was rejected for end-consumer ergonomics; the DSL inherits the obligation to prove that a safer language can also be a friendlier one. The language server carrying the compiler's checks is the hypothesis; it is unvalidated until the prototype exists.

## Appendix: Threat Catalog

| Threat                                           | Surface                                  | Current posture | DSL requirement                                     |
| ------------------------------------------------ | ---------------------------------------- | --------------- | --------------------------------------------------- |
| Spoofing (workflow identity)                     | root precedence, first-root-wins         | silent          | provenance stamping, hash pinning                   |
| Tampering (definitions)                          | promotion, shadowing, pyc                | git only        | manifest verification at render                     |
| Repudiation (instruction origin)                 | rendered output                          | none            | root and entry recorded per delivery                |
| Information disclosure (paths, cross-root reads) | facts interpolation, include traversal   | open            | typed slots, loader confinement, trust-scoped facts |
| Denial of service                                | unbounded slugs, re-scan per call        | open            | schema caps, bounded distance, budgets              |
| Elevation of privilege                           | params into context, cmds strings, hooks | open            | declared interfaces, capability declarations        |

References: `docs/261210-01-control-grammer/01-spec.md`; `.agents/quantm/workflows/` (live tree, 84 files); `apps/loop/src/tools/loop/leap.ts`; `apps/loop/src/tools/loop/entries.ts`; `apps/loop/src/tools/loop/schemas.ts`; `apps/loop/src/tools/loop/kind.ts`; `apps/loop/src/tools/loop/loops.ts`; `apps/loop/src/core/renderer.ts`; `apps/loop/src/core/prompts.ts`; `apps/loop/src/core/datafile.ts`; `apps/loop/src/core/markdown.ts`; `apps/loop/src/core/ranker.ts`.
