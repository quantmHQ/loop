---
title: 'retro — the distributed-systems design against the hand-authored spec'
description: 'Where 04-distributed-systems.md and 01-design.md independently agree, where they diverge, what each missed, and the merged shape — read through partition boundaries and failure modes'
---

# Retro — the distributed-systems design against the hand-authored spec

Two designs of the same problem, from the same sources, under the same boundary. This retro compares `04-distributed-systems.md` (mine, distributed-systems lens) against `01-design.md` (hand-authored spec) and rules on the divergences.

## The shared spine

Independently, both designs reached the same load-bearing conclusions. The agreement is itself a finding: given the four flaws and the compiler boundary, the solution space is narrow.

| Conclusion                       | Both designs                                                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| the four flaws are one diagnosis | implicit protocols discovered at flight time, the most expensive node                                                       |
| module shape                     | HCL-inspired `kind "name" {}`, flat namespace, single file ≡ directory of `*.qtm`                                           |
| the plane split                  | identical construct lists: `import`/`block`/`param` compile-time; `guard`/`until`/`each`/`carry`/`halt`/`spawn` prompt-time |
| order                            | derived from composition position, never authored                                                                           |
| no evaluator                     | `match` is exact literal equality in the compiler; guards stay charter-language prose                                       |
| outputs                          | charter prompt, JIT step prompts, launch metadata — the model's three artifacts                                             |
| blind flight                     | enforced by emission: `inline = false` withholds step content, leap serves pages on demand                                  |
| cycle nesting                    | statically rejected, not linted in prose                                                                                    |

The shared spine says the given boundary did its job: the constraints determined the architecture. The divergence is all in the second-order decisions.

## The sharpest divergence — what a module is

`01-design.md`: one module may declare multiple `workflow` blocks sharing steps, state, and blocks. Flaw 3 is fixed by module-level sharing — `create_loop` and `refine_loop` are two workflows in one module over a shared declaration set.

Mine: one workflow per module. Flaw 3 is fixed by `match` — the modes are branches of one control map, and the compiler specializes per launch params.

The distributed-systems reading: their module is a multi-endpoint service; mine is a single endpoint with param-selected behavior. The question that decides it is not taste but addressing — what the launch protocol can carry.

The engine's launch protocol today is `leap { name, routine, step, params }`, and the scan/loops/leap machinery keys entries on module paths. A module with three workflows has three launchable surfaces behind one address. Their design does not say how the router addresses the second workflow: the leap schema has no workflow slot, and `scan()` has no intra-file entry unit. Routing by description match is content search, not addressing — a second workflow becomes reachable only by luck of BM25 ranking.

Mine rides the existing protocol: one module, one workflow, and mode multiplicity lives in the `params` slot the leap schema already carries. The cost is real: workflows that differ in kind, persona, or forbidden contract cannot share a module, because those attributes live on the single workflow declaration. Their `create_loop`/`refine_loop` — two interview flows with different forbidden lists — cannot be expressed as param branches of one map without contortion.

Ruling: both mechanisms are needed, and neither design admitted it. Sharing across contracts wants multiple workflows; addressing wants one launchable workflow per module. The consistent merge: one _launchable_ workflow per module — the module is the address — plus non-launchable workflow declarations usable only as `spawn` targets, which are addressed by symbol, not by leap. Their `lint` workflow, reached only through `spawn "lint"`, already has exactly that shape. Their `create_loop`/`refine_loop` pair wants two modules with an import between them — the mechanism both designs already have. The unstated rule in their design — "extra workflows are spawn-only" — would close the addressing gap without a protocol change.

## Match — param-bound branches vs. equality maps

Their matching form binds one param and enumerates values: `match = param.lens` with `when "changelog" { … }`, `when "diagnosis" { … }`, `default`. Mine put an equality map on the branch: `when match = { mode = "docs" } { … }`.

Their form is better on three counts:

- Exhaustiveness is checkable. Their invariant — a required param with options must have every option covered by a matching condition — is an interface-completeness check mine lacks entirely. A caller value with no branch is a silent dead flight in my design.
- The branch names are the param's values, which is what the author is actually enumerating. My equality maps re-declare the key on every branch and invite drift between the map and the declared param.
- It reads as what it replaces: the `{% include 'presets/' + lens + '.njk' %}` pattern is one param selecting one preset. Their form is that pattern, declared.

My form's only advantage — multi-key conjunction (`{ mode = "docs", depth = "shallow" }`) — is expressible by nesting two match conditions, which is also clearer to read. Ruling: adopt theirs, keep my pruning semantics — the compiler collapses the resolved branch before the flight exists, and the flight sees consequences, not knobs.

One placement critique of theirs, grounded in the sources: their compiled output emits the matched block inside `<workflow>` — a prose `<preset>` element among the steps. The grammar's workflow block holds `step`, `condition`, `cycle`; the eval frontier machine and branch inventory walk exactly that content model. A prose island in the map changes the content model of the one block the machine layer parses. Matched prose belongs in the charter's blocks section, where every other prose block lands; matched flow belongs in the map. Their `when "<value>" { flow or blocks }` needs the same split — flow branches collapse into the map, block branches hoist to the charter body.

## State — the contract mine skipped

Their `state` kind declares the payload a cycle carries: `state "pages_written" { type = list(string), default = [] }`, with `carry = state.pages_written`. Mine kept the grammar's prose carry — `carry = "accumulated findings across files"` — and typed nothing.

The enforcement question decides how much of theirs to adopt. There is no runtime and no evaluator, so a `list(string)` annotation on data the LLM produces and consumes in flight is checked exactly once: `state.default` against `state.type`, at compile time. Everything after that is documentation. That is still worth having — the carry contract is the cycle's handoff protocol, and a declared shape beats a prose sentence for the reader and for LSP hover — but the full HCL type algebra (`list`, `map`, `set`, `object`, nested) buys nothing the checker can honor. A payload schema the consumer cannot be held to should stay small: description, a simple type, a default.

Ruling: adopt the concept — `state` declarations with `carry` as a reference, not prose. The cycle's rounds and session boundaries gain a declared protocol instead of an implicit one. Trim the type algebra to what compile-time checking can actually validate. Their rendering rule — state renders where referenced, so the charter's `cycle.carry` carries the declared description — is right and preserves the grammar's read.

One rule of theirs to correct from the sources: their cycle makes `carry`, `limit`, and `overflow` required on every cycle. The landed `core/eval` charter runs `<cycle name="probes" each="…" carry="…">` with no `limit` and no `overflow` — closed by each-exhaustion, which the grammar names as the closure authority when `until` is omitted. A cycle over a bounded `each` is bounded by construction; `limit` is load-bearing exactly when `each` is absent. The strict rule should read: `limit` and `overflow` required when the cycle has no `each`; optional otherwise. Their blanket requirement rejects a charter that already flew.

## Spawn — flow node, not step lever

Their `spawn` is a named declaration composed in the flow list: `spawn "lint" { workflow = workflow.lint, agent = "charter-linter", model = "sonnet" }`. Mine made spawn a lever on a step — a step whose prose happens to delegate.

Their partition is the better one. Delegation is structure, not instruction: the edge from one workflow to another belongs in the control map where the compiler can resolve it, not inside a prompt the LLM interprets. Their `agent` and `model` attributes lift harness selection out of prose — the same discipline the cmds extension applied to paths: engine-held facts declared, not narrated. And their isolation rule — `workflow.*` references stay inline, `spawn.*` references open a fresh context — makes the context boundary a declared property of the map position.

Two gaps both designs share. Neither covers the dynamic target: `core/eval`'s fly step launches a loop named at runtime by the caller, which is a param reference, not a declared symbol. Mine allowed param-symbol spawn targets but punted the checking; theirs allows only intra-module `workflow.*` refs. And their invariant "acyclic `import` and `workflow` graphs" is the one mine missed — my step-lever spawn could target its own module and loop forever; their graph acyclicity rule kills that class. Ruling: adopt their spawn shape, add the target algebra both designs owe: static intra-module symbol, static cross-module import, or param reference resolved per compilation.

## Emission — the vocabulary the flight already reads

Their compiled charter emits persona and objective as plain text, `forbidden` wrapped with bullet lines, and each block under its declared `delimiter` — `<frame>`, `<engine>`, `<preset>`. Mine wrapped every section in its own tag.

Theirs is protocol-preserving: the current charters speak in semantic tags (`<engine>`, `<frame>`), and the delimiter attribute lets the compiled output keep speaking them. Re-tagging the charter vocabulary — my `<block name="engine">` — changes a protocol no consumer asked to change. Their `delimiter = ""` for unwrapped prose covers the confirm-gate fragments that read as sentences, not sections. Adopt theirs outright.

Their JIT pages are bare prompt text; mine added frontmatter and a wrapping tag. The leap protocol keys pages by step name, not by page furniture. Theirs is leaner; the wrapping is emission convention the model already leaves open. Their `step.blocks` — a step whose instruction is an ordered list of shared blocks, mutually exclusive with `prompt` — is the fix for copy-paste drift across step variants, and it is a genuine miss in mine: my single-heredoc steps would duplicate shared instruction prose, the exact sin the design exists to kill. Adopt.

## Import — alias namespace vs. explicit symbol list

Theirs: `import "../_os" as os`, symbols referenced as `os.block.interpreter`. Mine: explicit symbol lists, unqualified names.

Their alias carries origin provenance in the name — hover and go-to-definition know the module without a table lookup, and collisions are impossible by construction rather than by invariant. For a shared runtime fragment library like `_os/`, theirs reads correctly. Mine makes each imported edge individually greppable and breaks loudly on rename — but their alias breaks loudly on rename too, at the reference site, which is just as good.

Ruling: adopt the alias form. Keep one rule of mine theirs lacks: the import graph is closed under `workflows/` — an import that escapes the tree is a compile error, because the module graph is the one boundary the engine walks.

## The boundary — datafiles in or out

Mine absorbed `cmd` and `probe` declarations into the module and added datafile emissions to the compiler's outputs. Theirs leaves `cmds.toml` and `probes.yaml` untouched — the module covers prompts and metadata, exactly the given model's three outputs.

The honest score: mine overreaches the stated boundary — the compilation model names three artifacts, and a fourth emission family is scope the task never granted. Theirs under-covers the flaw analysis — the step-name keying of `cmds.toml` tables is an implicit cross-file protocol, and a `spawn` or `step` referencing a cmd alias that does not exist survives to flight time in their design exactly as it does today.

The middle path both designs missed: the compiler reads the sibling datafiles as adjacent inputs and validates the cross-references — every cmds table key resolves to a step in the module, every `probe` request is single-line — without ever writing them. Validation without emission keeps the three-output boundary and closes the implicit protocol. The one-writer rule stays with the engine's read-time resolvers, as the cmds design ruled.

## What each design missed

| Missed                                       | By mine                                                   | By theirs                                  |
| -------------------------------------------- | --------------------------------------------------------- | ------------------------------------------ |
| typed carry contract                         | yes — prose carry only                                    | no — `state` present                       |
| step-level block composition                 | yes — single heredoc per step                             | no — `step.blocks`                         |
| exhaustiveness of match coverage             | yes                                                       | no — invariant stated                      |
| spawn/workflow graph acyclicity              | yes                                                       | no — invariant stated                      |
| named `when` branches for coverage addresses | yes                                                       | no — `when "<name>"`                       |
| multi-key match                              | no — equality maps                                        | yes — single-param only                    |
| dynamic spawn targets (the eval case)        | partially — param refs, punted checking                   | yes — intra-module only                    |
| the launch-addressing question               | no — one workflow per module                              | yes — multiple workflows, no address       |
| workflow block content-model purity          | no — matched flow only                                    | yes — prose `<preset>` inside `<workflow>` |
| compile timing                               | no — ruled compile-at-leap from the cmds read-time ruling | yes — unstated                             |
| install/override and adopter edit protocol   | no — sketched via root precedence                         | yes — unstated                             |
| probes flight-invisibility under compilation | no — stated as an emission rule                           | yes — probes out of scope entirely         |
| cmds/probe cross-reference checking          | over-reached — absorption                                 | yes — untouched                            |
| each-bounded cycles need no `limit`          | no — optionality kept                                     | yes — `limit` required everywhere          |

## The merged shape

From theirs, into mine:

- `state` declarations with `carry` as a reference; a trimmed type surface
- `spawn` as a first-class flow node with `agent`/`model` attributes; workflow-graph acyclicity with it
- `match = param.<name>` with value-keyed `when` branches and the exhaustiveness invariant
- `block.delimiter`, preserving the charter's existing tag vocabulary
- `step.blocks` — instruction composition from shared blocks
- aliased imports with origin provenance in the name
- the workflow's explicit `params = [ param.* ]` interface list
- required `kind` and `description` (both designs already agree)

Kept from mine:

- one launchable workflow per module — the module is the leap address; extra workflows are spawn-only
- match pruning collapses the branch before the flight; prose hoists to the charter body, never into `<workflow>`
- compile at leap, install copies as-is — the cmds design's read-time ruling, applied to the module
- the module view / launch view split — LSP and coverage read the module view; the flight reads the launch view
- each-bounded cycles close by exhaustion; `limit` required only when `each` is absent
- datafile validation without emission — the compiler checks the sibling protocols it does not write
- persona, `forbidden`, and objective required on every workflow

Both designs still owe:

- the dynamic spawn target algebra — static, imported, and param-referenced, each with its checking rule
- the adopter story — source-level override via project-root precedence, stated, not sketched
- compiled-artifact materialization and its cache key — `(module hash, params hash)` is the natural unit

## Verdict

The hand-authored spec is the better language; the distributed-systems design is the better protocol analysis. Theirs wins the construct surface — state, spawn, match form, blocks, delimiter — every second-order decision that shapes what authors write. Mine wins the boundary reasoning — addressing, compile timing, content-model purity, each-bounded cycles, datafile scope — every decision about what crosses which edge when.

The strongest single finding of the comparison: the two designs fail differently. Theirs fails closed at the language level — richer constructs, weaker protocol guards. Mine fails closed at the protocol level — strict edges, poorer constructs. A compiler needs both halves, which is why the merged shape takes the constructs from one and the rulings from the other.

The strongest single finding about the process: the given boundary did its job. The compile-time/prompt-time plane split, the no-evaluator rule, and the blind-flight constraint produced identical architecture in both designs independently. Where the boundary was silent — addressing, timing, emission vocabulary, datafile scope — the designs diverged, and every divergence traces to an unstated constraint, not to taste. The next iteration of this design should state those four constraints before it draws another construct.

## References

- `01-design.md` — the hand-authored specification
- `04-distributed-systems.md` — the distributed-systems design
- `04-distributed-systems-example/` — the worked example
- `docs/261210-01-control-grammer/01-spec.md`, `docs/261215-02-cmds-tools-dir/`, `docs/261214-02-loop-eval/` — the sources both designs worked from
