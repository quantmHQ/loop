---
title: Template Entries and the at Form
description: 'Change the address terms to entry terms and use { at } for free-form templates'
---

# Template Entries and the at Form

## Summary

The template lookup code is in `src/tools/loop/addresses.ts`. It uses the name "addresses". This proposal changes the name to "entries". It also changes the free-form call form from `{ path }` to `{ at }`.

An `Entry` is one template from the lookup. An `Entry` has four fields: an ordered `at`, a `Leap`, a root, and a file. A workflow keeps the `{ name, routine?, step?, params? }` form. The `{ at }` form is only for free-form templates. An example of a free-form template is augmented data for a step. The schema, the tool interface, and the code use the same word.

## Problem

### One word for three objects

The code uses the word "address" for three different objects: the key, the call, and the record. The same array has the name `segments` on the entry and `path` on the call. A reader cannot tell which object a name refers to.

### The function names do not show the result

`list()` lists entries. `invert()` changes a key into a call. `compose()` changes a call into possible keys. These names do not show the result or the direction. `homes` is a second name for `roots`. `PROMPTS` is a directory constant in `src/tools/loop/addresses.ts`. Its name is the same as the name of `src/core/prompts.ts`.

### The failure message is not a call

When a template is missing, `leap` returns `not_found` and the key as a slash-joined string. It also returns the nearest key in the same form. The agent cannot give this text to `leap`. The agent must split the text into an array. The agent needs the call form most when the lookup fails.

### Workflows and free-form templates share a default form

Today `invert` can return `{ path }` for a key under `workflows/`. This code cannot run for a real file. But the type does not show the difference between a workflow and a free-form template. A workflow has a name. A free-form template has a location.

## Proposal

### Terms

| Current term    | New term                   |
| --------------- | -------------------------- |
| `addresses.ts`  | `entries.ts`               |
| `Address`       | `Entry`                    |
| `segments`      | `at`                       |
| `PROMPTS`       | `BUNDLE`                   |
| `homes`         | deleted; `roots()` remains |
| `list()`        | `scan()`                   |
| `invert()`      | `name()`                   |
| `compose()`     | `seek()`                   |
| `PATH_SCHEMA`   | `AT_SCHEMA`                |
| `{ path }`      | `{ at }`                   |
| `templateRoots` | `dirs`                     |

`walk()` and `roots()` keep their names. `Entry.root` and `Entry.file` keep theirs. `Leap` keeps its name because it is the tool name.

`roots()` returns the directories. The name `dirs` holds the array. A local variable or a parameter must not use the name `roots`.

### The Entry type

The `Entry` interface has four fields.

```ts
interface Entry {
  at: string[];
  leap: Leap;
  root: string;
  file: string;
}
```

`at` is an ordered array. `file` is the file with its extension. `root` is the home directory of the entry. `leap` is the call that the entry answers.

### The call type

The `Leap` type in `src/tools/loop/schemas.ts` has two forms.

```ts
type Leap = { name: string; routine?: string; step?: string; params?: Record<string, unknown> } | { at: string[] };
```

A workflow uses a name. A free-form template uses a location. A call must use one form only.

### The rule for workflows

A workflow entry never has the `{ at }` form. Its `leap` always has a `name` field. A free-form entry always has the `{ at }` form. It never has a `name` field.

Today this rule is true. But `invert` has a `{ path }` default that cannot run. The proposal removes this default. The type and the behavior then agree. A test keeps the rule.

### The functions

`roots()` returns the home directories in order. `scan(dirs)` returns all entries. The first root wins. `name(at)` changes an `at` into a `Leap`. `seek(leap)` changes a `Leap` into possible `at` arrays.

`scan` replaces `list`. `name` replaces `invert`. `seek` replaces `compose` in `src/tools/loop/leap.ts`. `walk` stays private.

### What the agent sees

| Surface       | Workflow form                        | Free-form form |
| ------------- | ------------------------------------ | -------------- |
| `loops` match | `{ name, routine?, step? }`          | `{ at }`       |
| `leap` input  | `{ name, routine?, step?, params? }` | `{ at }`       |
| `not_found`   | `{ name, ... }`                      | `{ at }`       |

`loops` returns call objects in `matches[].leap`. The skill gives a match to `leap` without a change. The field name stays `leap` because it is the tool name.

### The failure message uses the call form

```text
not_found: {"at":["references","glossry"]}
did you mean: {"at":["references","glossary"]}

not_found: {"name":"lab","step":"phaze"}
did you mean: {"name":"lab","step":"observe"}
```

`not_found` returns the result of `name(preferred)`. `did you mean` returns the `leap` of the nearest entry. `nearest` returns the best `Entry`, or nothing. When there is no entry, the tool omits the second line. Both lines are call objects. The agent can give the suggestion to `leap` without a change.

### What does not change

- The tool names `leap` and `loops`.
- The workflow call forms and the workflow match shapes.
- The root order, the extension order, the rule for `_`, and the `workflows` prefix.
- The meaning of `Entry.root` and `Entry.file`.
- The skill text and the prompt text. No `at` value is in the text. The agent copies a match without a change.
- The MCP skills extension and the install paths.

### Change to the tool interface

The free-form form changes from `{ path }` to `{ at }`. This change applies to the `leap` input and to the `loops` output. The workflow forms do not change. The package is a technical preview. The changelog must record the break. Do not add code that accepts both forms. Two forms for one concept make the interface less clear.

## Other options

### Keep `path` and change the entry field to `path`

No. The code and the tool interface then agree. But `path` is also a term in `src/config.ts`. `at` is shorter and shows a location.

### Use `key` or `keys`

No. `keys` is an unordered set. `at` is ordered. In the tool interface, `keys` can mean credentials or map keys. It does not clearly mean a location.

### Use `sources()`

No. `src/tools/loop/loops.ts` has a local function `source()`. `src/core/ranker.ts` exports the type `Source`. Two names from one group in one file are not clear.

### Keep `homes`

No. `homes` is a second name for `roots`. The second name only prevents a local name conflict. `dirs` prevents this conflict and has one meaning.

### Accept both `{ path }` and `{ at }`

No. A schema with two forms for one concept is not clear. The old form never goes away.

## Limits

Other programs that write `{ path }` directly in the code will fail. This break is acceptable for a technical preview. The changelog must record it.

`scan`, `name`, and `seek` are new words. If `list`, `invert`, or `compose` remain in the code, the code has an error.

The `not_found` text changes. The skill tells the agent to report this text. The text starts with `not_found`, so the instruction is still correct.

## Rules

- A `workflows/**` entry always has `'name' in entry.leap`.
- An entry that is not under `workflows/` always has `'at' in entry.leap` and no `name`.
- `name(entry.at)` returns `entry.leap` for all entries.
- `seek(entry.leap)` includes `entry.at` for all entries.
- The first directory from `roots()` that contains an `at` owns it. A later directory cannot replace it.

## Checks

- `pnpm nx test @quantm.io/loop` and `pnpm nx build @quantm.io/loop` pass.
- A search of `apps/loop/src` finds no `addresses`, `Address`, `PROMPTS`, `homes`, or `segments` in the loop tools.
- A content match from `loops`, given to `leap` without a change, returns the same bytes.
- A workflow miss returns a workflow call. A content miss returns an `at` call. The agent can use each suggestion directly in `leap`.

## Implementation References

- `src/tools/loop/addresses.ts` — renamed to `src/tools/loop/entries.ts`; `Entry`, `at`, `BUNDLE`, `scan`, `name`, `seek`.
- `src/tools/loop/addresses.spec.ts` — renamed to `src/tools/loop/entries.spec.ts`; the workflow rule test.
- `src/tools/loop/schemas.ts` — `PATH_SCHEMA` to `AT_SCHEMA`; `Leap` uses `{ at }`.
- `src/tools/loop/leap.ts` — `compose` to `seek`; `list` to `scan`; `Address` to `Entry`; the failure message uses the call form.
- `src/tools/loop/leap.spec.ts` — `BUNDLE`; fixtures use `{ at }`.
- `src/tools/loop/loops.ts` — `scan`; `entry.at`; `matches[].leap` unchanged.
- `src/tools/loop/loops.spec.ts` — `BUNDLE`; fixtures use `{ at }`.
- `src/tools/loop/schemas.spec.ts` — the free-form parse uses `{ at }`.
- `src/core/prompts.ts` — `homes` to `roots`; parameters named `dirs`.
- `src/core/prompts.spec.ts` — `PROMPTS` to `BUNDLE`.
- `src/main.ts` — `homes` to `roots`; local `dirs`.
- `src/install/run.ts` — `homes` to `roots`; local `dirs`.
- `src/dx/opencode.ts` — `PROMPTS` to `BUNDLE`.
- `README.md` — "lists an address" to "lists a template entry".
