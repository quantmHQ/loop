---
type: Subsystem
title: Authoring
description: the writing path and the template substrate workflows are authored in
donts: Not about flying the deterministic recipes; not about how workflows are served or consumed.
parent: workflows/
timestamp: 2026-12-18
---

# Authoring

> the writing path and the template substrate workflows are authored in

## Problem

A workflow is instruction text the runtime feeds one page at a time, so the text must exist before anything flies. The writing path turns one interview into a flyable tree. The picture is the spec and the approval artifact; nothing is written before an explicit yes. Authored pages take the shape contract the runtime serves, and a tree that declares steps it cannot serve ships readable and broken at once. A shipped page cannot name another repo's commands, so the ship/modify contract splits how the step runs from what it runs.

## Architecture

### Template Path Variables

Resolved roots render into the `leap` context as `{{ adrs }}` and `{{ okf }}`. Templates carry no literal records or bundle paths; the records root's name appears only in prose naming the ADR system, never as a path.

### Template Formats

A template root indexes `.qtm`, `.md`, and `.njk`, in that priority order. `.qtm` is the native format, and `.md` outranks `.njk` because most authors reach for markdown. A `.md` or `.qtm` file under a template root is entry content: prose placed there becomes visible to `loops` and `leap`. The scan groups files in one directory by base name and keeps the highest-priority extension; `_`-prefixed partials stay skipped.

### Template Entries

The lookup's record carries an ordered `at`, the call it answers, and the resolved file. The renderer receives it whole, never reassembled with an appended `.njk`. One call, one form: a workflow is named, `{ name, routine?, step?, params? }`; a free-form template is located, `{ at: string[] }`. No call carries both: a `workflows/**` entry always has `name` in its `leap`, any other entry always has `at` and no `name`. A workflow keeps its call form; the free-form wire form is `{ at }`, on the `leap` input and the `loops` output alike. No dual acceptance: one form is the contract everywhere, and two forms for one concept make the interface less clear.

The verbs read in the direction of their result. One returns every entry. One turns a location into its call. One turns a call into its candidate locations. The first root that lists an `at` owns it, and one resolver serves every root lookup.

### Installed Homes

Workflows resolve from two installed homes only: `.agents/quantm/workflows` under the project root or the user home, project winning. The package's bundled workflows tree is the install source, never a runtime root. `--install {harness}` copies it as-is, global scope by default and `--project` for the project root. Until it runs there are no workflows: `loops` returns nothing and `leap` answers `not_found`. Commands, probes, and `_cmds/` ship beside the workflows that need them, so cmds and probes resolve from the installed homes too. Updates are re-install: no `--update`, no versioning, no override policy.

The seed keeps one runtime job: rendering. The nunjucks environment renders from the seed, which is what lets an installed `.njk` page reach `_os` partials. Rendering and scanning are different pipes: only scanning is install-first.

### Frontmatter

A page may start with a `---` block of flat `key: value` pairs, split from the body by the same parser the OKF index already runs. `description` is the authoring contract: a page that carries frontmatter declares it, and the authoring path writes one on every page. Authoring and lint enforce the field; the runtime tolerates its absence so an old page never breaks `leap`. Frontmatter is not template input. `leap` renders the whole file first: a template expression inside the block is evaluated and then discarded with it. Search reads the block raw: search and render see the same body.

### Bootstrap Interview

The bootstrap reference turns a user's description of their job into a flyable loop without teaching the system. It works from one real case: the last time they did the job. A part is understood only when one line each covers what goes in and what comes out. One more line covers what happens when it goes wrong or someone must be asked.

One question per message, at most one question mark, best guess attached, in the user's words. The engine's vocabulary is banned, and the user's words are mirrored back. Probes hit only where the answer changes the shape: a repeat needs its exit, a choice needs both sides.

After every answer the mermaid picture is redrawn: nodes in their words, conditions as labeled edges, repeats as edges back, stops as nodes. Quoted labels and lowercase snake ids make it parse on the first try. The picture is the spec and the approval artifact. Nothing is written before an explicit yes. A correction and a maybe are not a yes. Any post-approval change goes back through the picture.

The interview settles six launch answers and reads each back before the leap:

| Answer        | Values                         | Consumed as                                                |
| ------------- | ------------------------------ | ---------------------------------------------------------- |
| `scope`       | `project`, `machine`           | the workflows tree under the project root or the user home |
| `kind`        | `inline`, `agent`              | `kind: inline` in charter frontmatter; absent for `agent`  |
| `routine`     | new, or a parent workflow slug | the workflow folder, or a routine folder nesting it        |
| `name`        | confirmed slug                 | the folder name and every charter `name`                   |
| `description` | confirmed line                 | charter frontmatter verbatim                               |
| `steps`       | confirmed names, one per line  | one page per step under `steps/`, matching charter `name`  |

The target is not asked: it derives from scope, routine, and name. A loop that exists is never overwritten: the existing name routes to refine. A project loop hides a user loop of the same name, because the project root wins. The routing line says so when the name matches.

### Refine Interview

The refine reference changes an authored loop: adding, removing, or refining its steps. It loads the charter and every step page, shows the picture, and runs the bootstrap interview's mechanics on the correction's type.

An added step needs its work and its place. A refined step needs what is wrong today and whether the change moves the step or only its insides. A removed step needs what happens to its work: dropped, or a neighboring step absorbs it.

The picture is redrawn after every answer, and iterating continues until they approve. On approval the launch confirms the target and reads every correction back. It leaps the bootstrap workflow with `kind: 'refine'`, carrying the refined picture as drawn and every assumption. The reference never writes a page itself.

### Writing Workflow

The interview approves; the writing workflow composes. The loop flies two workflows on `kind`. `create` writes a new loop's pages. `refine` lands typed corrections on an authored loop. A leap without `kind` renders re-leap instructions.

The bootstrap reference writes nothing: on approval it leaps the bootstrap workflow with `kind: 'create'`, the picture, the assumptions, and the six answers. The leap is one-way: the interview never re-runs after approval.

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

Every addressable page in the tree sits in `steps/`. A non-charter page at the routine root is shadowed: its entry inverts to the routine's charter call, which resolves charter-first. The page stays indexed but no call retrieves it. Authored calls take the served `{ name, routine, step }` shape, and no engine growth serves the one consumer a routine-root page would be.

The tree is asserted, not trusted. Declared steps must match the served pages. Opened control markup must be closed. Frontmatter must be present. Retired vocabulary is rejected anywhere in the tree: adrs/src, .okfs, raise.

### Scope Boundaries

Template formats reuse the page parser and the page ranker: no YAML parser and no second ranker for templates. Bundled templates are not migrated to frontmatter, and `description` is never enforced at runtime.

## Anti-patterns

| Anti-pattern                                 | Why it fails                                                                                                                                                                                    | Correct approach                                                                                                                                         | Source                                                                |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Templated frontmatter                        | The block is search metadata; templating it makes search and render see different text                                                                                                          | Render the whole file and discard the block; search reads it raw                                                                                         | [ADR-261211-02](../../../docs/261211-02-template-formats/index.md)    |
| Runtime-enforced `description`               | An old page without frontmatter breaks `leap`                                                                                                                                                   | Authoring and lint enforce the field; the runtime degrades to an empty `about`                                                                           | [ADR-261211-02](../../../docs/261211-02-template-formats/index.md)    |
| One word for two authorities                 | An agent resolves a name to the artifact present in its path; a prose disclaimer under the same name changes nothing                                                                            | Distinct names: `interpreter` flies a loop, the `spec` step composes one                                                                                 | [ADR-261211-03](../../../docs/261211-03-loop-writer/index.md)         |
| Restating the composition rules              | A qualified restatement under the same vocabulary reintroduces the collision, and the rule count grows with the grammar                                                                         | Point at the spec; lint by reference, not enumeration                                                                                                    | [ADR-261211-03](../../../docs/261211-03-loop-writer/index.md)         |
| Runtime teaching in the authoring references | The interview teaches the system instead of hearing the job, and engine-named text breaks on a rename                                                                                           | Describe search, read, render, and write as acts; ban the engine's vocabulary and mirror the user's                                                      | [ADR-261211-03](../../../docs/261211-03-loop-writer/index.md)         |
| Prose-shaped charters                        | The path states no composition form, so the writer produces the form it states: a numbered list, no `<workflow>`, no `order`, and lint passes                                                   | Require the `<workflow>` block and `order` on every step, condition, and cycle; lint checks the form                                                     | [ADR-261211-03](../../../docs/261211-03-loop-writer/index.md)         |
| Writer-decided launch facts                  | The interview asks four facts and the writer invents name, description, and step names. A missing question and a missing parameter are one defect with two sides                                | The interview asks six and reads each back; the authoring consumes each answer                                                                           | [ADR-261211-03](../../../docs/261211-03-loop-writer/index.md)         |
| Dual-form acceptance                         | Two forms for one concept make the interface less clear, and the old form never goes away                                                                                                       | One form per `Leap` call: workflows named, free-form located with `{ at }`; no code accepts both                                                         | [ADR-261212-02](../../../docs/261212-02-template-entries/index.md)    |
| Verbs that hide their result                 | Action-named lookup verbs name neither result nor direction, so every reader re-derives what they return                                                                                        | Name each lookup verb for what it returns: entries, a call, candidate locations                                                                          | [ADR-261212-02](../../../docs/261212-02-template-entries/index.md)    |
| One word for three objects                   | `address` covered the key, the call, and the record, and a reader cannot tell which object a name refers to                                                                                     | One name per object: `at` the location, `Leap` the call, `Entry` the record                                                                              | [ADR-261212-02](../../../docs/261212-02-template-entries/index.md)    |
| Byte-moved prompt trees                      | A byte-move carries the source tree's vocabulary into a runtime that no longer speaks it: stale paths, dead consumers, malformed grammar. It ships clean because no check rejects retired words | Rewrite each page against the current runtime and tools; the tree assertion rejects retired vocabulary                                                   | [ADR-261212-03](../../../docs/261212-03-bugfix-workflow/index.md)     |
| Nested `<step>` wrappers in step pages       | The runtime loads a step page as one instruction: inner steps never execute, and the wrapper's `order` shadows the charter's                                                                    | Step pages are net-state prose; control grammar lives in the charter alone                                                                               | [ADR-261212-03](../../../docs/261212-03-bugfix-workflow/index.md)     |
| Unclosed control markup                      | The runtime renders text and never parses the grammar. An unclosed `<condition>` and a duplicated `order` ship and teach a malformed flow, never a failure                                      | Close every opened construct; a conditional child restarts at `order="1"`                                                                                | [ADR-261212-03](../../../docs/261212-03-bugfix-workflow/index.md)     |
| Untested shipped trees                       | A workflow is instruction text no call exercises: readable, shippable, untested. A declared step with no page is a runtime miss, never a load error                                             | The shipped tree is asserted: declared steps must match the served pages                                                                                 | [ADR-261212-03](../../../docs/261212-03-bugfix-workflow/index.md)     |
| A charter without frontmatter `description`  | The workflow ships and flies, and nothing else sees it. Search ranks frontmatter alone, so an undescribed charter never ranks, however many pages the tree ships                                | The charter and every routine carry `description`                                                                                                        | [ADR-261212-03](../../../docs/261212-03-bugfix-workflow/index.md)     |
| Content-order charters                       | The writer names content in an order, never structure: no identity, no boundaries, no mission, no criterion. The lint cannot check structure no instruction names                               | The charter carries `identity`, `forbidden`, `mission`, execution extras, and the `<workflow>` block, in that order; the lint checks presence and order  | [ADR-261212-04](../../../docs/261212-04-charter-shape/index.md)       |
| Judgment in the lint                         | Whether a section is any good is judgment, and a lint cannot grade judgment                                                                                                                     | The lint stays binary on presence and order; whether a `frame` was needed stays judgment                                                                 | [ADR-261212-04](../../../docs/261212-04-charter-shape/index.md)       |
| A pasted skeleton                            | The same shape forced on every page manufactures sections that change nothing                                                                                                                   | The shape is named, not templated. A section that does not change execution does not exist, and a step with one obvious sentence carries no `objectives` | [ADR-261212-04](../../../docs/261212-04-charter-shape/index.md)       |
| Grammar as a requirement                     | Requiring the control vocabulary pushes prose work into xml                                                                                                                                     | Grammar sits only where the work branches, repeats, or stops early; a linear step stays plain                                                            | [ADR-261212-04](../../../docs/261212-04-charter-shape/index.md)       |
| A description that teaches internals         | The description is the line search ranks; a tutorial about internals is not a searchable signal                                                                                                 | One plain sentence in frontmatter                                                                                                                        | [ADR-261212-04](../../../docs/261212-04-charter-shape/index.md)       |
| Refine beyond the corrections                | The launch reads every correction back, and pages the corrections did not name break the read-back                                                                                              | The cycle touches only the pages the corrections name; a removed step's page is deleted, `order` renumbered around the gap                               | [ADR-261212-04](../../../docs/261212-04-charter-shape/index.md)       |
| The bundled root as a runtime root           | Pages served from an npm cache carry hashed absolute paths, sandbox distrust, and no permission story: uneditable, unowned, release-gated                                                       | Lookup is the two installed homes only; `--install` copies the tree as-is as owned, editable artifacts; packaged paths never resolve at runtime          | [ADR-261215-02](../../../docs/261215-02-cmds-tools-dir/index.md)      |
| Baked absolute paths                         | Paths baked at install time go stale when a tree moves                                                                                                                                          | Resolve at read time, when the resolver holds the winning root; the as-is copy stays untouched                                                           | [ADR-261215-02](../../../docs/261215-02-cmds-tools-dir/index.md)      |
| A non-charter page at the routine root       | Its entry inverts to the routine's charter call, which resolves charter-first: the page ships indexed but unreachable, and the flight that needs it hard-stops                                  | Addressable pages live in `steps/`                                                                                                                       | [ADR-261217-01](../../../docs/261217-01-record-doc-claiming/index.md) |
| A routine standing in for a workflow         | The resolver keys on workflow names, so the address misses on every shape; its suggestion names the charter, not the page                                                                       | The address names the workflow; a routine's step page is `leap({ name, routine, step })`                                                                 | [ADR-261217-01](../../../docs/261217-01-record-doc-claiming/index.md) |

## Contradictions

None documented.

## Related

- [Control Grammar](../../concepts/control-grammar.md): the control-flow vocabulary workflows are authored in.
- [Recipes](recipes.md): the deterministic recipes the writing path can author against.
- [Install Experience](../install-experience.md): the install surfaces that receive the rendered record and agent texts.
- [Configuration](../configuration.md): the configuration surface workflows resolve through.
- [Control Plane](../control-plane.md): the server machinery that serves and flies the workflows this domain authors.

## Evolution

| Date       | ADR                                                                   | Key Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Change                                                                                                 |
| ---------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 2026-12-11 | [ADR-261211-02](../../../docs/261211-02-template-formats/index.md)    | Multi-format templates resolved root-precedence-first. Flat frontmatter, `description` as the authoring contract. BM25 description search returning `about` and `kind`. Exact `kind: inline` runs a page as dialogue                                                                                                                                                                                                                                             | Formats, frontmatter search, and page kind added                                                       |
| 2026-12-11 | [ADR-261211-03](../../../docs/261211-03-loop-writer/index.md)         | One prompt root rendered at the runtime edge. The OS split into runtime fragments, with `interpreter` flying and the `spec` step composing. One skill record delivered to catalog and install, with rendering before any write. `qtm` routing with in-session inline flight. The bootstrap interview plus writing workflow, with six confirmed launch answers                                                                                                    | Prompt unification, the runtime/authoring authority split, and the Loop Writer authoring path added    |
| 2026-12-12 | [ADR-261212-02](../../../docs/261212-02-template-entries/index.md)    | Entry terms with ordered `at`. One form per `Leap` call: workflows named, free-form located with `{ at }`. Lookup verbs named for their results. Free-form wire `{ path }` → `{ at }`. `not_found` echoing the call object with `did you mean`                                                                                                                                                                                                                   | Address terms replaced by entry terms across the lookup                                                |
| 2026-12-12 | [ADR-261212-03](../../../docs/261212-03-bugfix-workflow/index.md)     | Authored-tree form asserted: net-state step pages with no nested `<step>` wrappers. Closed conditions, the child restarting at `order="1"`. Frontmatter `description` on the charter and every routine. `docs`/`okfs` wiring with no literal bundle or records paths. The shipped tree asserted against its declared steps                                                                                                                                       | The bugfix workflow rebuilt to resolve end to end; repair bounded to the prompt tree, no engine change |
| 2026-12-12 | [ADR-261212-04](../../../docs/261212-04-charter-shape/index.md)       | Authored pages take the shape contract the Control Grammar concept owns, linted binary on presence and order. Authored-tree discipline: no frontmatter on step pages, self-closing dynamic steps, kebab-case names. The writing loop forks on `kind` into `create` and `refine`, with a dedicated refine interview                                                                                                                                               | Authored-page shape and the create/refine fork added                                                   |
| 2026-12-17 | [ADR-261217-01](../../../docs/261217-01-record-doc-claiming/index.md) | The bugfix write step's format leap resolves: the format page lands in `steps/` on the installed root and in the seed. `write.njk` addresses it by the served `{ name, routine, step }` shape: one file move, one line edit, no engine change. Non-charter pages at a routine root are shadowed by charter-first resolution; addressable pages live in `steps/`. The retired `at`-form workaround `["workflows", "lean", "bugfix", "format"]` no longer resolves | Bugfix delivery unblocked; the addressable-page convention added                                       |
| 2026-12-18 | [ADR-261218-01](../../../docs/261218-01-workflow-audit/index.md)      | The workflow audit applied to the installed surface: dynamic steps self-closing, nested scaffolding stripped to prose, step pages frontmatter-free, and every spawn named in full                                                                                                                                                                                                                                                                                | The audit's grammar and spawn-naming rulings landed                                                    |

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
