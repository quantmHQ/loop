---
title: Template Formats Changelog
description: Extension resolution, frontmatter search, and workflow kind
---

# Changelog: Template Formats

## Summary

A template root indexes `.qtm`, `.md`, and `.njk` files. Resolution prefers the first root and, inside one root, `.qtm` before `.md` before `.njk`. A page may carry flat frontmatter; `loops` ranks it with BM25 and returns each match's `about` description and `kind`. `leap` renders the resolved file and strips the frontmatter before delivery.

## Interface

`src/tools/loop/addresses.ts` defines `EXT = ['.qtm', '.md', '.njk']` and an `Address` of `{ segments, leap, root, file }`. `root` is the template root and `file` is the root-relative path handed to nunjucks.

Resolution order is root precedence first, extension priority second:

1. `<project>/.agents/quantm`
2. `~/.agents/quantm`
3. the bundled `templates` directory

Within one root, `walk` groups files by base name and keeps the lowest extension index. `list` dedupes by `segments.join('/')`, so the first root that lists an address keeps it and a later root cannot shadow it. `_`-prefixed entries are skipped.

`leap` builds one map from `list()`, looks up each composed candidate by address, and renders the resolved `file`. A missing page keeps the `not_found: <address>` and `did you mean` response.

`loops` takes `{ query }` and returns `{ matches: [{ leap, about, kind }] }`. `about` is the frontmatter `description` or an empty string. `kind` is `agent` or `inline`.

## Added

- `.qtm`, `.md`, and `.njk` extension support in `addresses.ts`. `Address` now carries `root` and `file`.
- `src/tools/loop/kind.ts`: `kind(keys)` returns `inline` only when the exact frontmatter value is `inline`, otherwise `agent`.
- `description` and `kind` in `LOOPS_OUTPUT_SCHEMA`.
- BM25 description search in `loops.ts` through `core/ranker.ts`.

## Changed

- `leap` renders the file from the resolved address instead of appending `.njk`, then removes the leading frontmatter with `meta` from `core/markdown.ts`.
- `loops` reads each address file's frontmatter and ranks more than the address. A source is built with the address as `id` and `path`, the frontmatter `title`, the frontmatter `description` as `desc`, and every other frontmatter value as `body`.
- Ranking returns every positive hit (`limit = docs.length`) in score order; ties sort by address.
- A `.md` or `.qtm` file under a template root is addressable content; prose placed there becomes visible to `loops` and `leap`.

## Frontmatter

A page may start with a `---` block of flat `key: value` pairs:

```md
---
description: Compiles one ADR into the bundle.
kind: inline
---

The body.
```

`meta` in `core/markdown.ts` splits the block from the body, strips surrounding quotes, and treats a block scalar as an empty value. It does not use a YAML dependency.

`description` is the authoring contract: a page that carries frontmatter declares it, and the bootstrap skill writes a `description` on every page. The runtime tolerates its absence so an old page still renders; `about` is then an empty string.

Frontmatter itself is not template input for search. `leap` renders the whole file first, so a nunjucks expression in the frontmatter is evaluated and then discarded with the block.

## Kind

`kind` is an optional frontmatter key. It is metadata on the page, not a protocol field, and it is stripped with the rest of the frontmatter before the body is delivered.

- `agent` is the default. A page without `kind` is agentic: the workflow is flown by an agent, one leap at a time.
- `inline` opts out. The page is the agent body and runs in the same session as a dialogue.

Only an exact `kind: inline` opts out. An absent key or any other value, including a typo or an unknown word, falls back to `agent`.

## Decisions

- Root precedence outranks extension priority. A project `.md` beats a bundled `.qtm`.
- One dedupe key, `segments.join('/')`, covers roots and extensions.
- Reuse `meta` and `core/ranker`; no YAML parser and no second ranker for templates.
- Keep frontmatter out of the delivered page, so search and render see the same body.
- Make `kind` explicit and exact so a malformed value never silently changes how a page runs.

## Verification

`pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --parallel=1` passes all four targets. The test run is 17 suites and 96 tests, including 13 address tests, 7 `loops` tests, 8 `leap` tests, 3 `kind` tests, and 3 schema tests.
