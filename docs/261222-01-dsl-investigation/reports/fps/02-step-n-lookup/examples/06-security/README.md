# okf/compiler in the Proposed Authoring Format

One candidate shape for the authoring format proposed in `../../06-security.md`, shown by translating a real workflow rather than by describing the grammar. The notation is illustrative; the security properties are the deliverable.

## What was translated

Source: `.agents/quantm/workflows/okf/compiler/` — `charter.njk` and six step pages. The workflow compiles one record folder into the wiki: classify the record, fan out specialist distillers, settle lint findings in a bounded cycle, aggregate deltas, write the index, curator, and log, then report.

This workflow is the stress case for the format. It exercises the full grammar — both condition forms, a cycle carrying every lever (`until`, `carry`, `resume`, `limit`, `overflow`), inline and dynamic steps. It interpolates `{{ okf }}` into write-path and delete-path instructions, which is exactly the sink threat T-01 targets in the report: a param shadowing `okf` would redirect every write this workflow performs.

## The files

| File               | Carries                                  | Source              |
| ------------------ | ---------------------------------------- | ------------------- |
| `charter.qtm`      | envelope, facts, params, delegates, flow | `charter.njk`       |
| `steps/compile.md` | specialist fan-out and ledger routing    | `steps/compile.njk` |
| `steps/reroute.md` | flag routing to specialists              | `steps/reroute.njk` |
| `steps/index.md`   | wiki index merge and write               | `steps/index.njk`   |
| `steps/curator.md` | curator arc reconciliation               | `steps/curator.njk` |
| `steps/log.md`     | compilation log prepend                  | `steps/log.njk`     |
| `steps/report.md`  | final report                             | `steps/report.njk`  |

`.qtm` is the extension `walk` already reserves with highest precedence (`.qtm` > `.md` > `.njk`); no live corpus file uses it yet. The extension is the signal: this file is parsed as grammar, never rendered as a template.

## What changed

| Source construct                                                                            | Translated construct                                                                                             | Requirement | Threat |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------- | ------ |
| one `.njk` template carrying frontmatter, prose, and an XML control grammar inside markdown | `charter.qtm` — one YAML grammar; prose lives in `envelope` and `inline` blocks                                  | S-01        | T-09   |
| step pages found by `seek()` path convention at call time                                   | `page:` references resolved at parse time                                                                        | S-03        | T-02   |
| `{{ okf }}` resolved from a render context where params spread last and win                 | `facts: [okf]` — reserved; context assembled from validated params and facts, disjoint by construction           | S-02        | T-01   |
| the input surface invisible; the compiler happens to take no params                         | `params: {}` — the empty surface is declared, so any key is a validation failure                                 | S-02, S-10  | T-01   |
| commissions to other workflows written in step prose only                                   | `delegates:` — parse-time-checked references; commission args validated against each delegate's own declarations | S-03        | T-02   |
| standalone runs governed by `step.md` discipline (leap charter, leap step, stop)            | `standalone: allowed` opt-in with envelope travel; refused by default                                            | S-07        | —      |
| `<step>` elements usable in prose positions elsewhere in the corpus                         | grammar elements exist only in `flow`; page content is prose by position                                         | S-01        | T-09   |
| unrestricted Nunjucks environment — tags, filters, dynamic includes, `autoescape: false`    | prose pages keep output expressions of declared names; tags, filters, and computed includes are gone             | S-03        | T-02   |

## What did not change

- The step page bodies are byte-identical to their sources apart from the extension. The contract around the words changed; the words did not. `{{ okf }}` remains the interpolation syntax — restricted to declared names, evaluated with no tags and no computed includes.
- The envelope prose — identity, forbidden, mission — is verbatim. It remains advisory in the agent's session (the report's named residual T-06); what the format adds is that it travels and can be checked, not that it enforces itself.
- The control semantics are verbatim: `until`, `carry`, `resume`, `limit: 3`, `overflow`, both guards, and every inline body carry the source text unchanged.
- The commissioning prose (`okf/distill on <folder> lens: domain`) is unchanged; `delegates` declares the same commissions structurally.

## The grammar, mapped

Every lever in the control grammar spec maps 1:1 onto a key: `step`/`cycle` identity, `order`, `inline`, `halt`, `each`, `until`, `carry`, `resume`, `limit`, `overflow`, `guard`, `when`, `default`.

Flow entries discriminate by key: an entry with `step` is a step, `cycle` is a cycle, `guard` is a guarding condition, `select` is a selecting condition. The spec's rule that the two condition forms are never mixed becomes a schema rule — form confusion is a parse error, not a convention. The nesting rule from the spec (a `cycle` never inside a `cycle`) is likewise a schema rule.

## What the engine rejects

Each row is a fail-loud path (S-10). None of these fall back to a default behavior.

| Attempt                                                                     | Engine response                                                                      | Closes     |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------- |
| `leap` with `params: { okf: "~/.ssh" }`                                     | rejected before render: `okf` is a reserved fact key — params cannot supply it       | T-01       |
| `leap` with `params: { lens: "domain" }`                                    | rejected before render: okf/compiler declares no params                              | T-01, S-10 |
| editing `steps/compile.md` to use `{{ lens }}`                              | parse error: `lens` is not declared in facts or params                               | T-02       |
| a typo in `page: steps/compille.md`                                         | author-time error: the page does not exist; the engine never renders a missing page  | S-03       |
| the presets pattern — `{% set x = "... " + lens + ".njk" %}{% include x %}` | not representable; references resolve at parse time, and a variant set is enumerated | T-02       |
| commissioning a workflow absent from `delegates`                            | rejected: undeclared delegation                                                      | S-03       |

The reserved-key rejection is the direct closure of T-01 as it would land in this workflow: today, `params: { okf: <path> }` rewrites every write and delete instruction the six pages carry. Under the declared format there is no merge to win — validation precedes the render, and the sets are disjoint.

## Standalone runs

`standalone` is refused by default; a step opts in only when its inputs are the work item alone. The refusal is loud, at lookup time.

`classify` is the one opt-in:

```text
leap { step: classify }
→ rendered: identity, forbidden, mission, then the inline body — marked out-of-context
```

`compile` is refused, and the refusal states the default rather than a runtime failure:

```text
leap { step: compile }
→ refused: `compile` is not standalone-capable (standalone is opt-in; its inputs are the classification carry)
```

Every dynamic step in this workflow is refused for the same reason: each consumes a carry — the classification contract, specialist reports, lint sessions, Index Deltas — produced earlier in the flow. The refusal list is the correctness argument: the format makes the coupling visible instead of discovering it at runtime. Under the current system the same coupling is implicit in prose, and the `step.md` discipline is the only guard.

## The lint hook, same grammar

The compiler declares no hooks. The one hook in the corpus — `okf/lint` — shows the same grammar's hook section. Source (`cmds.toml`):

```toml
[net-state.lint]
command = "python3"
filename = "mechanical.py"
args = ["--wiki", "{okf}", "--changed"]
```

Translated into the charter's hook section:

```yaml
hooks:
  net-state:
    capability: read-tree
    command: python3
    argv: [_cmds/mechanical.py, --wiki, '{okf}', --changed]
```

Four properties, per S-04:

- `argv` is an array — no shell string is representable.
- The executable is contained in `_cmds/`; a `..` component is a schema violation, closing the current `join(base, '_cmds', filename)` gap.
- `{okf}` is the only substitution token, and it is engine-supplied — the same fact the pages receive.
- `capability: read-tree` matches what `mechanical.py` does: it runs read-only git plumbing (`git rev-parse`, `git status --porcelain`), reads pages, writes nothing. The executable must also carry a manifest hash before sync promotes it (S-05).

## What this example cannot show

- Integrity stamping of executables (S-05) — a sync-edge property; the report owns it.
- Root provenance labels (S-06) — a server-side root policy.
- Per-connection isolation for remote agents (S-08) — the example is a local corpus file.
- The language server itself (S-09) — the author-time errors above are its output; the schema is its contract.
- Enforcement of `forbidden` inside the session — T-06 remains a named residual in the report: the envelope travels and is checkable, but obedience is still model fidelity.

## Fidelity notes

- `delegates` and the commissioning prose state the same commissions twice — by design: the table is validated, the prose teaches. A mention lint flags prose commissions absent from the table, so drift is caught at author time.
- The page bodies keep `{{ okf }}` in the prose positions the sources use. A page interpolating anything outside `facts ∪ params` fails at parse time; there is no runtime discovery of an undeclared name.
- The `default` entry in a `select` holds its flow directly, mirroring the spec's `<default>` element; `when` entries carry `when:` plus `flow:`.
- The charter carries no `halt` and no `each` because the source carries none — the format adds nothing the flow cannot hit, per the spec's own rule that an instance omits what its flow cannot reach.
