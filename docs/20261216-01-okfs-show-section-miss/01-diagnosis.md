---
title: Diagnosis — the okfs page resolves; the requested section is on no page
description: okfs section lookup is exact by design; the caller named a heading lifted from the docs record's description, and the miss payload offers no valid sections
---

# Diagnosis — the okfs page resolves; the requested section is on no page

## Symptom

- The report: a Code Mode snippet calling `okfs { show: { page: "domains/install-experience", section: "What install writes" } }` failed `Error: not_found: domains/install-experience#What install writes`, under the reporter's framing "why .. why isn't okf resolving".
- The evidence contradicts the framing: the error text carries the `page#section` form, while the page-miss branch prints the bare page (`apps/loop/src/tools/okf/show.ts:62`) — so the page resolved and only the section lookup failed.
- Archive reads were never broken: `okfs { show }` without a section serves the outline, `okfs { search }` ranks the page, and the same page with `section: "Architecture"` returns its body (all reproduced).

## Traced path

From surface back to origin, reproduced calls marked:

1. The failing frame — `apps/loop/src/tools/okf/show.ts:67`: `not_found: ${page}#${section}` when no section matches. Reproduced verbatim: identical input, identical error, thrown at the call site.
2. The match that missed — `show.ts:65`: `found.sections.find(s => s.name.toLowerCase() === section.toLowerCase())` — exact, case-insensitive equality; the schema states the contract ("Exact heading to fetch", `show.ts:45`).
3. Where sections come from — `apps/loop/src/core/markdown.ts:17` (`HEADING = /^## (.+)$/`) through `split` (`markdown.ts:42-54`): only `## ` headings become sections. This page's seven H2s: Problem, Architecture, Anti-patterns, Contradictions, Related, Evolution, Implementation References.
4. The page itself is healthy — resolution is an exact id lookup with a folder→index fallback (`apps/loop/src/tools/okf/idx.ts:170-179`), the index rebuilds on any mtime change (`idx.ts:157-167`), and the full body confirms the phrase "What install writes" appears nowhere on the page.
5. Where the heading came from — the records, not the wiki: `docs/20261211-01-install-experience/04-changelog.md:3` carries `description: What loop --install detects, asks, writes, and returns`. The caller lifted a record document's description line as an okfs section name; both surfaces share the slug `install-experience`, and `okfs { search }` for the phrase returns the domain page itself at low rank — no page owns that section.
6. The control closes it — same page, `section: "Architecture"`: returns the section body on the first try. Page resolution, index, and section serving all work; only the requested heading is absent.

## Root cause

The caller asserted a heading the outline never offered. The `show` ladder is outline-first by design ("outline first, the one heading needed next", `show.ts:52-57`), and the exact-match section lookup (`show.ts:65`) honors only the headings that rung exposes; the caller skipped the outline rung and named a section from the records vocabulary (`04-changelog.md:3`) instead. The engine made the miss unrecoverable: the not_found payload carries only the error string — no list of valid sections — unlike `leap`, which appends `did you mean` hints (`apps/loop/src/tools/loop/leap.ts:218-219`). Reference that proves the cause: `show.ts:65` against `04-changelog.md:3`, with the reproduced control — `section: "Architecture"` succeeds on the same page whose "What install writes" fails.

## Fix direction

1. Caller protocol — the fix, no code: read the outline first (`okfs { show: { page: "domains/install-experience" } }`), then request an existing heading verbatim. For this subject the right targets are `section: "Architecture"` (Detection, Write Rules, and Exit Codes live inside it as `###` subsections) or `full: true`; the records-side twin is `20261211-01-install-experience/04-changelog`.
2. Proposed engine hardening — one construct, one line, in `apps/loop/src/tools/okf/show.ts:67`: append the page's valid sections to the miss payload — `` `not_found: ${page}#${section} — sections: ${found.sections.map(s => s.name).join(', ')}` `` — mirroring leap's hint pattern; trade-off: longer error strings on every section miss, in exchange for self-correcting callers.
3. Scale call: (1) is the fix and needs no change. (2) is a one-line isolated change that can ride along. H2-only indexing stays — it is the authored contract (`markdown.ts:17`), not a defect.

## Outside-scope findings

- The write step's format pointer still ships broken: `leap({ name: "bugfix", routine: "format" })` 404s because the workflow is `lean`; the working load is the `at` form `["workflows", "lean", "bugfix", "format"]` — already recorded by `20261215-01-adr-src-path/01-diagnosis` and still unfixed.
- `###` subsections are unaddressable through `section` on any page (`markdown.ts:17` indexes `## ` only); callers arriving from the records vocabulary hit the same wall on headings like "Write Rules".
- In Code Mode the not_found `isError` flag throws at the call site and aborts the whole script: the reported snippet died on its first line, and its second call (`okfs { search }`) never executed.
- Record-home selection drifted: the diagnosis first landed in `20261211-01-install-experience` because the record search was keyed on the failing page's slug instead of the bug's subject; the steer moved it to this record.
