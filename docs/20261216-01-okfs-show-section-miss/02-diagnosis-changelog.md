---
title: Okfs Show Section Miss Changelog
description: What a section miss on okfs and docs show returns — the page's valid sections in the not_found payload
---

# Changelog: Okfs Show Section Miss

## Summary

A section miss on `okfs { show }` and `docs { show }` no longer dies blind. The not_found payload names every section the page serves, so a caller that named a heading the outline never offered can pick a valid one from the error alone and retry once. Page resolution, the exact case-insensitive heading match, and the outline-first ladder are unchanged.

## Payload

```text
not_found: domains/install-experience#What install writes — sections: Problem, Architecture, Anti-patterns, Contradictions, Related, Evolution, Implementation References
```

Both surfaces build the same shape from the resolved page's sections: `apps/loop/src/tools/okf/show.ts` and `apps/loop/src/tools/docs/show.ts`. A page with no sections reports `sections: (none)`.

## Cost

Error strings grow with the page's section count — the full list rides on every miss. In Code Mode the `isError` flag still throws at the call site and aborts the whole script, so the hint serves the next attempt, not the aborted run.

## Decisions

- The hint is the only engine-side change; the primary fix stays caller protocol — read the outline first, then request an existing heading verbatim.
- H2-only section indexing stands: it is the authored contract (`apps/loop/src/core/markdown.ts:17`), so `###` subsections stay unaddressable through `section`; callers needing them pass `full: true`.
- The hardening landed as `fbbaca7` (fix(loop): serve valid sections on show section misses) together with the diagnosis record; the changelog's own flight found the change already in the tree and verified it rather than rewriting it — no new code was written.

## Verification

- Live server: `okfs { show: { page: "domains/install-experience", section: "What install writes" } }` returns the payload above; the control — `section: "Architecture"` on the same page — serves its body.
- `pnpm nx test @quantm.io/loop -- --testPathPatterns="(okf|docs)/show.spec"` passes: `apps/loop/src/tools/docs/show.spec.ts` runs 9 tests green, including `hints the valid sections on a section miss`.
- `apps/loop/src/tools/okf/show.spec.ts` carries the same assertion but is excluded from the package jest pass by config (`testPathIgnorePatterns` — the okf specs assert the repo's ADR corpus); the okf surface verifies through the live call above.
