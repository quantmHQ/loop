# home

Homepage copy derived directly from `apps/loop/README.md` (lines 1–89), keeping its voice, commands, and concrete mechanics while making four adjustments for the web:

1. Show a concrete lookahead example under the five failure modes instead of an abstract line.
2. Put workflow execution and authoring ahead of OKF/ADR memory (kept as one in-the-box bonus line).
3. Add a two-sentence answer on skills.
4. Move manual MCP config, knowledge layout, and TOML reference off the homepage to the Get started / Docs page, and link the 3h20m Flight Record as proof.

## Page copy

### Above the fold

Quantm is an agentic workflow engine delivered as an MCP server. Agents drift in long sessions because instructions arrive all at once; Quantm hides future steps and feeds them one at a time.

```sh
npx -y @quantm.io/loop@latest --install
```

Fly one loop and watch the checklist catch what your upfront prompt would have dropped.

Links: `Get started` · `Flight record (3h20m run)` · `GitHub`

### Five failure modes it targets

- Cold starts: every new session rebuilds context from scratch.
- Lossy compaction: compaction follows generic harness rules, not what the job needs, so load-bearing facts drop.
- Context rot: the longer a session runs, the more noise it holds; the agent drifts off task, then hallucinates.
- Context gravity: LLMs don't know when to stop. Output grows, and the growth feeds the rot downstream.
- Prompt gaming: given a long step-by-step prompt, agents skip ahead, rush, and optimize for completing steps instead of solving the problem.

Give an agent `plan` and `write` in the same prompt and `plan` stops solving the problem — it starts producing whatever `write` needs as input. If `write` already looks unblocked after a quick skim, the agent skips checking existing helpers or docs, even when the prompt asked for it.

The engine works by leveraging LLMs' own shortcomings — recency bias — with just-in-time instructions. By keeping the context blind to what comes next and loading steps through `charter` and `steps`, every transition reorients the session, filters context, and reteaches what matters now.

### Why not just skills

Quantm ships with skills and uses them. Skills are agent-driven: whether one loads depends on the model deciding to read it, and lighter models often skip them. Quantm controls step loading explicitly through the MCP server — the charter exposes markers, and each step loads only when reached.

### Shipped workflows

| Workflow | Routines |
| --- | --- |
| `lean` | `code` — code changes on minimal surface area — and `bugfix` — `record`, `trace`, `reproduce`, `diagnose`, `write`, `format` |
| `core` | `workflow` — the writing loop: `spec`, `charter`, `step`, `lint` — and `refine` |
| `lab` | one worker flow: `observe`, `transform`, `report` |
| `adrs` | `from-context` — summarize the context on a given lens |
| `okf` | `classify`, `compiler`, `concepts`, `distill`, `domains`, `indexer`, `lint`, `specs` |

Call a workflow with `leap({ name: "core", routine: "workflow", step: "lint" })`. Add `step` to read one step of it.

Also in the box: clean product memory via ADR records, BM25 lookup, and an [Open Knowledge Format (OKF)](https://github.com/open-knowledge-format/open-knowledge-format) compiler when you want workflows grounded in project knowledge.

### Quick start

Requires Node.js 20.19 or later. Supports OpenCode, Claude Code, and Cursor.

```sh
npx -y @quantm.io/loop@latest --install
```

The installer asks which agents to install for and whether it serves every project or only this one, then writes. Files you changed yourself are skipped and reported; `qtm setup` owns updates and conflict resolution.

Manual MCP configs and `quantm.toml` options live in `Get started`.

### Create a workflow

Workflows are plain markdown — anyone who can describe a job can build one. Invoke the bundled `qtm` skill:

```text
/qtm core workflow {what you want}
```

Quantm interviews you about the job, one question at a time, redraws the whole picture after every answer, and writes the loop only after you approve the picture: the charter, one page per step, and a lint pass.

Corrections land the same way:

```text
/qtm core refine workflow {the corrections}
```

Each correction is an add, a remove, or a refine. Untouched pages stay byte-identical, and the lint runs again on the changed surfaces.

### Run a loop

```text
/qtm {request}
```

The skill meets the request where it is: judgment maps the words to a loop, a routine, a step, or the writer.

- A step request: the loop's charter loads first, then the step page. One step runs, and the skill stops. A step never loads alone.
- A whole loop: the loop's charter declares `kind`. `inline` flies here in the session; `agent` dispatches to flywheel with the loop name and the request unchanged.

### Writing discipline

The pages the writer produces follow hard rules:

- A step takes one word. Internal work never earns a step; prose on the step page carries the explanation.
- Artifacts you supply are kept verbatim. Context wraps them; nothing replaces them.
- The charter carries `identity` (the hat), `forbidden` (the acts never taken), `mission` (the goal in your words), and the `<workflow>` block. Knowledge arrives at its step: the description never leaks the concerns of later steps.
- A lint pass checks shape, not just existence, and reruns on every refine.

The same rules ship as the `instruct` skill and apply to every loop the engine flies.

### Proof in production

Read the [3h20m Flight Record](04-prd-to-pr-flight.md): one PRD-to-PR run across 24 agents, 6 review rounds, 34 blocking findings converged to zero, and 5 operator inputs — controlled by charter grammar and prompts alone.

## Supersedes

Supersedes `05-home.md` and `06-home.md`, which rewrote the README into landing-page prose and lost its directness and concrete commands.

## References

- `apps/loop/README.md` — primary source (lines 1–89)
- [04-prd-to-pr-flight.md](04-prd-to-pr-flight.md) — linked proof artifact
- [05-home.md](05-home.md), [06-home.md](06-home.md) — earlier drafts superseded by this document
