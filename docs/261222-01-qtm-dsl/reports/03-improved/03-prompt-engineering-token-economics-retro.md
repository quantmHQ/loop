---
title: 'Retro — prompt engineering & token economics vs the hand design'
description: 'My DSL against 01-design.md: agreements on the delivery contract, five constructs the hand design saw that I missed, the economics it never priced, and where I would still push back'
---

# Retro — prompt engineering & token economics vs the hand design

## Agreements: the delivery contract converged

Two designs built from different methods — mine from a delivery cost model, the hand design from construct analysis — landed on the same compiled shape. This convergence is the strongest signal in the comparison: the ABI is stable.

| Decision                | Mine                                                           | Hand design                                                                                         |
| ----------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Non-inline steps        | Empty element in the map, body in a JIT page                   | `inline = false` emits a self-closing tag plus a separate JIT prompt — same                         |
| `inline = true`         | Body sealed into the charter                                   | Body embedded in `<workflow>` — same                                                                |
| `match` at compile time | Failed match prunes the branch before delivery                 | Compiler substitutes only the matching branch — same                                                |
| Order                   | Synthesized from position                                      | Generated sequential `order` from `flow` list position — same deletion of manual numbering          |
| Blocks                  | Delimiter-wrapped prose sections                               | `block` with delimiter tags, emitted before `<workflow>` — same                                     |
| Module                  | One `.qtm` file = a directory of `*.qtm` files; flat namespace | Same, plus free file splitting inside the directory                                                 |
| Siblings                | `cmds.toml`, `_probes/`, `_cmds/` stay outside the grammar     | Same ruling, same reasons (install-first, flight invisibility)                                      |
| Evaluator               | None; guards are checkable statements                          | None; same non-goal                                                                                 |
| Slot injection          | Banned                                                         | Banned — with a marker exception for `spawn.params` and `state` (see divergence)                    |
| Dependencies            | Acyclic import graph                                           | Acyclic `mod` and `workflow` graphs                                                                 |
| Cycle rules             | No nesting, `overflow` pairs with `limit`, closure required    | Same, with the stricter rule that `until` and `limit`/`overflow` are required when `each` is absent |
| Selecting form          | `default` mandatory                                            | `default` mandatory                                                                                 |

One emission difference inside the agreement: my compiled artifacts carried identity headers (`# review`, `# ingest`); the hand design's carry none. Theirs is the stricter call under my own lens — the leap trace already names the step, so the header is rent (charter title) or once-cost (page header) that buys nothing the runtime does not already hold. I over-delivered identity; concede the deletion.

## What the hand design saw that I missed

### `state` — the carry is a symbol, not a sentence

The grammar prices `carry` as "state across the session or round boundary." I delivered it as a prose statement, grammar-faithful. The hand design promotes it to a declared symbol: `state "corrections" { type, description, default }`, anchored into the charter via `requires`, referenced by `cycle.carry` and `spawn.params`, closed transitively at the workflow boundary by invariant.

This was derivable from my sources — the grammar's carry lever and the eval system's per-step attribution both point at named state — and I missed it. The charter's vocabulary surface becomes explicit, checkable, and hoverable; a workflow's carried state is enumerated at the boundary instead of scattered through prose. The strongest single miss in my design.

### The reserved charter frame

The problem statement's compilation model names the charter's shape: "persona, `<forbidden>`, objective, blocks, `<workflow>`." I read that line as descriptive and made every frame section an opt-in `block`. The hand design read it as normative: `persona`, `forbidden` (list of strings), `objective` are workflow attributes with a fixed emission order, plus `state` anchors between objective and blocks.

The normative reading is correct — it was given to me in the problem statement. My opt-in reading produced a map-only charter for the worked example, which contradicts the model I was handed. This is a reading error, not an information gap.

### Matching-form conditions select branches, not whole constructs

My `match` prunes an entire condition — inclusion or exclusion. The hand design's matching form is a compile-time switch: `match = param.lens` with `when "changelog" { blocks = [...] }`, `when "diagnosis" { ... }`, `default { ... }` — one declaration holding every option, the compiler substituting the branch the caller's param selects.

This is the true shape of the include replacement. The flaw statement's own example — `'presets/' + name + '.njk'` — is a per-name block selection, which is exactly a value-branched match, not a presence check. My two complementary matches would express it clumsily and enumerate the options nowhere. I had the flaw's shape in the problem statement and translated it halfway.

### `spawn` is a graph node with a typed argument boundary

I stubbed `spawn` as a step attribute holding a prose handoff contract and deferred semantics. The hand design declares it as a top-level node: `workflow` target (creating GUI graph edges), `agent`, `model`, and `params` — an object of literals and `state`/`param` references, validated against the target workflow's declarations.

Two things I missed. First, the graph edge: spawn-to-workflow references make the node-and-edge graph the problem statement asks for; a prose attribute has no edge. Second, the param rendering: references become markers the flying LLM substitutes at call time. That is the cmds extension's hints pattern — args travel verbatim, resolved by the agent that holds the context — applied to delegation. I had the source and banned the pattern instead, ruling that params never enter prose at all. The hand design is more faithful to my own sources than my stricter reading.

### Composition: steps built from blocks

A step's instruction is `prompt` or an ordered `blocks = [...]` list. Shared fragments compose into step variants — the hand design's confirm-gate block appears in both validate steps. My steps hold bare prose only; fragment-level dedup does not exist in my language, so the copy-paste drift failure mode survives at the fragment level. Missed.

### Smaller structural calls

| Hand design                                                                   | What it buys that mine lacks                                                                                                                                                                        |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `flow = [ step.x, ... ]` reference lists                                      | Total file-splitting freedom; my positional spines forced "one workflow per file" — a constraint their model dissolves entirely                                                                     |
| `mod` namespacing (`mod.os.block.interpreter`) with a workflows-root boundary | Safe shared modules; my flat imports collide the moment two modules define the same block name — the repo's `_os/` shared fragments make this the real case, not a hypothetical                     |
| Options-coverage invariant                                                    | Every declared param option must have a `when` branch in any matching condition — the lying-branch inventory closes completely; my check stopped at "value in domain"                               |
| Unreachable-after-halt warning                                                | Dead flow entries flagged at compile time; I priced post-abort fallthrough in delivery but never warned on the source                                                                               |
| `delimiter = ""`                                                              | Unwrapped prose fragments — raw shared text without a fake tag                                                                                                                                      |
| `prompt = """..."""` uniformity                                               | No lexical prose rule; my "attributes lead, prose trails" needs a subtler lexer for the same expressiveness                                                                                         |
| Required `kind`                                                               | The launch contract is explicit at every boundary; I defaulted it — saving authoring characters at a metadata construct that costs zero delivery tokens, which is the wrong trade under my own lens |

## What I found that the hand design missed

### The budget law as an organizing principle

The hand design's compile-time/prompt-time table resolves _who_ handles each construct. It never states _what each costs at delivery_. Rent (charter, every turn), once (JIT page, at the step's turn, only on paths that reach it), free (metadata, compile-time, comments), dead (written, never delivered) — the four classes that decide every emission policy the two designs share. `step.inline` appears in their table as compiler behavior, not as a budget decision with a price.

### Dead prose, named and priced

The hand design implements the fix — self-closing tags, JIT pages — but never names the disease: the grammar's discard rule makes charter bodies prose the runtime refuses to read. The articulation matters because it is the argument for the emission policy, and it generalizes: any construct whose delivery is refused is deleted, not emitted.

### Flight economics

The ledger prices what the construct table cannot:

- A docs-mode flight of the worked example halts at `lint-docs` and pays zero page loads — pages load only on paths that reach them.
- `record-finding` is inline because it runs every cycle round; a non-inline page would re-fetch up to 20 times. The grammar's own example is economically coherent; the ledger says why.
- Rent dominates: ~86% of unique delivery in the worked example is charter. The budget law polices charter prose hardest because that is where the money is.
- All-inline counterfactual: four bodies move from once to rent — ~59 tokens × 40 messages ≈ 2.4k additional token-reads, for prose a halting flight never uses.
- Pruning beats interpolation economically: param-dependence by whole-construct pruning is statically priceable at authoring time; string interpolation makes the charter's delivery cost unpriceable. The hand design bans slot injection by rule; the ban also has a price, and stating the price is what keeps it from being renegotiated later.
- Context slope: the DSL's rent discipline is the authoring-side complement of the engine's JIT promise, and the eval system already measures it. The hand design never connects its language to the eval metrics that will judge flights of it.

### Tooling born from the price

Hover shows the symbol's budget class; over-paragraph `inline` bodies warn on rent bloat. Both are soft, warn-never-drop diagnostics — the cmds resolver's discipline, applied to the charter's budget.

## Where I would still push back on the hand design

- `state.type` algebra — `list(T)`, `map(T)`, `set(T)`, `object({...})` never delivers; the sources show no typed state consumer, and the anchor's value is carried by name and description. Types buy default checking and hover text — authoring value, not delivery value. I would cut the algebra to primitives, or cut it entirely.
- `param.default` (the attribute) — duplicates the matching form's `default` branch. The handoff example handles the omitted param through `condition.preset`'s default branch (the `lens_missing` block), which is the better mechanism: visible in the flow, priced as prose, addresses the caller. One behavior, two constructs — delete the attribute.
- Params optional by default — the common case (a required boundary input) must opt into `required = true`, while omission silently takes the optional path. Inverted failure economics: the cheapest failure is at the boundary with zero tokens spent, so required should be the default and optionality the declared exception. The hand design's graceful degradation is real — the `lens_missing` branch proves it — but it should be the explicitly chosen path, not the silent one.
- `spawn.model` pinning — a workflow pinning `"sonnet"` inside a spawn makes every parent flight's token and cost attribution multi-model. The eval system records model id and variant per run precisely because comparisons die without it. Not wrong — unpriced.

## What the divergence pattern shows

Three of my misses were information gaps: the real charter format's `<frame>`, `<engine>`, `<pages>` tags and the `_os` shared-fragment module are visible in the hand design's examples and absent from my sealed sources. Those explain the delimiter breadth and the namespaced `mod`.

Four were not: `state` was derivable from the grammar's carry lever, the reserved frame from the problem statement's own compilation model, branch-matching from the flaw's include shape, and param markers from the cmds hints pattern. Those are reasoning misses — I stopped at grammar fidelity where the sources pointed one construct further.

The hand design's misses run the other direction: it built the constructs and never priced them. The compiled outputs agree because both designs respect the same delivery contract; the difference is that one design can say what every construct costs, and the other cannot.

## Verdict

The hand design is the more complete language: `state`, node-shaped `spawn`, branch-matching conditions, step composition, and namespaced modules are five mechanisms my design lacks, and three of them I should have found. My design is the more complete economics: the budget law, priced flights, dead-prose deletion, and the pruning-versus-interpolation argument exist nowhere in the hand design, and every one of its emission decisions is better justified by them.

The synthesis is mechanical: take the hand design's constructs, price them with my ledger. Hover shows budget class; `inline` bodies warn on rent; params fail loudly at the boundary by default; `param.default` and the `state` type algebra are deleted as duplicate or delivery-free constructs; spawn pins carry an eval-attribution cost note. The charter frame stays reserved — the hand design read the given model correctly where I read it loosely.

## References

- `docs/261222-01-qtm-dsl/reports/03-prompt-engineering-token-economics.md` — my design
- `docs/261222-01-qtm-dsl/reports/examples/03-prompt-engineering-token-economics/budget.md` — my priced example
- `docs/261222-01-qtm-dsl/01-design.md` — the hand design
