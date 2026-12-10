---
title: Template Formats
description: Read .qtm, .md, and .njk templates, and search their frontmatter
---

# Pitch: Template Formats

## Problem

The loop engine reads one template format: `.njk`.

`addresses.ts` skips every file that does not end in `.njk`, and `leap.ts` renders `${segments.join('/')}.njk` by construction. A `.md` or `.qtm` file under a template root is invisible: it never becomes an address, so `loops` never lists it and `leap` never finds it.

Frontmatter is not read either. `loops` matches the query against the address path only, so a caller can find a loop by its folder name but not by what it does. An author has no place to describe a loop, and the search has nothing to match.

The result makes it worse: `loops` returns `{ leap }`, a name and nothing else. The model flies blind. It cannot tell what a loop does until it has opened a page, and reading ahead is exactly what the workflow rules forbid.

## Appetite

Small. One extension list, one resolution change, one parser reuse. No new dependencies.

## Solution

### Extensions

```ts
const EXT = ['.qtm', '.md', '.njk'];
```

`.qtm` is the native format. `.md` and `.njk` are standard, and most authors will reach for markdown, so `.md` outranks `.njk`.

Resolution order matters more than the list:

1. Root precedence first: `<project>/.agents/quantm`, `~/.agents/quantm`, bundled templates.
2. Extension priority second, within one root: `.qtm`, `.md`, `.njk`.

A project file always beats a bundled file. Extension priority only breaks ties inside the same root. The inverse order would let a shipped `.qtm` shadow a user's `.md`.

`Address` gains the resolved file path. `walk` groups files by address and keeps the highest-priority extension. `list` keeps its existing dedupe across roots.

`leap` resolves each candidate address through `list()` and renders the matched file, instead of appending `.njk`. Extension support and root precedence become one mechanism.

### Frontmatter

```md
---
description: Compiles one ADR into the bundle.
---

The body.
```

A file may start with `---` metadata. The helper splits it from the body at the start of the file.

Flat `key: value` pairs only. The OKF index already implements this in `core/markdown.ts` as `meta`, so the loop reuses it. No YAML dependency. Block scalars degrade to empty values, the same limit the OKF index has today.

Consumers:

- `loops`: the searchable text is the address plus every frontmatter value. Matches rank with BM25 over the descriptions, reusing `core/ranker.ts`. The address breaks ties.
- `leap`: frontmatter is metadata, so it is removed before the page returns. The body renders through nunjucks. Frontmatter values are not templated.

### Contracts

`description` is required when a file has frontmatter. Files without frontmatter keep working. Authoring and lint enforce the field; the runtime tolerates its absence so an old file never breaks `leap`.

`loops` returns `{ leap, about }` per match, where `about` is the description. The caller sees what the loop is before leaping.

## Rabbit Holes

- Extension priority against root precedence. Settled above: root first.
- `.md` files that are content, not templates. A markdown file under a template root becomes addressable; that is intended.
- Frontmatter that contains nunjucks expressions. Not templated, to keep search and render identical.
- Duplicate addresses across roots and across extensions. One dedupe key, `segments.join('/')`.
- `_`-prefixed partials. Still skipped.

## No-Gos

- No YAML dependency.
- No change to the OKF index or its parser.
- No migration of the bundled templates to frontmatter.
- No ranking. Substring filter only.

## Findings

- `src/tools/loop/addresses.ts:76` drops everything except `.njk`.
- `src/tools/loop/leap.ts:115` renders `${segments.join('/')}.njk`.
- `src/tools/loop/loops.ts` filters on `segments.join('/').includes(needle)`.
- `src/core/markdown.ts` already exports `meta(text)`, which returns `{ keys, body }`.
- `src/core/ranker.ts` is a BM25 ranker over `{ id, title, desc, body }`, already generic.
- `LOOPS_OUTPUT_SCHEMA` is `{ matches: [{ leap }] }`.

## Recommendations

- Land extension support first, with specs for the root-versus-extension order.
- Add frontmatter parsing next, reusing `meta`, and strip it in `leap`.
- Extend `loops` last: BM25 over descriptions, and `about` in the output schema.
