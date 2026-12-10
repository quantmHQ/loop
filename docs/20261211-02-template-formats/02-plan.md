---
title: Template Formats Plan
description: Extension resolution, frontmatter parsing, and description search
---

# Implementation Plan

`01-pitch.md` is the contract. This plan is the build order.

## Phase 1: Extension Resolution

Files:

- `apps/loop/src/tools/loop/addresses.ts`
- `apps/loop/src/tools/loop/addresses.spec.ts`

Types:

```ts
export interface Address {
  segments: string[];
  leap: Leap;
  root: string;
  file: string;
}
```

Rules:

- `EXT = ['.qtm', '.md', '.njk']`, in priority order.
- `walk` groups files in one directory by base name and keeps the lowest extension index.
- `root` is the template root, `file` is root-relative, for nunjucks.
- `list` keeps its dedupe by `segments.join('/')`, so root precedence decides before extension priority.
- `_`-prefixed entries stay skipped.

Acceptance:

- A root with `a.qtm`, `a.md`, and `a.njk` yields one address, `.qtm`.
- Root 1 with `x.md` and root 2 with `x.qtm` yields root 1, `.md`.
- Every address carries `root` and `file`.

## Phase 2: Leap on Resolved Files

Files:

- `apps/loop/src/tools/loop/leap.ts`
- `apps/loop/src/tools/loop/leap.spec.ts`

Rules:

- Build one map from `list(templateRoots ?? roots())`, keyed by address.
- For each candidate from `compose`, look it up and render `file`.
- Strip frontmatter from the rendered text with `meta` from `core/markdown.ts`.
- Keep the `not_found` and `did you mean` path unchanged.
- Keep the `missing` guard for nunjucks errors raised inside an existing file.

Acceptance:

- A `.md` and a `.qtm` fixture render.
- A fixture with frontmatter returns only the body.
- A bad address still reports `not_found` with the nearest match.

## Phase 3: Description Search

Files:

- `apps/loop/src/tools/loop/loops.ts`
- `apps/loop/src/tools/loop/loops.spec.ts`
- `apps/loop/src/tools/loop/schemas.ts`

Schema:

```ts
export const LOOPS_OUTPUT_SCHEMA = z.object({
  matches: z.array(z.object({ leap: LEAP_SCHEMA, about: z.string() })),
});
```

Rules:

- Read each address file once and split its frontmatter with `meta`.
- `about` is `description`, or `''` when absent. The runtime never throws on a missing description.
- Build ranker sources: `id` is the address, `title` is the frontmatter title, `desc` is the description, `body` is the other frontmatter values.
- Rank with `ranker.rank(docs, query, docs.length)` so every positive match returns, ordered.
- Map each hit back to its `leap` and `about`.

Acceptance:

- `query` matching only a description finds the address.
- `query` matching a description ranks above an address-only match.
- `about` is present for every match and empty when the file has no frontmatter.
- `zzzznope` returns `[]`.

## Phase 4: Verification

- Update every exact-equality assertion that now sees `root`, `file`, or `about`.
- The round-trip test in `addresses.spec.ts` renders `join(root, file)` instead of `${segments}.njk`.
- Run `pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1`.
- Drive the built server over stdio: `loops({ query })` returns `about`, and `leap` of a `.md` fixture strips its frontmatter.

## Risks

- `.md` files under a template root become addressable, including prose that was not meant as a page. That is the requested behavior.
- Rendering a root-relative `file` relies on the dedupe: a second root with the same relative name is never consulted.
- Existing specs assert exact address and match objects. Each one needs the new fields.
- BM25 over one-line descriptions has few terms. The ranker's prefix rule covers terms of four characters or more.
- Frontmatter is stripped after render, so a nunjucks expression inside it renders and is then discarded. Search reads it raw.

## Out of Scope

- Migrating bundled templates to frontmatter.
- Runtime enforcement of `description`.
- YAML block scalars or nested frontmatter.
- Ranker tuning.
