---
title: 'qtm DSL — developer experience retro'
description: 'My 06-dx design against the hand-designed 01-design.md: agreements, divergences, what the hand design sees that I missed, and what I found that it missed.'
---

# 06-dx retro — my design against the hand design

## Agreements

Both designs start from the same reading of the brief and land on the same skeleton. Convergences, arrived at independently:

| Decision             | Both designs                                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surface              | HCL-family `kind "name" { ... }`, `#` comments, list literals                                                                                                                                     |
| Module               | one `.qtm` file ≡ a directory of `*.qtm` files, one flat namespace, multiple workflows per module                                                                                                 |
| Composition boundary | cross-module via a named module declaration with a relative path, qualified references, acyclicity enforced                                                                                       |
| No expressions       | compile-time selection is exact literal matching; prompt-time judgment is charter-language prose; the phase is readable off the keyword                                                           |
| Order                | compiler-assigned from position; manual renumbering is gone                                                                                                                                       |
| Delivery             | `inline` lever — `false` withholds the instruction into a JIT page keyed by name, `true` embeds it; compiled dynamic steps are bodyless, exactly the form the eval loop's own workflow block uses |
| Conditions           | form mixing is an error; the selecting form requires `default`; first match in declared order                                                                                                     |
| Cycles               | no nesting, transitive through conditions, error severity                                                                                                                                         |
| Presets              | named `block` declarations referenced by symbol, wrapped in delimiter tags — dynamic path concatenation has no surface left to live in                                                            |
| Step integrity       | non-empty instruction required; empty stubs are an error                                                                                                                                          |
| Charter emission     | persona → `<forbidden>` → objective → blocks in declared order → `<workflow>`; the grammar's XML survives as the compiled control map                                                             |
| Caller contract      | params validated at compile time; launch metadata carries the boundary                                                                                                                            |

The failure-mode tables became the invariant catalog in both — the shared instinct that the spec's own tables are the test plan.

## Divergences

| Topic            | Mine                                                                                                      | Hand design                                                                                                                | Assessment                                                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Composition      | nested declarations plus `run "name"` reference entries — two forms, the grammar's tree readable in place | flat declarations only; `flow = [ step.draft, cycle.write_steps ]` reference lists — one form, the tree expressed by lists | theirs is more uniform; mine is more faithful to the grammar's nested shape. Two forms for one relation is a real cost in mine               |
| Reference syntax | quoted names, `run "ingest"`                                                                              | kind-qualified refs, `step.draft`                                                                                          | theirs makes wrong-kind references unrepresentable — the parser knows what a flow slot accepts                                               |
| Name uniqueness  | one global namespace, duplicate names are E2                                                              | `(kind, name)` pairs unique; `spawn "lint"` and `workflow "lint"` coexist                                                  | theirs needs the kind qualification but allows more names; my E2 is stricter than necessary                                                  |
| Payload          | a body zone with heredocs — the payload is visually the point                                             | `prompt = """..."""` — everything is an attribute                                                                          | theirs has fewer zones and one string form; mine bought salience at the cost of a second syntax                                              |
| halt             | placement lever on entries and nested declarations — per-instance, the grammar's own shape                | declaration attribute plus an unreachable-flow-after-halt warning                                                          | mine is more faithful to instance-level halt; theirs is simpler and adds a check I lack                                                      |
| Launch mode      | `mode`, optional, defaults to `agent`                                                                     | `kind`, required                                                                                                           | required is the stronger boundary; defaults hide the contract. Their name collides with the head-class vocabulary, mine renamed to avoid it  |
| Param placement  | nested in the workflow — sibling workflows redeclare shared params                                        | module-level, exposed per workflow via `requires`                                                                          | theirs composes; mine re-introduces the duplication the DSL exists to remove                                                                 |
| Param typing     | `type = string \| number \| boolean`                                                                      | no types; `options` — an enum list                                                                                         | every param in the sources is a string and match keys are strings; my types answer a question nothing asks, and I lack `options`             |
| Param matching   | `match = { preset = "strict" }` scattered on entries and includes                                         | a third condition form — `match = param.lens` with `when "<value>"` branches                                               | theirs is a named, reusable node with branch-completeness checking; mine scatters the same power with weaker checks                          |
| cmds and probes  | declarations inside the language, compiled to the sibling files                                           | outside `.qtm` source, ignored by the prompt compiler                                                                      | theirs is the correct compiler boundary; see below for where mine belongs                                                                    |
| overflow         | typed as an enum `halt \| escalate \| degrade`                                                            | a charter-language statement                                                                                               | the grammar's own example — `overflow="escalate remaining unreviewed files to human reviewer"` — is a statement; my enum is a fidelity error |

## What the hand design sees that I missed

- `state` and `requires` — the largest miss. Typed vocabulary anchors shared across steps, cycles, and spawns; `carry = state.pages_written` upgrades the grammar's prose carry into a typed reference; `requires` closes every anchor at the workflow boundary with five invariants. My design left carry as a free string and had no anchor mechanism at all.
- `spawn` as a typed edge — `workflow`, `agent`, `model`, `params` validated against the target workflow's declarations. Four cross-workflow invariants mine cannot express, plus a graph edge the GUI can navigate. Mine treated spawn as a prose payload and punted.
- The trigger-location rule — the same workflow flies inline as a flow reference and delegated as a spawn reference; isolation is a property of the edge, not just the node. I fixed launch mode on the declaration.
- Launch addressing — module slug to loop key, `<module>` or `<module>/<workflow>`, duplicates rejected at scan. I had the engine's `{name}/{routine}` resolution in my sources and still deferred it as compiler business.
- Module hygiene — subdirectories are separate modules; `<name>.qtm` beside `<name>/` is a compile error; `mod.src` must resolve within the workflows root. I left all three unstated.
- Cycle lever coupling — `limit` and `overflow` require each other; a cycle without `each` must define `until`, `limit`, and `overflow`, as errors. I had one warning and no pairing rules.
- Branch completeness — every option of a matched param has a `when` branch. My scattered `match` lever has nothing to check completeness against.
- Step composition — `prompt` or `blocks`, mutually exclusive, so shared step variants compose from shared blocks. My design duplicates payload text across step variants; I solved sharing at the workflow level only.
- Condition arm identity — `when "<name>" { guard }` gives every arm a stable label for outline and GUI; my arms are labeled by guard prose.

## What I found that the hand design missed

- The editor service layer. The hand design names LSP hover, go-to-definition, find references, and rename as a goal and designs none of them. My report specifies hover content per construct — levers document their own failure modes, references show kind, definition site, and payload first line — the completion taxonomy per context, semantic tokens with markdown injection inside payload strings so prose reads as prose while the file parses as language, folding, outline, and the formatter's two rules: canonical lever order, never reordering entries, because position is meaning.
- Inlay hints for the computed `order`. Both designs generate order; neither the hand design nor the grammar shows it back. The number the flight will see, rendered after each entry, renumbering live under pruning — `order` becomes a view instead of a source fact.
- Compile preview — pick params, see the pruned charter exactly as a caller receives it. The param-matching machinery is invisible to authors without it.
- Rename across modules as workspace edits — import-qualified references update in importing modules; the `fly`-duplicated class of workflows renames in one stroke. The hand design has the reference graph but not the edit semantics.
- The name grammar — `^[a-z][a-z0-9-]*$`, the repo's own slug rule; the hand design never states what a name may contain.
- Severity rationale — errors are the static form of the grammar's fail-loudly; warnings are the cmds resolver's warn-and-never-drop lifted to diagnostics. The hand design assigns severities without the contract behind them.
- Sidecar serving. The rebound-binding failure is real and recorded — a first-cut cmds table keyed a step that was not a charter step. The hand design ignores sidecars entirely; my design absorbed them into the compiler, which over-reached. The correct home is the layer between: a language server that also parses `cmds.toml` and `probes.yaml` and checks their step keys against the symbol table, leaving the compiler's boundary untouched.
- Per-placement halt — the grammar's halt is instance-level, and the eval loop's XML relies on it; the hand design's declaration-level halt cannot express one step that halts in one branch and not another without splitting the declaration.

## Verdict

The hand design is the better language; mine is the better editor contract for it. The merged design takes the hand design's skeleton — flat kind-qualified reference lists, `state` and `requires`, typed spawn edges, the three-form condition, options params, required `kind`, the module and addressing rules — and hangs my service layer on it: hover documented from the failure-mode tables, completions per slot, inlay order, compile preview, the formatter's order-preserving rules, workspace rename, and the language server's sidecar cross-checks. What I would keep from mine beyond the services: per-placement halt alongside the unreachable-flow warning, and the slug name rule.
