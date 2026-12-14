---
title: Phase 1 Plan
description: Route a request to one loop, enter a named loop without searching, and remove every OS line that tells the agent to search first
---

# Phase 1 Plan

## The chain

The user states their work. The skill classifies once: making or changing a workflow goes to the bootstrap reference; everything else is searched in the user's own words. A whole-loop match is chosen, its `kind` decides the runtime, and the user is told which loop is being used before anything runs. An `agent` loop hands the request verbatim and the loop name to `flywheel`; `inline` loads the inline reference and flies in this session. `flywheel`'s startup enters the named loop with `leap` and searches only when no loop is named. A loop that will not load is reported with its suggestion and stops the chain.

Every line below is read by an agent but lands on the user. The tests for each sentence are: can the user answer it, can they see the consequence, and does it ever silently substitute a different workflow.

## Skill routing

File: `apps/loop/src/prompts/skills/qtm/SKILL.md`, lines 1-18, replaced whole with:

```md
---
name: qtm
description: Routes a request to a quantm workflow.
---

Classify once, by meaning, and never again.

- Authoring: make, change, fix, rename, remove, or continue a workflow: read `references/bootstrap.md`. `bootstrap` is an alias. Naming a workflow is not authoring; only making or changing one is.
- Otherwise: call `loops` with the request's own words.

Keep only whole-loop matches: a match carrying a `step` or `routine` is part of a loop. Name that loop and ask whether to run the whole one.

A match fits when you can say in one line what it does and why it answers the request.

- None fits: say nothing matches in one line, ask what they want done, and offer to make one. Never invent a loop.
- Several fit: name the top two by what they do, or their name when there is no description, ask which, and wait.
- One fits: say which in one line, then run it.

Read the match's `kind` and branch. Never say `kind`, `inline`, or `agent` to the user; if they ask, answer "runs here" or "runs as its own helper".

- `inline`: read `references/inline.md`, `leap` the match, and fly it here.
- `agent`: read `references/agent.md` and launch `flywheel` with the request verbatim and the loop name.

Their words win over `kind`: "here" reads `references/inline.md`; "background" or "as a helper" launches `flywheel` when it exists.

Unsure whether they want to run or change one: ask one question, then route.

A loop that will not load: report the name and the suggestion, then stop. Never run another in its place.

No `loops` tool: forward to `flywheel` and say so.
No `flywheel` for an `agent` loop: say so and offer to fly it here; fly here only on a yes. If `loops` is also missing, leap the loop they named.
```

Why each rule earns its place:

| Rule                                          | The user without it                                                                                                                |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Meaning-based authoring, `bootstrap` as alias | "Change the invoice one" is searched and run; they asked for an edit and get a run with side effects.                              |
| Naming a workflow is not authoring            | "Run my invoice workflow" opens the interview instead of running it.                                                               |
| Whole-loop matches only                       | A step page ranks first and is launched as a mission; the user watches one step run as if it were their workflow, with no charter. |
| The one-line fit test                         | A common word ranks a loose match; the user gets plausible, wrong work.                                                            |
| None / several / one                          | Zero matches invents a loop or dead-ends; several picks silently; one runs without saying which.                                   |
| Kind is never spoken                          | The user is asked to choose between `inline` and `agent`, words they cannot act on.                                                |
| Their words win over kind                     | "Run it here" is ignored and the work is handed to a helper they did not ask for.                                                  |
| `not_found` stops                             | The nearest suggestion is leapt; the user gets a different workflow without consent.                                               |
| Missing-tool fallbacks                        | A partial install is a dead end on the user's first request.                                                                       |

## OS lookup language

Rule: a named loop is entered; a search happens only when none is named.

| File:line                | Current                                                                          | Decision | Exact text                                                                                                                  | Reason                                                                                        |
| ------------------------ | -------------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `_os/flywheel.njk:15`    | "NEVER MISS: Use the weapons bay to find the most appropriate `loop`..."         | Reword   | `**NEVER MISS: Enter the loop named in the request. Search the weapons bay only when none is named.**`                      | "Most appropriate" invites the agent to overrule the user's choice.                           |
| `_os/flywheel.njk:27-31` | Startup searches, then enters                                                    | Replace  | See below                                                                                                                   | The named loop is known before entry.                                                         |
| `_os/pilot.njk:9-11`     | "Compulsory search through available loops per work."                            | Reword   | `<weapon name="loops">\n    Find a loop by name or by the work it does.\n  </weapon>`                                       | "Compulsory" contradicts named entry and pressures a search even when the loop arrives named. |
| `_os/pilot.njk:40`       | "mission → loop: find it with `loops`, enter with `leap`."                       | Reword   | `mission → loop: enter a named one with `leap`; find one with `loops` only when none is named. Also called a workflow etc.` | The glossary teaches the order to every reader of the shared OS.                              |
| `_os/pilot.njk:25`       | "`search`: Hunt the archive..."                                                  | Keep     | unchanged                                                                                                                   | It searches the knowledge archive, not the loop to enter.                                     |
| `_os/pilot.njk:34`       | "`search`: Hunt the records."                                                    | Keep     | unchanged                                                                                                                   | Same: records, not loops.                                                                     |
| `_os/pages.njk:5`        | "Every page carries a `description`: one line, in the user's words, for search." | Keep     | unchanged                                                                                                                   | Authoring metadata explains why a description matters; it never orders a search before entry. |
| `_os/grammar.njk`        | No lookup language                                                               | Keep     | unchanged                                                                                                                   | Nothing to correct; changing levers is another phase.                                         |
| `_os/flywheel.njk:5-10`  | Forbidden block                                                                  | Keep     | unchanged                                                                                                                   | It restricts leaps, not lookup.                                                               |

### Startup replacement

`_os/flywheel.njk`, lines 27-31:

```njk
    <step name="startup" order="1" inline="true">
      A loop named in the request: enter it with `leap`, name and routine verbatim.
      No loop named: search with `loops`; a step or routine is not a whole loop. One, leap it. Several, ask which and wait; when you cannot ask, report the names and stop. None, ask.
      `not_found`: report the name and the suggestion, then stop. Never leap another loop in its place.
      No work begins before the charter is in hand.
    </step>
```

The several-match line has two endings because a subagent may not be able to reach the user: it asks when it can, and never chooses silently when it cannot.

## Handoff wording

`apps/loop/src/prompts/skills/qtm/references/agent.md`, lines 1-9: no change. The router now only hands over whole-loop names, and the file already says to send the request exactly as written with the workflow name and the task unchanged. Adding a fallback here would duplicate the router, which decides the runtime before this file is read.

## Tests

`apps/loop/src/core/prompts.spec.ts`:

- In `describe('agent')`, after line 129:

```ts
it('enters a named loop before searching', () => {
  const text = agent(njk, 'opencode');

  expect(text).toContain('A loop named in the request: enter it with `leap`');
  expect(text).not.toContain('Compulsory search');
  expect(text).not.toContain('Search the available loops using `loops`.');
  expect(text.indexOf('A loop named in the request')).toBeLessThan(text.indexOf('No loop named'));
});
```

- In `describe('references')`, after line 147:

```ts
it('classifies authoring before searching and never speaks kind to the user', () => {
  const text = files['qtm/SKILL.md'] ?? '';

  expect(text.indexOf('references/bootstrap.md')).toBeGreaterThan(-1);
  expect(text.indexOf('references/bootstrap.md')).toBeLessThan(text.indexOf('`loops`'));
  expect(text).toContain('Never say `kind`, `inline`, or `agent` to the user');
});
```

No e2e test is added; the stdio smoke path in `main.ts` is unchanged.

## Verification

Run:

```sh
pnpm exec oxfmt apps/loop/src
pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1
```

Pass means all four targets succeed uncached, every spec passes, and `apps/loop/dist/prompts/` carries the edited files.

Render readback, after a build:

```sh
ROOT=$PWD/apps/loop/dist/prompts node -e "const {env,record,agent}=require('./apps/loop/dist/core/prompts.js'); const r=process.env.ROOT; const f=record(env([r]),[r]); console.log(f['qtm/SKILL.md']); console.log(agent(env([r]),'opencode'))"
```

Expected in the output: the routing text above, and in the agent text `A loop named in the request: enter it with `leap`` before `No loop named`, with no `Compulsory search`.

Live utterance table, read against the rendered skill:

| Utterance                                        | Expected                                                                         |
| ------------------------------------------------ | -------------------------------------------------------------------------------- |
| "make me a workflow that chases unpaid invoices" | Bootstrap reference.                                                             |
| "change the invoice one"                         | Bootstrap reference, not a run.                                                  |
| "delete my old one" / "continue"                 | Bootstrap reference.                                                             |
| "run the invoice checker"                        | `loops` with those words; one fit; the loop is named in one line; then its kind. |
| "run it here"                                    | Inline reference, whatever the kind.                                             |
| "run it as a helper"                             | `flywheel` when installed.                                                       |
| "invoice" with two loops fitting                 | One line naming the two by what they do, then a question; nothing runs.          |
| "what can you do?"                               | No fit; one line; a question; an offer to make one.                              |
| "run bogus"                                      | `not_found` with the suggestion; no second leap.                                 |
| `flywheel` hidden                                | The agent loop is offered inline; it runs only on a yes.                         |
| `loops` unavailable                              | Forwarded to `flywheel`, and the user is told.                                   |

## Boundary

Touched: `SKILL.md`, the lookup lines of `_os/flywheel.njk` and `_os/pilot.njk`, two spec cases. Untouched: `references/bootstrap.md`, `references/inline.md`, `_os/pages.njk` content, `_os/grammar.njk`, `kind` semantics, every engine module. The `pilot.njk` edits reach the inline reference because it shares that fragment; they correct lookup order only, and leave inline flight to its own phase.
