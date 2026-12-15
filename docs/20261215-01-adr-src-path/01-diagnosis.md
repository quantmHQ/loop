---
description: The docs tool allocates record homes it never creates, and no construct exposes the records root the compiling workflow needs
---

# Diagnosis — ADR source path is promised, never materialized

## Symptom

The report: the ADR compiling workflow does not know where the ADR source lives; the reporter proposes exposing `docs.path()`. The session's own run reproduced the second face: `docs { next: { name: "adr-src-path" } }` returned `20261215-01-adr-src-path`, and the follow-up `docs { next: { record: "20261215-01-adr-src-path", name: "diagnosis" } }` — called exactly as the field documentation instructs — failed `not_found` twice in a row. Reading docs was never the problem: `search` and `show` served the records every time, which is what the tool is for. The reporter's framing — "either the field documentation is wrong .. or the search response is wrong .. something needs a fix there" — resolves to both halves of one defect: the documentation states a contract the tool does not implement, so the response hands out a record home that does not exist.

## Traced path

From surface back to origin, with the reproduced calls marked:

1. The documented contract — `apps/loop/src/tools/docs/next.ts:18`: `NEXT_SCHEMA` describes `record` as "A record name returned by an earlier call. Omit it to allocate a new record." The caller followed it verbatim.
2. The follow-up fails — `next.ts:113-115`: `allocate` computes `dir = join(config.adrs.path, input.record)` and returns `failure("not_found: ${dir}")` whenever `isDir(dir)` is false. Reproduced: two identical calls, both `not_found: /Users/ysf/Work/quantm/quantm/docs/20261215-01-adr-src-path`.
3. The first call's only side effect — `next.ts:120-126` (new-record branch) reaches `take` (`next.ts:93-110`), whose sole write is the lock marker `writeFile(join(dir, "${key(n)}.claim"), "", { flag: "wx" })` at `next.ts:101`, in the records root itself. The returned name is never backed by a folder.
4. Nothing else creates it — a `grep mkdir` over `apps/loop/src` hits only `*.spec.ts` fixtures and `src/dx/opencode.ts` (install surface). No production code path materializes the record home; the charter's "claim the record home" step ("The returned name is the record folder, used verbatim") is unfulfillable without an out-of-band `mkdir`.
5. The compiling workflow's blindness is the same silence, one level up. The engine resolves the roots at `apps/loop/src/config.ts:139` (`adrs: { path: merged.adrs ?? join(root, "docs") }`) and `:138` (`okf: { path: merged.okf ?? join(root, ".okfs") }`); the tools consume them silently (`apps/loop/src/tools/docs/idx.ts`, `find()` = `loadConfig().adrs.path`; `apps/loop/src/tools/okf/idx.ts:116` for the bundle); `paths()` (`config.ts:157-165`) exposes them to templates as `{{ adrs }}`/`{{ okf }}` — but no tool mode ever returns either root to a caller.
6. The templates that build ADR references therefore hardcode the location instead of deriving it from configuration: `prompts/workflows/okf/concepts/steps/draft.njk:5` and `prompts/workflows/okf/distill/steps/draft.njk:4` (`[ADR-NNNNN](../../src/NNNNN-folder-slug/index.md)`), `prompts/workflows/okf/domains/steps/write.njk:12` and `:56` plus `prompts/workflows/okf/distill/steps/write.njk:32` ("ADR sources: `../`×(K+2) + `src/`"), `prompts/workflows/okf/specs/steps/sync.njk:12` (`source: [relative path back to the ADR specs folder, e.g. ../../src/00135-grading-engine-restructure/specs]`), and `prompts/workflows/okf/distill/steps/lint.njk:3` (`python3 adrs/tools/lint_mechanical.py`).
7. The runtime mirrors the hardcode — `apps/loop/src/tools/okf/idx.ts:64`: a link that escapes the bundle first tries the configured records-root prefix (`idx.ts:38`, `relative(config.okf.path, config.adrs.path)`) and then falls back to the regex `/(?:^|\/)src\/(\d{5}-[^/]+)\//`. The runtime expects the hardcoded `src/` convention and a five-digit serial claim shape; this repo's records root is `docs/` (no config file, so the default) and its claims are calendar-shaped (`20261210-03-docs-tool`), so every template-written ADR link points at a folder that does not exist and the fallback matches nothing.
8. The reproduction closes the loop: after an out-of-band `mkdir docs/20261215-01-adr-src-path`, the identical `docs { next: { record: ..., name: "diagnosis" } }` call returned `01-diagnosis` on the first try. The missing folder was the only defect in the allocation pair.

## Root cause

Allocation without materialization, configuration without exposure. `docs { next }` hands out a record name under a documented contract ("a record name returned by an earlier call") that the very next call cannot honor, because no code path ever creates the record folder — the claim lock lands in the records root (`next.ts:101`) and the home is left to an undocumented manual `mkdir`. The compiling workflow carries the same property into every page it writes: the engine resolves `config.adrs.path` (`config.ts:139`) and the tools consume it silently, while the constructs that actually write ADR references hardcode `src/` and `adrs/` (see traced path stops 6-7). The reference that proves the cause: `next.ts:101` (the only side effect of allocation) against `next.ts:113-115` (the folder requirement that rejects the documented follow-up), reproduced twice before and once after the manual `mkdir`.

## Fix direction

1. Materialize the record home in `allocate` — `apps/loop/src/tools/docs/next.ts`, new-record branch (`:120-126`): after `take` wins the claim marker, create the folder `join(config.adrs.path, name)` before returning. One construct, the success path only; the `.claim` marker stays as the lock. This makes the documented contract true as written and requires no doc change. The alternative — narrowing the field documentation to "the record folder must already exist" — is rejected: it breaks the charter's "claim the record home" step and contradicts the tool's purpose.
2. Expose the resolved roots — the reporter's `docs.path()`: add a `path` mode to the docs tool dispatcher (`apps/loop/src/tools/docs/docs.ts`) returning at least the records root, reusing `loadConfig()` exactly as `find()` already does in `apps/loop/src/tools/docs/idx.ts`. The okf root rides the same mode (or the existing `{{ okf }}` variable) so no caller guesses.
3. Derive, don't hardcode, in the okf templates: the ADR-link rules listed at traced path stop 6 and the lint command at `distill/steps/lint.njk:3` should reference the exposed root instead of `src/`/`adrs/`; with links derived from configuration, drop the `src/` regex fallback at `apps/loop/src/tools/okf/idx.ts:64`.
4. Scale call: (1) and (2) are small, isolated constructs — do them as the fix. (3) is the workflow-facing half and belongs in the same change; anything beyond these three is out of scale.

## Outside-scope findings

- The write step's format pointer is broken: `leap({ name: "bugfix", routine: "format" })` returns `not_found` because the workflow is `lean`; only the `at` form (`workflows/lean/bugfix/format`) resolves the sibling `format.njk` (`apps/loop/src/prompts/workflows/lean/bugfix/steps/write.njk`).
- The `src/` fallback regex at `okf/idx.ts:64` also encodes a serial claim shape (`\d{5}-`) that cannot match this repo's calendar claims — same hardcode family as the templates, resolved by fix (3).
- `okfs` refuses with `okf bundle not found: .okfs` — correct per design (nothing has been compiled here), but it leaves the archive half of "walk the evidence and the archive" unavailable until a first compile runs.
