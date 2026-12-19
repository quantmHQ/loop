---
title: Authoring Run Answers
description: The interview asks six launch answers and the authoring renders each into the artifact
dependency: 12-authoring-run-diagnosis.md
---

# Changelog: Authoring Run Answers

## Summary

The interview now asks and reads back six answers before the leap: scope, kind, routine, name, description, and step names. The bootstrap charter receives them as params, resolves the target from scope, routine, and name, and hands every step the same set. The writing steps render the answers into the artifact, and the lint states the passing artifact as a nested checklist.

## Interface

| Param         | Values                           | Consumed as                                                  |
| ------------- | -------------------------------- | ------------------------------------------------------------ |
| `scope`       | `project`, `machine`             | `.agents/quantm/workflows/` or `~/.agents/quantm/workflows/` |
| `kind`        | `inline`, `agent`                | `kind: inline` in charter frontmatter; absent for `agent`    |
| `routine`     | `new`, or a parent workflow slug | `workflows/<name>/` or `workflows/<routine>/<name>/`         |
| `name`        | confirmed slug                   | folder name and every charter `name`                         |
| `description` | confirmed line                   | charter frontmatter verbatim                                 |
| `steps`       | confirmed names, one per line    | `steps/<name>.md` and a matching charter `name`              |

`kind` keeps the runtime's two values. Absence means `agent`; the interview passes `agent` explicitly. No new vocabulary enters the runtime.

## Interview

`skills/qtm/references/bootstrap.md` Launch settles six answers, one at a time, and reads each back. The picture and assumptions are carried unchanged. The target is no longer asked: it is derived from scope, routine, and name.

## Authoring

`workflows/bootstrap/charter.njk` accepts `picture`, `scope`, `kind`, `routine`, `name`, `description`, `steps`, and `assumptions`, and renders the resolved target. A missing param still stops the loop with one question.

`steps/charter.njk` writes `charter.md` as net state: frontmatter with the confirmed `description` and `kind: inline` only for `inline`; a body holding the trigger, the input, an ordered `<workflow>`, and the output.

`steps/step.njk` writes one page per confirmed name, at the confirmed folder, with control placement and `order`.

## Lint

`steps/lint.njk` is a nested markdown checklist. Top rows name the artifact under test — the loop, the charter, each step page — and the checks nest under the row they belong to. A check that applies to more than one artifact repeats under each row rather than living in a global list. The send-back rule sits below the checklist as prose.

## Vocabulary correction

`12-authoring-run-diagnosis.md` named the counterpart to `inline` as `helper`. The runtime has only `inline` and `agent`, with `agent` as the default, and has had those values since `f147965`. The implementation copied the doc's word as a `form` param and had to be corrected in this pass. The doc now uses `kind`.

## Deferred

- The inline and checklist step forms. Every step stays page-loaded.
- `steps/lint.njk` still requires one page per part, which blocks inline steps.

## Verification

```sh
pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1
```

Four targets pass. The test run is 16 suites and 129 tests, including target resolution across scope and routine, the six answers reaching the charter, step, and lint renders, and the markdown checkbox assertion.
