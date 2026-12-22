# Worked Example — Security Lens

`okf/compiler` translated into the proposed `.qtm` format, plus the prompts the engine renders from it. A document to reason with, not code to run.

## Files

| File                        | What it is                                                                 |
| --------------------------- | -------------------------------------------------------------------------- |
| `okf/compiler.qtm`          | charter and all step pages, one co-located unit (source of truth)          |
| `rendered/charter.md`       | what `leap okf/compiler` delivers                                          |
| `rendered/step-classify.md` | what `leap okf/compiler step=classify` delivers — inline step, param bound |
| `rendered/step-compile.md`  | what `leap okf/compiler step=compile` delivers — dynamic page, facts bound |
| `rendered/step-route.md`    | what a settle-cycle round delivers — cycle context, carry re-entry         |

## How to Read It

The source is data: a closed vocabulary (`workflow`, `section`, `flow`, `step`, `cycle`, `condition`, `when`, `default`, `page`) over markdown text. The renders are emissions of that data through one renderer. What a designer hovers is byte-identical to what the agent receives — same render path, no designer-only mode.

The example leap carries `params: { folder: docs/261212-05-ratelimit-guard }`; that value is this example's chosen input, nothing more. `{fact:okf}` renders to `.okfs`, this repository's OKF store; fact values resolve per connection in a real install.

## Requirements Demonstrated

| Artifact                                     | Requirement | What to check                                                                              |
| -------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------ |
| `okf/compiler.qtm` frontmatter               | R3          | `folder` declared (kind, required, ask line); `facts: okf, adrs` reserved                  |
| single `.qtm` unit                           | R8          | one manifest stamp covers the flow and every page it can deliver                           |
| no `{% %}` anywhere                          | R1          | nothing in the file executes; the parser is the only program                               |
| `{ "<root-slug>": ... }` in the compile page | R2          | brace prose is not hole-shaped; only `{param:x}` / `{fact:x}` bind                         |
| `<page path>`, `<root-slug>` prose           | R2          | runtime placeholders stay prose; values are never re-scanned                               |
| `rendered/charter.md` envelope               | R4          | markers (`workflow`, `section`, `flow`) emitted by the engine, `root="project"` provenance |
| `rendered/step-classify.md`                  | R5, R10     | inline body rendered alone; delivery is per-step                                           |
| `rendered/step-compile.md`                   | R3          | `{param:folder}` bound once, single-pass, into every occurrence                            |
| `rendered/step-route.md`                     | R10         | cycle round re-entry reteaches carry and resume from the AST                               |

## The Injection Boundary, Concretely

The compile page carries prose a naive grammar would trip on: `{ "<root-slug>": { "<child-slug>": {} } }`, `<page path>`, and fenced markdown containing `<name>` and `<description>`. The lexer promotes only closed-vocabulary elements and exact hole shapes; all of that stays text. A carry value re-entering a round is substituted never — the engine emits it verbatim inside engine chrome, and control-vocabulary words appearing raw inside a body are a lint error, not a parse.

That is the grammar-injection guarantee. The findings relayed verbatim through `route` remain semantically persuasive — that residual is owned by discipline, not by the format.

## Params: the Engine Sees Them

`folder` is declared, so the engine can validate it, bind it, and ask for it when missing. The corpus's optional-param case migrates the same way — `lean/handoff`'s `lens`, today a free param concatenated into an include path:

```text
params:
  lens: word, optional, oneof: changelog|diagnosis — the handoff lens
```

The engine gains the blindness fix (it can see and echo the optional param) and loses the traversal channel (the value can no longer steer a template path). The preset bodies become statically enumerated page variants — closed, hoverable, stampable.

## Hooks: the cmds Migration

`okf/lint/cmds.toml` today — a TOML table whose `filename` and `args` fields are joined into executable paths pushed at the agent:

```toml
[net-state.lint]
command = "python3"
filename = "mechanical.py"
args = ["--wiki", "{okf}", "--changed"]
```

In the proposed format the same capability is a hook reference — installer-granted, argv-list only, payload hashed by the manifest:

```text
<hook name="lint-page" step="net-state">
  run: python3 _cmds/mechanical.py --wiki {fact:okf} --changed
</hook>
```

The workflow names the hook; the registry resolves what it runs. A repository can reference `lint-page`; it cannot define it.

## Round Semantics

`round="2"` on the route render is proposed semantics, not shipped behavior: the engine counts step deliveries per cycle, so the round attribute is delivery metadata, not session state the engine invents. The carry and resume lines echoed in the envelope are the cycle's declarations read from the AST — the reteach on re-entry, which is the engine's reason to exist.
