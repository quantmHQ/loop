---
title: Bugfix Workflow Changelog
description: The bugfix workflow ships with five servable steps, the current records vocabulary, and archive enrichment through the tools
---

# Bugfix Workflow Changelog

## Summary

The `bugfix` workflow now resolves end to end. Its charter declares five steps and the tree serves five pages. The charter and the format carry descriptions, so `loops` lists `{ name: "bugfix" }` and `{ name: "bugfix", routine: "format" }` with their about text. Enrichment runs through `okfs` and `docs`; no page names a bundle or records path.

## Workflow

```xml
<workflow>
  <step name="record" order="1">claim the record home</step>
  <step name="trace" order="2">walk the evidence and the archive</step>
  <condition guard="the evidence reproduces on this machine" order="3">
    <step name="reproduce" order="1">attempt the reproduction</step>
  </condition>
  <step name="diagnose" order="4">name the root cause and the fix direction</step>
  <step name="write" order="5">load the format, write the diagnosis, return the contract</step>
</workflow>
```

The condition closes. The child step restarts at `order="1"`.

## Pages

| Page                  | Change                                                                                                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `charter.njk`         | Frontmatter `description`; five steps; `</condition>`; `fianlize` → `write`.                                                                                                 |
| `format.njk`          | Frontmatter `description`; five `##` sections; the `raise` consumer removed.                                                                                                 |
| `steps/record.njk`    | Claims through `docs { next }`; an existing record is found with `docs { search }` and read with `docs { show }`. `adrs/src` is gone.                                        |
| `steps/trace.njk`     | Walk to file and line; enrichment through `okfs { search }` and `docs { search }`, read with `okfs { show }` and `docs { show }`. A missing archive does not stop the trace. |
| `steps/reproduce.njk` | New. The reproduction and what it returned, or its absence.                                                                                                                  |
| `steps/diagnose.njk`  | Net state: cause against trigger, the proving reference, the fix direction and scale, an external cause as a finding. Nested `<step>` wrappers removed.                      |
| `steps/write.njk`     | Net state: load `{ name: "bugfix", routine: "format" }`, write at the claimed path, return the contract.                                                                     |

## Ship surface

`apps/loop/README.md` lists `bugfix` and corrects the stale `bootstrap` row to `spec`, `charter`, `step`, `lint`. The build copies `src/prompts/**` to `dist/prompts`; no config change.

## Tests

`core/prompts.spec.ts` gains a `bugfix workflow` group: five declared steps with pages, `</condition>` present, the conditional step at `order="1"`, frontmatter on the charter and the format, and no `adrs/src`, `.okfs`, or `raise` in any page.

## Verification

```sh
pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1
```

Four targets pass; 16 suites, 133 tests.

Live checks against the running server:

- `loops { query: "bugfix" }` returns the workflow, its format, and six step entries, the charter and format carrying their descriptions.
- `leap { name: "bugfix" }` renders the new charter.
- `leap { name: "bugfix", routine: "format" }` renders the five-section format without `raise`.
