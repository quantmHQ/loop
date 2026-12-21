---
type: Domain
title: Control Plane
description: The control plane — the runtime authority that loads dynamic step instructions, resolves their commands to real paths at read time, owns cycle cursors and closure checks, and terminates flows on halt.
donts: Not about the authored workflows themselves, and not about the vocabulary they are written in.
parent: root
timestamp: 2026-12-17
---

# Control Plane

> The control plane — the runtime authority that loads dynamic step instructions, resolves their commands to real paths at read time, owns cycle cursors and closure checks, and terminates flows on halt.

## Problem

Instructions arrive all at once, recency bias lets the latest context dominate, and agents drift: cold starts, lossy compaction, context rot, context gravity, prompt gaming. A workflow turns that bias into control only when a runtime enforces it: text enforces nothing. The control plane provides the enforcement: hiding future steps, loading instructions one at a time, owning the cycle cursor, checking closure, terminating flows on halt. With the context blind to what comes next, every transition becomes a chance to reorient, filter, and reteach. Without that enforcement, the workflow is a document nobody executes as designed: steps load alone, workers invent what never flew, process words have no target.

## Architecture

### Skill Routing

The `qtm` skill classifies a request once, by meaning, and never again.

| Request                                                                                       | Routing                                                                             |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Authoring: make a new workflow; `bootstrap` is an alias                                       | the bootstrap reference                                                             |
| Refining: change an authored workflow; add, remove, or refine its steps; `refine` is an alias | the refine reference                                                                |
| Anything else, one whole-loop fit                                                             | name the loop in one line, then branch on its `kind`                                |
| `kind: inline`, or the user says run it here                                                  | the inline reference; leap and fly in this session                                  |
| `kind: agent`, or the user says as a helper                                                   | the agent reference; `flywheel` gets the request verbatim and the loop name         |
| No whole-loop fit                                                                             | say so in one line, ask what they want done, offer to make one; never invent a loop |

Naming a workflow is not authoring: making one is authoring, changing one is refining. Whole-loop matches only: a match carrying a `step` or `routine` is part of a loop, not the loop. A match fits when one line states what it does and why it answers the request; when several fit, name the top two and ask.

The skill never speaks `kind`, `inline`, or `agent` to the user. It says "runs here" or "runs as its own helper", and the user's words win over `kind`. Missing tools degrade instead of dead-ending. With no `loops`, forward to `flywheel` and say so. With no `flywheel`, offer to fly the loop inline, and fly it here only on a yes. With neither, leap the loop they named.

### Named Entry

A loop named in the request is entered, never searched for: the rule the skill, the pilot glossary, and the flywheel startup all state. The flywheel startup leaps the named loop, name and routine verbatim. With no loop named it searches, leaps one match, asks between several, and asks when there are none. `not_found` reports the name and the suggestion and stops; another loop is never leapt in its place. No work begins before the charter is in hand.

### Step Lane

The skill's job ends at identify and load. Classification searches the loops against the request's own words: judgment maps the request to an address, and the skill teaches no syntax. A step request loads the charter first, the step second, and runs one step: a step never loads alone. The charter re-teaches where the step's own page is thin. A step page references nothing it does not carry, and the charter is what makes those references resolve.

### Loop Lane

`kind` decides how a loop request runs. `inline` loads the inline reference and flies the loop in the caller's session. Anything else, including `kind` absent (which is `agent`), dispatches to the flywheel carrying exactly two things: the loop and the request; nothing else travels. The fork serves the loops that exist; `bugfix` and `debug` join `lean` in a later pitch.

### Addresses

A request lands on an address: a name / routine / step composition. The authoring loop is served at `core / workflow`, its lint step at `core / workflow / lint`. The move is the path change and nothing else: engine-silent, and the `kind` fork keeps working untouched. The authoring lane's interview and writing steps fly as they did: the move retires the word, not the lane. Legacy words still route: judgment absorbs them at classification, so no alias registry exists to maintain. Steps stay just-in-time: a step request lands on a step address, and no step is promoted to make a request routable.

### Inline Flight

The inline reference flies a matched loop in the caller's session: no identity to assume, no handoff, no sub-agents. The workflow is already chosen; the reference never searches again. Enter at the top with `leap`; read the charter in full before any step. Fly one step at a time in charter order, branches and repeats included. What the user supplied travels as `params`, under the names the charter asks for, on every leap that needs them. If the charter asks for something the user did not give, ask before flying.

Stops: `not_found` names what is missing and how far the run got; never write the missing page, never swap in a similar loop. A halt stops at once with its reason and the artifacts so far. A repeat at its limit flies the charter's overflow, or with none stops and reports what is still unmet. A missing tool or helper is named, and the work happens in-session when it can. The closing report carries the outcome, every artifact with its exact path, and what was left undone.

### Description Search

`loops` ranks the entry plus its frontmatter values, the description weighted as the summary line. Every positive hit returns, ordered by score, ties by entry. Matches carry `{ leap, about, kind }`; `about` is the description or an empty string. The caller sees what a loop does before leaping instead of a bare name. The match's `leap` goes to the tool without a change: a content match handed straight back renders the same bytes.

### Resolution Order

Root precedence first, extension priority second: `<project>/.agents/quantm`, then `~/.agents/quantm`, then the framework home; inside one root, `.qtm` before `.md` before `.njk`. A project file always beats a bundled file: the inverse order would let a shipped `.qtm` shadow a user's `.md`. One dedupe rule covers roots and extensions: the first root that lists an entry keeps it, so a later root cannot shadow it. `leap` resolves a named call to its one entry and renders it.

A miss answers in call objects. `not_found` echoes the received call as JSON. `did you mean` carries the `leap` of the nearest entry and is omitted when no entry exists. Either line goes back to `leap` unchanged: the agent needs the call form most when the lookup fails.

### Probe Resolution

`leap({ probes: { name, routine? } })` returns a loop's saved probe requests, flattened to one `probe-name: request` line per probe, the request verbatim. There is no `step`: probes resolve for the whole loop, and the eval cycle flies every saved probe. The form is strict and slug-validated, exclusive with the workflow, `at`, and cmds forms. Resolution follows root precedence with no merge. The walk seeks `workflows/{name}/{routine}/probes.yaml`, or `workflows/{name}/probes.yaml` when no routine is given, routine-strict with no cross-level fallback. The first root whose file parses to a map wins.

Absence returns `no_probes`: a success answer and the literal `core / eval`'s validate step stops on. A misspelled probe name returns it too, accepted while the call is cheap to re-check. A malformed file warns and is skipped, the chain continues; a non-string request warns and skips its entry. The resolver carries no purpose vocabulary: it serves requests and never interprets them.

Probes are flight-invisible by extension: the entry walk admits only `.qtm`, `.md`, and `.njk`. A probes file beside the charter is no entry: not scanned, not search-ranked, not leapable. The `core / eval` charter's forbidden line (never let a flight see its probes) is enforced by the extension list, not by politeness. No `_` prefix is needed.

One reader serves the data files: cmds, config, and probes each read `.toml` then `.yaml`, toml outranking yaml and shadowing it malformed or not. The ship/modify contract spans both serializations. The bundled seed ships as yaml. An adopting repo pins either format at its own root and wins by root precedence: the next eval flies theirs, no page edited.

### Command Resolution

A cmds step table accepts two entry shapes, resolved at read time in `cmds()`. The string shape is trusted text, returned untouched. The table shape assembles `command`, the resolved `filename`, and `args` with single spaces; absent parts leave the line. `command` is the leading fragment: a binary, or a binary with flags; alone, the assembled line is the whole shell line. `filename` resolves to the absolute path of `_cmds/<filename>` beside the winning cmds file: the winning root owns it, no cross-root search. The delivered contract is unchanged: the step still exposes flat `alias: command` lines.

The engine states the facts it already holds; judgment stays with the flight. `{okf}` and `{adrs}` resolve to the bundle and records paths from the same `paths(config)` source the pages receive: the `filename` class of fact. Every other `{braced}` word travels verbatim: a hint the flying LLM resolves with the repo, the config, and the task.

Resolution happens when the command is read, never when the tree is installed: baked paths go stale when a tree moves; read-time paths self-heal. The cost is one join per entry per call. The resolver never drops an entry. A missing `_cmds/` file or a primitive where a command was meant warns loudly on stderr, and the assembled line still returns, miss visible. The flight agent holds intent and signal together and judges. `no_commands` answers only an empty table.

The landed binding:

```toml
[net-state.lint]
command = "python3"
filename = "mechanical.py"
args = ["--wiki", "{okf}", "--changed"]
```

### One Prompt Root

Every prompt surface lives under one root: `workflows/`, `skills/`, `agents/`, and the shared fragment directory `_os/`. The tree ships verbatim: nothing renders at build time, and the framework home is the same tree under the build and the test run. The home order stays project, user, framework. The entry walk skips top-level `agents` and `skills` in every root, plus every `_`-prefixed entry at any depth. Entries keep the `workflows` prefix; extension priority and the workflow call forms are untouched.

### Runtime Rendering

One renderer owns the template environment, the rendered skill record, and the agent text, rooted at the homes in precedence order. Bare includes resolve across roots, so a project workflow can include a framework fragment. Rendering happens at the point of use: workflows render at `leap`, the skill record at startup and `--install`, agent texts at `--install`. Nothing the renderer reads varies between renders, so repeated renders produce identical bytes and the catalog digest is stable.

### Kind

An optional frontmatter key marks how a page runs. `agent`, the default, is flown by an agent one leap at a time; `inline` runs the page in the same session as a dialogue. Only an exact `kind: inline` opts out. An absent key, a typo, or any other value falls back to `agent`, so a malformed value never silently changes how a page runs. It is metadata on the page, stripped with the rest of the block before delivery, not a protocol field.

### OS Fragments

`_os/` holds the shared runtime fragments: seven, each a unit one surface can take or leave. `identity` carries the welcome, the forbidden block, and the mission; only flywheel takes it. `interpreter` carries the `step`, `condition`, and `cycle` constructs and the `name`, `order`, `inline`, and `halt` levers, declarative with no tool names. The remaining five are `flight`, `weapons`, `handoff` (sub-agent handoff), `comms` (last, plain), and `glossary`.

Consumers: each harness agent takes the full set. The inline reference takes `interpreter`, `flight`, `weapons`, `comms`, and `glossary`, without identity or handoff, because it runs in the caller's session. The bootstrap charter takes `interpreter` for the shape of the loop it writes. `_os` carries no authoring rule and no page shape: the authoring path carries its own.

### Skill Record

The server implements no skill transport of its own. It builds one record of every skill's published files, earlier roots winning, and hands it to the skills extension. The record is the filter: skill references publish; `_os/` fragments and agent templates never do. Startup loads the record into the catalog; `--install` writes the same bytes to the harness skill paths. One record, two delivery paths, identical bytes. A harness without extension support resolves references from the filesystem exactly as a client resolves them from the catalog.

### Install Render Pass

`--install` renders the skill record and every agent template after harness and scope selection, before any action is computed. Actions carry rendered text: planning compares the supplied text and never renders; applying writes what planning produced. A template error in the record or any agent render stops the pass before the first write, so a failed render writes nothing.

## Anti-patterns

| Anti-pattern                                 | Why it fails                                                                                                                   | Correct approach                                                                                                    | Source                                                          |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Loading a step alone                         | The checklist arrives with no charter: no engine premise, no world the step operates in; a page pointing at facts nobody holds | Charter-then-step: the charter re-teaches where the step page is thin and makes its references resolve              | [ADR-261213-01](../../docs/261213-01-qtm-step-runs/index.md)    |
| Loading only the page for one step run       | Loading a whole charter for one step looks wasteful, and the page alone is the failure being fixed                             | Load the charter before the step, every time                                                                        | [ADR-261213-01](../../docs/261213-01-qtm-step-runs/index.md)    |
| A phrase-matching engine                     | Synonym tables and intent classifiers must track every way a request names the work, forever                                   | `loops` search plus judgment map the request's own words to an address; the skill carries no phrase list            | [ADR-261213-01](../../docs/261213-01-qtm-step-runs/index.md)    |
| An alias registry for legacy words           | A compatibility layer for muscle memory is a registry maintained forever                                                       | Judgment absorbs legacy words at classification; no registry exists to maintain                                     | [ADR-261213-01](../../docs/261213-01-qtm-step-runs/index.md)    |
| A rename treated as a restructure            | Reading a path move as retire-`kind`, split-routines, redistribute-pages invents work the move does not need                   | Resolution follows the path: the move is the path change and nothing else, engine-silent                            | [ADR-261213-01](../../docs/261213-01-qtm-step-runs/index.md)    |
| Process words as addresses                   | Process names are global, not locations; a request carried by one resolves to nothing                                          | Land requests on a name / routine / step composition                                                                | [ADR-261213-01](../../docs/261213-01-qtm-step-runs/index.md)    |
| Extension priority before root precedence    | A shipped `.qtm` shadows a user's `.md`                                                                                        | Root precedence first; extension priority only breaks ties inside one root                                          | [ADR-261211-02](../../docs/261211-02-template-formats/index.md) |
| Fuzzy `kind` values                          | A typo silently changes how a page runs                                                                                        | Only exact `inline` opts out; any other value falls back to `agent`                                                 | [ADR-261211-02](../../docs/261211-02-template-formats/index.md) |
| Per-surface prompt copies                    | Three directories with three loaders duplicate every shared text, and two copies diverge                                       | One prompt root; bare includes resolve across roots                                                                 | [ADR-261211-03](../../docs/261211-03-loop-writer/index.md)      |
| Search-first for a named loop                | "Most appropriate" invites the agent to overrule the user's choice; a second search returns a different loop                   | Enter the named loop; search only when none is named                                                                | [ADR-261211-03](../../docs/261211-03-loop-writer/index.md)      |
| Speaking `kind` to the user                  | `inline` and `agent` are routing words the user cannot act on                                                                  | "Runs here" or "runs as its own helper"; the user's words win over `kind`                                           | [ADR-261211-03](../../docs/261211-03-loop-writer/index.md)      |
| Launching a partial match                    | A step page ranks first and runs as a mission with no charter                                                                  | Whole-loop matches only; `not_found` stops; never leap another loop in place                                        | [ADR-261211-03](../../docs/261211-03-loop-writer/index.md)      |
| Text-shaped miss response                    | A slash-joined key the agent must split before calling `leap` fails the agent at the moment it most needs the call form        | `not_found` and `did you mean` return call objects the agent hands back unchanged                                   | [ADR-261212-02](../../docs/261212-02-template-entries/index.md) |
| Probes visible to flights                    | A flight that can read the test optimizes for it: gamification at the loop level, the exact failure the engine exists to stop  | Flight-invisible by extension: the extension list enforces it, not politeness; no `_` prefix needed                 | [ADR-261214-02](../../docs/261214-02-loop-eval/index.md)        |
| Command paths baked at install               | Baked absolute paths go stale when a tree moves; the miss surfaces far from the cause                                          | Resolve at read time: the engine joins the real `_cmds/` path per call                                              | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)   |
| Dropping a malformed command entry           | A dropped line hides the miss: the flight agent loses intent and signal together and cannot judge what it never sees           | Warn loudly on stderr and return the assembled line anyway, miss visible; `no_commands` answers only an empty table | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)   |
| Engine-held paths left to the flight's guess | Bundle and records paths are not judgment: a hardcoded `--wiki` is cwd-fragile, a guess misses                                 | Resolve `{okf}` and `{adrs}` from the config paths the engine already passes the pages                              | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)   |

## Contradictions

None detected.

## Related

- [Workflows](workflows/index.md) — the authored loops, their shape, and the writer path: what the control plane serves.
- [Install Experience](install-experience/index.md) — the install surfaces that receive the rendered record and agent texts.
- [Control Grammar](../concepts/control-grammar.md) — the vocabulary the served instructions are written in.

## Evolution

| Date       | ADR                                                             | Key Decision                                                                                                                                                                                                                                                                                                        | Change                                                                |
| ---------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 2026-12-11 | [ADR-261211-02](../../docs/261211-02-template-formats/index.md) | Templates resolve root-precedence-first: `.qtm` before `.md` before `.njk` inside one root, the first root listing an entry keeping it. Frontmatter `description` is search metadata: `loops` ranks description-weighted and returns `{ leap, about, kind }`, and only exact `kind: inline` runs a page as dialogue | Serving resolution, description search, and page kind added           |
| 2026-12-11 | [ADR-261211-03](../../docs/261211-03-loop-writer/index.md)      | One prompt root ships verbatim and renders at the point of use, bare includes resolving across roots. One skill record reaches catalog and install as identical bytes. The `qtm` skill routes authoring, refining, and whole-loop fits, and inline flight runs the caller's session                                 | Prompt root, skill record, skill routing, and inline flight added     |
| 2026-12-12 | [ADR-261212-02](../../docs/261212-02-template-entries/index.md) | A miss answers in call objects, never text: `not_found` echoes the received call, and `did you mean` carries the nearest entry's `leap`. Both go back to `leap` unchanged: the agent needs the call form most when the lookup fails                                                                                 | Miss-response contract added                                          |
| 2026-12-13 | [ADR-261213-01](../../docs/261213-01-qtm-step-runs/index.md)    | Step requests load charter-then-step: a step never loads alone. Loop requests fork on `kind`: `inline` flies in-session, otherwise dispatch to the flywheel with the loop and the request. `bootstrap` is retired for the address `core / workflow`, a path move, engine-silent                                     | Domain introduced                                                     |
| 2026-12-14 | [ADR-261214-02](../../docs/261214-02-loop-eval/index.md)        | `leap({probes})` resolves a loop's saved probe requests: flight-invisible by extension, `no_probes` on absence, toml over yaml across the data files. `lean / code` ships the bundled probes.yaml seed                                                                                                              | Probe resolution added; the saved-probe cycle awaits its first flight |
| 2026-12-15 | [ADR-261215-02](../../docs/261215-02-cmds-tools-dir/index.md)   | Cmds step tables accept a table shape beside the string: `command`, engine-resolved `filename`, `args` hints; `{okf}`/`{adrs}` resolve from the config paths the pages receive. Read-time resolution, never install-baked; the resolver warns and never drops; `no_commands` answers only an empty table            | Command resolution added                                              |

## Implementation References

- `workflows/core/workflow/charter.njk`
- `workflows/core/workflow/steps/lint.njk`
- `inline.md`
- `entries.ts`
- `leap.ts`
- `main.ts`
- `datafile.ts`
