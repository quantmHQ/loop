# The unified example as a .qtm module

Source: the control grammar's unified example (`docs/261210-01-control-grammer/01-spec.md`), and nothing else. The conditions it leaves unnamed get names here — the flat namespace requires one symbol per declaration, and the names double as diagnostic anchors.

## Files

| File                   | Role                                                                          |
| ---------------------- | ----------------------------------------------------------------------------- |
| `review.qtm`           | the module source — the whole workflow in one file                            |
| `compiled/charter.md`  | the compiled charter prompt (what the flying agent reads at session start)    |
| `compiled/steps/*.md`  | the JIT step prompts — one per step with `inline = false`, keyed by step name |
| `compiled/launch.toml` | the launch metadata (MCP caller surface)                                      |

The `compiled/` tree is illustrative build output. In the product it is rendered into `dist/`, never committed — derived content is build output, not a copy.

## The mapping

| Source declaration                                                                   | `in`             | Compiled to                                                       |
| ------------------------------------------------------------------------------------ | ---------------- | ----------------------------------------------------------------- |
| `workflow "review"`                                                                  | —                | `launch.toml` + the charter skeleton                              |
| `block "persona"` / `"forbidden"` / `"objective"`                                    | `review`         | delimiter-wrapped sections 1–3 of the charter                     |
| `step "ingest"`                                                                      | `review`         | empty tag in the map + `steps/ingest.md`                          |
| `condition "diff-scope"` (selecting) + `when "docs-only"` + `default "code-changes"` | `review`         | prompt-time `<condition>` with `<when>`/`<default>` in the map    |
| `step "lint-docs"`                                                                   | `docs-only`      | body sealed in the map (`inline = true`, `halt`)                  |
| `step "index-targets"`                                                               | `code-changes`   | empty tag + `steps/index-targets.md`                              |
| `cycle "audit-files"`                                                                | `review`         | `<cycle>` with `each`/`until`/`carry`/`limit`/`overflow` verbatim |
| `step "inspect-file"`                                                                | `audit-files`    | empty tag + `steps/inspect-file.md`                               |
| `condition "unreadable"` (guarding)                                                  | `audit-files`    | prompt-time `<condition guard>` in the map                        |
| `step "escalate-unreadable"`                                                         | `unreadable`     | body sealed in the map (`inline = true`, `halt`)                  |
| `step "record-finding"`                                                              | `audit-files`    | body sealed in the map (`inline = true`)                          |
| `condition "findings-exist"` (guarding)                                              | `review`         | prompt-time `<condition guard>` in the map                        |
| `step "draft-remediation"`                                                           | `findings-exist` | empty tag + `steps/draft-remediation.md`                          |
| `step "publish"`                                                                     | `review`         | body sealed in the map (`inline = true`)                          |

The charter's control map is the unified example's XML with one transformation: the four non-inline steps render as empty tags. Their bodies never entered the charter — each was routed to its JIT prompt at emit. That is the grammar's "loads instructions dynamically and discards the body" made structural.

The persona, objective, and forbidden prose, and the `kind` and `description` on `workflow "review"`, are authored here, minimal, and traceable to the flow's own semantics — the unified example carries none of them, and the charter skeleton and launch boundary require them.
