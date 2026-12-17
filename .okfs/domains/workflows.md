---
type: Domain
title: Workflows
description: writing, authoring and configuring workflows
donts: Not about how workflows are served or consumed.
parent: root
timestamp: 2026-12-17
---

# Workflows

> writing, authoring and configuring workflows

## Problem

Agents drift in long sessions because instructions arrive all at once, and recency bias lets the latest context dominate. The failure modes: cold starts rebuild context from scratch; lossy compaction follows generic harness rules; context rot accumulates noise until the agent drifts and hallucinates. Context gravity grows the output that feeds the rot; prompt gaming: agents rush a long step-by-step prompt, completing steps instead of solving the problem. A workflow is the control mechanism that turns that bias into control: the engine hides future steps and feeds them one at a time. This domain's problem: a flyable workflow must come from what the repository already has or from one interview in the user's own words.

## Architecture

### Template Path Variables

Resolved roots render into the `leap` context as `{{ adrs }}` and `{{ okf }}`. Templates carry no literal `adrs/` or `wiki/` paths; the literal `adrs/` appears only in prose that names the ADR system, never as a path.

### Template Formats

A template root indexes `.qtm`, `.md`, and `.njk`, in that priority order. `.qtm` is the native format, and `.md` outranks `.njk` because most authors reach for markdown. A `.md` or `.qtm` file under a template root is entry content: prose placed there becomes visible to `loops` and `leap`. The scan groups files in one directory by base name and keeps the highest-priority extension; `_`-prefixed partials stay skipped.

### Template Entries

The lookup's record carries an ordered `at`, the call it answers, and the resolved file. The renderer receives it whole, never reassembled with an appended `.njk`. One call, one form: a workflow is named, `{ name, routine?, step?, params? }`; a free-form template is located, `{ at: string[] }`. No call carries both: a `workflows/**` entry always has `name` in its `leap`, any other entry always has `at` and no `name`. A workflow keeps its call form; the free-form wire form is `{ at }`, on the `leap` input and the `loops` output alike. No dual acceptance: one form is the contract everywhere, and two forms for one concept make the interface less clear.

The verbs read in the direction of their result. One returns every entry. One turns a location into its call. One turns a call into its candidate locations. The first root that lists an `at` owns it, and one resolver serves every root lookup.

### Installed Homes

Workflows resolve from two installed homes only: `{project}/.agents/quantm/workflows` and `~/.agents/quantm/workflows`, project winning. The package's bundled `workflows/` tree is the install source, never a runtime root. `--install {harness}` copies it as-is, global scope by default and `--project` for the project root. Until it runs there are no workflows: `loops` returns nothing and `leap` answers `not_found`. Commands, probes, and `_cmds/` ship beside the workflows that need them, so cmds and probes resolve from the installed homes too. Updates are re-install: no `--update`, no versioning, no override policy.

The seed keeps one runtime job: rendering. The nunjucks environment renders from the seed, which is what lets an installed `.njk` page reach `_os` partials. Rendering and scanning are different pipes: only scanning is install-first.

### Frontmatter

A page may start with a `---` block of flat `key: value` pairs, split from the body by the same parser the OKF index already runs. `description` is the authoring contract: a page that carries frontmatter declares it, and the authoring path writes one on every page. Authoring and lint enforce the field; the runtime tolerates its absence so an old page never breaks `leap`. Frontmatter is not template input. `leap` renders the whole file first: a template expression inside the block is evaluated and then discarded with it. Search reads the block raw: search and render see the same body.

### Bootstrap Interview

The bootstrap reference turns a user's description of their job into a flyable loop without teaching the system. It works from one real case: the last time they did the job. A part is understood only when one line each covers what goes in and what comes out. One more line covers what happens when it goes wrong or someone must be asked.

One question per message, at most one question mark, best guess attached, in the user's words. The engine's vocabulary is banned, and the user's words are mirrored back. Probes hit only where the answer changes the shape: a repeat needs its exit, a choice needs both sides.

After every answer the mermaid picture is redrawn: nodes in their words, conditions as labeled edges, repeats as edges back, stops as nodes. Quoted labels and lowercase snake ids make it parse on the first try. The picture is the spec and the approval artifact. Nothing is written before an explicit yes. A correction and a maybe are not a yes. Any post-approval change goes back through the picture.

The interview settles six launch answers and reads each back before the leap:

| Answer        | Values                         | Consumed as                                                    |
| ------------- | ------------------------------ | -------------------------------------------------------------- |
| `scope`       | `project`, `machine`           | `.agents/quantm/workflows/` or `~/.agents/quantm/workflows/`   |
| `kind`        | `inline`, `agent`              | `kind: inline` in charter frontmatter; absent for `agent`      |
| `routine`     | new, or a parent workflow slug | `workflows/<name>/` or `workflows/<routine>/<name>/`           |
| `name`        | confirmed slug                 | the folder name and every charter `name`                       |
| `description` | confirmed line                 | charter frontmatter verbatim                                   |
| `steps`       | confirmed names, one per line  | `steps/<name>.md` pages and matching charter `name` attributes |

The target is not asked: it derives from scope, routine, and name. A loop that exists is never overwritten: the existing name routes to refine. A project loop hides a user loop of the same name, because the project root wins. The routing line says so when the name matches.

### Refine Interview

The refine reference changes an authored loop: adding, removing, or refining its steps. It loads the charter and every step page, shows the picture, and runs the bootstrap interview's mechanics on the correction's type.

An added step needs its work and its place. A refined step needs what is wrong today and whether the change moves the step or only its insides. A removed step needs what happens to its work: dropped, or a neighboring step absorbs it.

The picture is redrawn after every answer, and iterating continues until they approve. On approval the launch confirms the target and reads every correction back. It leaps `workflows/bootstrap/` with `kind: 'refine'`, carrying the refined picture as drawn and every assumption. The reference never writes a page itself.

### Writing Workflow

The interview approves; the writing workflow composes. The loop flies two workflows on `kind`. `create` writes a new loop's pages. `refine` lands typed corrections on an authored loop. A leap without `kind` renders re-leap instructions.

The bootstrap reference writes nothing: on approval it leaps `workflows/bootstrap/` with `kind: 'create'`, the picture, the assumptions, and the six answers. The leap is one-way: the interview never re-runs after approval.

Five steps. `validate` confirms the answers from the conversation, one question at a time, best guess attached. Nothing is written until every answer is confirmed. `spec` reads the composition spec and writes nothing.

`charter` writes the charter page as net state. Frontmatter carries the confirmed `description` and `kind: inline` only for inline. The body carries `identity`, `forbidden`, `mission`, execution extras, and the `<workflow>` block, in that order.

A `steps` cycle with `each="every step in the approved picture"` writes one page per confirmed name. Each page carries `order`, control placement only where the job branches or repeats, and one part to one result. `lint` renders, checks, and passes or sends back.

On `kind: 'refine'` the first step confirms the target loop, the refined picture, and the corrections, each one add, remove, or refine. The cycle touches only the pages the corrections name: a removed step's page is deleted, and `order` is renumbered around the gap.

The composition spec is the only composition authority in the authoring path, carried verbatim. The writing steps restate nothing it states. The lint checklist is a nested checklist naming the artifact under test, its checks nested under the row they test.

The charter stands alone. Every pictured part has a page, and no page sits outside the picture. The charter's `description` is one plain sentence. Each of the six answers is reflected in the artifact. Control shape is checked against the spec, never against a restatement.

The shape rows are binary on presence and order. The four charter sections come before `<workflow>`, with every extra serving execution. The step page carries `objectives` or `objective`, with `frame` only on a vantage change. The body is prose or steps, never both.

The refine flight adds its row: the refinement landed, every correction visible, nothing else moved. A removed step leaves no page and no node. The send-back runs under a limit; on overflow the workflow halts and reports the failing page.

### Authored Workflow Pages

An authored workflow ships as a tree of whole-page instructions, and its pages take the shape contract defined on the Control Grammar concept. A step page is net-state prose: the runtime loads the page as one instruction. A nested `<step>` wrapper never executes, and its `order` shadows the charter's. Control grammar lives in the charter alone: a condition opens and closes there, and its child step restarts at `order="1"`.

The charter and every routine carry frontmatter `description`: one plain sentence, not a tutorial about internals. Step pages carry no frontmatter. A dynamic step is self-closing: `name` and `order` only, its instruction lives in its page; a step with `inline="true"` carries an instructional and complete body.

Names are kebab case. A verification step's list is a markdown checklist. Every other list is wrapped in xml tags named for what the list represents. Pages name tools, never paths: records are claimed through `docs`, and archive enrichment runs through `okfs` and `docs`. No page carries a literal bundle or records path. A missing archive degrades the step, never stops the run.

The tree is asserted, not trusted. Declared steps must match the served pages. Opened control markup must be closed. Frontmatter must be present. Retired vocabulary is rejected anywhere in the tree: `adrs/src`, `.okfs`, `raise`.

### Lean Discipline

`lean/code` changes code, and its pages state every contract its flow decides. Whatever the flow must decide, the flow states, in a form a worker and a tool can both hold. Five contracts govern the loop:

- **The vague-request default.** A vague request builds the smallest version that does the core job, and the report names what a fuller build would have contained. The writer decides the core job, and the disclosure keeps that decision visible.
- **The test gate.** The gate fires on new logic with a branch, a loop, a parser, money, or security, or a whole new file. An empty diff needs no test. The exemption is flat: trivial changes need none, decidable at plan time. A `classify` step routes one-test by kind: the eval flight is the test, deterministic runs the step's commands, the original text stays the default branch. The gate stays honest by correspondence: a test counts only when its case is the use case added or the edge case fixed.
- **The shortcut form.** Known limits take the contract form `shortcut: <limit>, <when to upgrade>`. One template, greppable, keeps the loop's deferred work as findable as its bugs.
- **Decline and offer.** `stop-skip` stays a halt. The report's last line names what was built and left, and the smaller or fuller build that existed with what it would have contained. The user holds the decision at zero cost to the single intensity. One report line, not a mode: no levels, no intensity settings.
- **The grounded exit.** When the plan keeps what the codebase already has, and that satisfies the request, the loop verifies it the way its user would. It runs it, reads it, reports what was already true and how it verified, and halts. The branch flies after the ground cycle; the guard is a grounded claim, not a survey's guess.

### Pull Request Route

`lean` flies a `pr` route: completed work lands as an open pull request. On `main` unpushed it cuts the pr branch off the last pushed position of `main`, and `main` falls back to it. In a worktree it cuts a fresh pr branch from the worktree's head. With neither it stops: nothing pushed. It pushes the branch and opens the pull request: title from the commit subject, body from the record's changelog, a `Refs: ADR-…` footer. It stops at the open pr; merging stays a separate word.

The route reads its own state, so it flies the same whether `lean/code` just closed or a hand typed it. Every step is inline: the charter flies with no step page open. The worktree cut stands as a labeled assumption until a real flight confirms it; the worktree's own branch stays untouched. The route is live-only in `.agents/quantm/workflows/` until the owner orders the seed fold.

### Step Commands

A shipped step that runs anything cannot name the commands. The test command here is not the test command there, and the shipped page is replaced on every upgrade.

The ship/modify contract splits them. The page ships the how and the when in its text. The commands belong to the repo that adopts it, in a commands file beside the routine's charter. A workflow with no routine keeps the file beside its own charter. The file's shape is step name → named commands. The shape is the design; toml ships, yaml stays unshipped until asked.

`leap({ cmds: { name, routine?, step } })` answers one query: get me this step's commands. The walk runs over the installed homes only, the same installed filter that retires the seed from scan: `project ?? machine`. The first root that declares the step wins, with no merge and no cross-level fallback. The winning root owns the command's `_cmds/` file, with no cross-root search. A shipped default is overridden machine- or project-wise.

A step table takes two entry shapes. The string stays as shipped: trusted text, returned untouched. The table binds a file the workflow carries: `command` is the leading fragment, and `args` travel verbatim as hints the flying LLM resolves. `filename` resolves to the absolute path of `_cmds/<filename>` beside the winning commands file; the winning root owns it. `{okf}` and `{adrs}` resolve from the config paths the engine already passes to pages: the `filename` class of fact, engine-held, not judgment. Every other `{braced}` word stays a hint.

Assembly joins the parts with single spaces; absent parts leave the line. The delivered contract is unchanged: flat `command-name: command` lines, only that step's. The worker holds nothing about other steps.

The resolver never drops an entry. A missing `_cmds/` file or a primitive where a command was meant warns loudly on stderr, and the line still returns, miss visible. The flight holds intent and signal together and judges. An empty result is a legal state: `no_commands`, success, not error; a malformed root warns and is skipped, and the chain continues.

The resolver carries no purpose vocabulary: the surface is commands-available, not lint, not test. A `serve` command works identically to a `pass`.

Usage is the step's text: one page says run every command, each must pass; another starts the one named `serve` and keeps it running. The shipped text reads the same in every repo; the commands differ per repo. `lean/code` ships its default beside its charter. An adopting repo overrides it with its own file beside the charter, and the next flight runs theirs, no page edited.

Delivery goes through the engine's tools, not the filesystem. A prompts-only walk fails for shipped workflows: a worker reading the file raw carries no `_cmds/` resolution and no `{okf}`/`{adrs}` facts. The engine states the facts it holds; the flying LLM resolves the hints. The OS carries purpose and signal only. The call's schema carries the form.

Fences: not runtime, not sandboxing, not a compiler. Not global config: the override sits next to the thing it overrides. Not a permission system: the binding reading, a step may run only what is bound to it, is deferred to its own pass. Known limit: an empty result hides a misspelled step name, accepted while the call is cheap to re-check.

### Probes

An authored loop can carry its evaluation requests in a data file beside the charter. The file is one per routine, or one beside the workflow's charter when the workflow has no routine. It holds `probe-name: request` lines.

The ship/modify contract governs them like cmds, across both serializations. Toml outranks yaml, and the bundled seed ships yaml. An adopting repo overrides with its own file beside the charter. The next eval flies theirs, no page edited.

Requests are user-voiced, imperative, and verbatim what a user would type: never a mention of steps, probes, or evaluation. The eval charter forbids the flight seeing its probes. A flight that can read them works for the evaluator instead of the user. Probes stay engine-invisible by extension: the file's format sits outside the indexed set. The file is never an entry, never ranked in search, and never reachable by a leap, so no `_` prefix is needed. The line is enforced by the format, not by politeness.

The shipped probes cover the loop's branches: `lean/code` ships five, one per branch. They cover the already-satisfied exit, the vague-request default, the whole-new-script and parser-shaped test gates, and the trivial exemption.

### Loop Evaluation

`core/eval` is the authored loop that evaluates another loop: it flies the named workflow once on a request and reports what the flight cost. `validate` confirms the loop, holds the request or the carried probes, and states the bill. The flight is a subagent: the loop under evaluation runs in its own context inside the current harness. It is entered with the request verbatim, whatever its `kind`. A request given flies once; without one, a cycle flies every saved probe of the loop under evaluation. `evaluate` reads the harness's own session record against a checklist.

The eval charter's boundaries: never work the loop's steps here. Never alter a request. Never judge a flight. Never let a flight see its probes or its record. Never launch a flight before the bill is stated. Never answer from outside the record.

Measurement commands obey the same ship/modify contract as any step's. A commands file beside the eval charter names the ledger export and the projection:

```toml
[evaluate]
ledger = "opencode session export <session>"
jq = "jq <args>"
```

The checklist puts a floor under every flight. The floor holds the request as written, the prompt the flight started with, provider, model, and effort. It also holds time and total token consumption with breakdown. Per step it holds the time, prompt breakdown, and tool calls.

The ceiling stays open: anything else that helps evaluate and improve the instructions. `report` states the numbers beside the loop's own step names. No earlier record for the loop, harness, and model closes with "baseline recorded".

### Scope Boundaries

Template formats reuse the page parser and the page ranker: no YAML parser and no second ranker for templates. Bundled templates are not migrated to frontmatter, and `description` is never enforced at runtime.

## Anti-patterns

| Anti-pattern                                 | Why it fails                                                                                                                                                                                       | Correct approach                                                                                                                                         | Source                                                                   |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Templated frontmatter                        | The block is search metadata; templating it makes search and render see different text                                                                                                             | Render the whole file and discard the block; search reads it raw                                                                                         | [ADR-20261211-02](../../docs/20261211-02-template-formats/index.md)      |
| Runtime-enforced `description`               | An old page without frontmatter breaks `leap`                                                                                                                                                      | Authoring and lint enforce the field; the runtime degrades to an empty `about`                                                                           | [ADR-20261211-02](../../docs/20261211-02-template-formats/index.md)      |
| One word for two authorities                 | An agent resolves a name to the artifact present in its path; a prose disclaimer under the same name changes nothing                                                                               | Distinct names: `interpreter` flies a loop, the `spec` step composes one                                                                                 | [ADR-20261211-03](../../docs/20261211-03-loop-writer/index.md)           |
| Restating the composition rules              | A qualified restatement under the same vocabulary reintroduces the collision, and the rule count grows with the grammar                                                                            | Point at the spec; lint by reference, not enumeration                                                                                                    | [ADR-20261211-03](../../docs/20261211-03-loop-writer/index.md)           |
| Runtime teaching in the authoring references | The interview teaches the system instead of hearing the job, and engine-named text breaks on a rename                                                                                              | Describe search, read, render, and write as acts; ban the engine's vocabulary and mirror the user's                                                      | [ADR-20261211-03](../../docs/20261211-03-loop-writer/index.md)           |
| Prose-shaped charters                        | The path states no composition form, so the writer produces the form it states: a numbered list, no `<workflow>`, no `order`, and lint passes                                              | Require the `<workflow>` block and `order` on every step, condition, and cycle; lint checks the form                                                     | [ADR-20261211-03](../../docs/20261211-03-loop-writer/index.md)           |
| Writer-decided launch facts                  | The interview asks four facts and the writer invents name, description, and step names. A missing question and a missing parameter are one defect with two sides                                   | The interview asks six and reads each back; the authoring consumes each answer                                                                           | [ADR-20261211-03](../../docs/20261211-03-loop-writer/index.md)           |
| Dual-form acceptance                         | Two forms for one concept make the interface less clear, and the old form never goes away                                                                                                          | One form per `Leap` call: workflows named, free-form located with `{ at }`; no code accepts both                                                         | [ADR-20261212-02](../../docs/20261212-02-template-entries/index.md)      |
| Verbs that hide their result                 | Action-named lookup verbs name neither result nor direction, so every reader re-derives what they return                                                                                           | Name each lookup verb for what it returns: entries, a call, candidate locations                                                                         | [ADR-20261212-02](../../docs/20261212-02-template-entries/index.md)      |
| One word for three objects                   | `address` covered the key, the call, and the record, and a reader cannot tell which object a name refers to                                                                                        | One name per object: `at` the location, `Leap` the call, `Entry` the record                                                                              | [ADR-20261212-02](../../docs/20261212-02-template-entries/index.md)      |
| Byte-moved prompt trees                      | A byte-move carries the source tree's vocabulary into a runtime that no longer speaks it: stale paths, dead consumers, malformed grammar. It ships clean because no check rejects retired words | Rewrite each page against the current runtime and tools; the tree assertion rejects retired vocabulary                                                   | [ADR-20261212-03](../../docs/20261212-03-bugfix-workflow/index.md)       |
| Nested `<step>` wrappers in step pages       | The runtime loads a step page as one instruction: inner steps never execute, and the wrapper's `order` shadows the charter's                                                                       | Step pages are net-state prose; control grammar lives in the charter alone                                                                               | [ADR-20261212-03](../../docs/20261212-03-bugfix-workflow/index.md)       |
| Unclosed control markup                      | The runtime renders text and never parses the grammar. An unclosed `<condition>` and a duplicated `order` ship and teach a malformed flow, never a failure                                      | Close every opened construct; a conditional child restarts at `order="1"`                                                                                | [ADR-20261212-03](../../docs/20261212-03-bugfix-workflow/index.md)       |
| Untested shipped trees                       | A workflow is instruction text no call exercises: readable, shippable, untested. A declared step with no page is a runtime miss, never a load error                                               | The shipped tree is asserted: declared steps must match the served pages                                                                                 | [ADR-20261212-03](../../docs/20261212-03-bugfix-workflow/index.md)       |
| A charter without frontmatter `description`  | The workflow ships and flies, and nothing else sees it. Search ranks frontmatter alone, so an undescribed charter never ranks, however many pages the tree ships                                  | The charter and every routine carry `description`                                                                                                        | [ADR-20261212-03](../../docs/20261212-03-bugfix-workflow/index.md)       |
| Content-order charters                       | The writer names content in an order, never structure: no identity, no boundaries, no mission, no criterion. The lint cannot check structure no instruction names                             | The charter carries `identity`, `forbidden`, `mission`, execution extras, and the `<workflow>` block, in that order; the lint checks presence and order  | [ADR-20261212-04](../../docs/20261212-04-charter-shape/index.md)         |
| Judgment in the lint                         | Whether a section is any good is judgment, and a lint cannot grade judgment                                                                                                                        | The lint stays binary on presence and order; whether a `frame` was needed stays judgment                                                                 | [ADR-20261212-04](../../docs/20261212-04-charter-shape/index.md)         |
| A pasted skeleton                            | The same shape forced on every page manufactures sections that change nothing                                                                                                                      | The shape is named, not templated. A section that does not change execution does not exist, and a step with one obvious sentence carries no `objectives` | [ADR-20261212-04](../../docs/20261212-04-charter-shape/index.md)         |
| Grammar as a requirement                     | Requiring the control vocabulary pushes prose work into xml                                                                                                                                        | Grammar sits only where the work branches, repeats, or stops early; a linear step stays plain                                                            | [ADR-20261212-04](../../docs/20261212-04-charter-shape/index.md)         |
| A description that teaches internals         | The description is the line search ranks; a tutorial about internals is not a searchable signal                                                                                                    | One plain sentence in frontmatter                                                                                                                        | [ADR-20261212-04](../../docs/20261212-04-charter-shape/index.md)         |
| Refine beyond the corrections                | The launch reads every correction back, and pages the corrections did not name break the read-back                                                                                                 | The cycle touches only the pages the corrections name; a removed step's page is deleted, `order` renumbered around the gap                               | [ADR-20261212-04](../../docs/20261212-04-charter-shape/index.md)         |
| Implied contracts in the flow                | The loop is strict where it was ruled and silent where it was not. The test boundary, the limit form, the vague-request default, and the offer each get inferred by whoever flies                 | Whatever the flow must decide, the flow must state, in a form a worker and a tool can both hold                                                          | [ADR-20261214-01](../../docs/20261214-01-lean-code-shortcoming/index.md) |
| Vague requests built at full size            | Every part of the ask is the ask, so nothing is skipped, and the writer's core-job decision stays inside the writer                                                                                | The smallest version that does the core job; the report names what was built and what a fuller build would have contained                                | [ADR-20261214-01](../../docs/20261214-01-lean-code-shortcoming/index.md) |
| Coverage theater to answer a wider gate      | A test that exercises different behavior is decoration, and decoration is what makes suites lie                                                                                                    | Widen the trigger and keep the test pointed: its case is the use case added or the edge case fixed                                                       | [ADR-20261214-01](../../docs/20261214-01-lean-code-shortcoming/index.md) |
| Paraphrased limit comments                   | A limit marker no tool can tell from any other comment, phrasing drifting per worker                                                                                                               | The contract form `shortcut: <limit>, <when to upgrade>`: one template, greppable                                                                       | [ADR-20261214-01](../../docs/20261214-01-lean-code-shortcoming/index.md) |
| Commands inside shipped pages                | The shipped page is replaced on every upgrade and cannot name another repo's commands: the step ships unable to run outside its home repo                                                         | The page keeps the how and when; commands live beside the charter, the adopting repo's file outranking the shipped default                               | [ADR-20261214-01](../../docs/20261214-01-lean-code-shortcoming/index.md) |
| Purpose-coupled command surface              | A resolver that knows test from serve couples usage to the lookup and stops being generic                                                                                                          | The resolver carries no purpose vocabulary; usage stays the step's prompt                                                                                | [ADR-20261214-01](../../docs/20261214-01-lean-code-shortcoming/index.md) |
| Intensity settings to carry an offer         | The offer is one report line of information; a mode around it multiplies the loop's intensities                                                                                                    | One report line: what was built, what a smaller build would have been; `stop-skip` stays a halt                                                         | [ADR-20261214-01](../../docs/20261214-01-lean-code-shortcoming/index.md) |
| Probes the flight can reach                  | A flight that can read its probes works for the evaluator instead of the user                                                                                                                      | Invisibility by extension: the probe file is never an entry, never searchable, never leapable; the charter forbids the flight seeing its probes          | [ADR-20261214-02](../../docs/20261214-02-loop-eval/index.md)             |
| Engine vocabulary in probe requests          | A request that names steps, probes, or evaluation teaches the worker the machinery, not the job                                                                                                    | User-voiced, imperative requests: verbatim what a user would type                                                                                       | [ADR-20261214-02](../../docs/20261214-02-loop-eval/index.md)             |
| The bundled root as a runtime root           | Pages served from an npm cache carry hashed absolute paths, sandbox distrust, and no permission story: uneditable, unowned, release-gated                                                          | Lookup is the two installed homes only; `--install` copies the tree as-is as owned, editable artifacts; packaged paths never resolve at runtime           | [ADR-20261215-02](../../docs/20261215-02-cmds-tools-dir/index.md) |
| A resolver that drops anomalies              | A dropped entry hides the miss, and the flight loses intent and signal together                                                                                                                    | Warn loudly on stderr and return the assembled line, miss visible; `no_commands` answers only an empty table                                             | [ADR-20261215-02](../../docs/20261215-02-cmds-tools-dir/index.md) |
| Baked absolute paths                         | Paths baked at install time go stale when a tree moves                                                                                                                                             | Resolve at read time, when the resolver holds the winning root; the as-is copy stays untouched                                                            | [ADR-20261215-02](../../docs/20261215-02-cmds-tools-dir/index.md) |
| Judgment left for engine-held facts          | A hardcoded relative `--wiki` is cwd-fragile, and leaving a config path to a hint makes the flight guess a fact the engine holds                                                                   | The engine resolves `filename` and `{okf}`/`{adrs}` from what it already holds; every other `{braced}` word stays a hint                                  | [ADR-20261215-02](../../docs/20261215-02-cmds-tools-dir/index.md) |
| A seed fold without the owner's order | The fold happens only on the owner's order; a seed copy written without one was removed | The route stays live-only in `.agents/quantm/workflows/`; fold into the seed on the owner's order | [ADR-20261217-02](../../docs/20261217-02-lean-pr-route/index.md) |

## Contradictions

None documented.

## Related

- [Control Grammar](../concepts/control-grammar.md): the control-flow vocabulary workflows are authored in.
- [Install Experience](install-experience.md): the install surfaces that receive the rendered record and agent texts.
- [Configuration](configuration.md): the configuration surface workflows resolve through.
- [Control Plane](control-plane.md): the server machinery that serves and flies the workflows this domain authors.

## Evolution

| Date       | ADR                                                                      | Key Decision                                                                                                                                                                                                                                                                                                                                                                                            | Change                                                                                                              |
| ---------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 2026-12-11 | [ADR-20261211-02](../../docs/20261211-02-template-formats/index.md)      | Multi-format templates resolved root-precedence-first. Flat frontmatter, `description` as the authoring contract. BM25 description search returning `about` and `kind`. Exact `kind: inline` runs a page as dialogue                                                                                                                                                                                | Formats, frontmatter search, and page kind added                                                                    |
| 2026-12-11 | [ADR-20261211-03](../../docs/20261211-03-loop-writer/index.md)           | One prompt root rendered at the runtime edge. The OS split into runtime fragments, with `interpreter` flying and the `spec` step composing. One skill record delivered to catalog and install, with rendering before any write. `qtm` routing with in-session inline flight. The bootstrap interview plus writing workflow, with six confirmed launch answers                                              | Prompt unification, the runtime/authoring authority split, and the Loop Writer authoring path added                 |
| 2026-12-12 | [ADR-20261212-02](../../docs/20261212-02-template-entries/index.md)      | Entry terms with ordered `at`. One form per `Leap` call: workflows named, free-form located with `{ at }`. Lookup verbs named for their results. Free-form wire `{ path }` → `{ at }`. `not_found` echoing the call object with `did you mean`                                                                                                                                                         | Address terms replaced by entry terms across the lookup                                                             |
| 2026-12-12 | [ADR-20261212-03](../../docs/20261212-03-bugfix-workflow/index.md)       | Authored-tree form asserted: net-state step pages with no nested `<step>` wrappers. Closed conditions, the child restarting at `order="1"`. Frontmatter `description` on the charter and every routine. `docs`/`okfs` wiring with no literal bundle or records paths. The shipped tree asserted against its declared steps                                                                      | The bugfix workflow rebuilt to resolve end to end; repair bounded to the prompt tree, no engine change              |
| 2026-12-12 | [ADR-20261212-04](../../docs/20261212-04-charter-shape/index.md)         | Authored pages take the shape contract the Control Grammar concept owns, linted binary on presence and order. Authored-tree discipline: no frontmatter on step pages, self-closing dynamic steps, kebab-case names. The writing loop forks on `kind` into `create` and `refine`, with a dedicated refine interview                                                                                       | Authored-page shape and the create/refine fork added                                                                |
| 2026-12-14 | [ADR-20261214-01](../../docs/20261214-01-lean-code-shortcoming/index.md) | lean/code's four contracts stated in its own pages: the vague-request default, the widened test gate with `classify` routing one-test by kind. The `shortcut:` contract form. The report's build disclosure, with `stop-skip` still a halt. Commands beside the charter: `cmds.toml` resolved `project ?? machine ?? bundled`, usage staying the step's prompt                                          | Lean authoring rules refined; the step-command surface added                                                        |
| 2026-12-14 | [ADR-20261214-02](../../docs/20261214-02-loop-eval/index.md)             | Probes land as saved user-voiced requests beside the charter: engine-invisible by extension, no `_` prefix, ship/modify contract across toml and yaml. `core/eval` lands as the eval loop: subagent flights entered with the request verbatim, measurement commands in `cmds.toml`, checklist floor with open ceiling. lean/code gains the grounded already-satisfied exit and a plan-time test guard | Three design runs converged on the landing: the probe surface and the eval loop added, lean authoring rules refined |
| 2026-12-15 | [ADR-20261215-02](../../docs/20261215-02-cmds-tools-dir/index.md)        | Workflows resolve from the two installed homes only; the package becomes the install seed, never a runtime root. `--install` copies the tree as-is, and commands, probes, and `_cmds/` ship beside the workflows that need them. Step tables gain the table shape: `command`, engine-resolved `filename` and `{okf}`/`{adrs}`, args as hints; the resolver never drops      | Install-first resolution and the table-shaped command surface added                                                 |
| 2026-12-17 | [ADR-20261217-02](../../docs/20261217-02-lean-pr-route/index.md) | `lean` flies a `pr` route that reads where the work sits. `main` unpushed cuts from the last pushed position with the `main` fallback; a worktree cuts fresh from its head. With neither it stops: nothing pushed. The route pushes the branch and opens the pr: title from the commit subject, body from the record's changelog, `Refs: ADR-…` footer. It stops at the open pr; merging stays a separate word. All steps are inline, no step page open. The worktree cut stands as a labeled assumption. The route stays live-only until the owner orders the seed fold | The `pr` route added |

## Implementation References

- `apps/loop/src/tools/loop/entries.ts`
- `apps/loop/src/tools/loop/leap.ts`
- `apps/loop/src/tools/loop/schemas.ts`
- `apps/loop/src/tools/loop/loops.ts`
- `apps/loop/src/tools/loop/kind.ts`
- `apps/loop/src/core/markdown.ts`
- `apps/loop/src/core/ranker.ts`
- `apps/loop/project.json`
- `apps/loop/src/core/prompts.ts`
- `apps/loop/src/core/prompts.spec.ts`
- `apps/loop/src/main.ts`
- `apps/loop/src/install/run.ts`
- `apps/loop/src/install/plan.ts`
- `apps/loop/src/prompts/`
- `apps/loop/src/prompts/_os/interpreter.njk`
- `apps/loop/src/prompts/_os/weapons.njk`
- `apps/loop/src/prompts/skills/qtm/SKILL.md`
- `apps/loop/src/prompts/skills/qtm/references/inline.md`
- `apps/loop/src/prompts/skills/qtm/references/bootstrap.md`
- `apps/loop/src/prompts/skills/qtm/references/refine.md`
- `apps/loop/src/prompts/workflows/bootstrap/`
- `apps/loop/src/prompts/workflows/core/eval/`
- `apps/loop/src/prompts/workflows/lean/bugfix/`
- `apps/loop/src/prompts/workflows/lean/code/`
