# Changelog: the bugfix write step's format leap resolves

## What changed

The bugfix write step loads its diagnosis format through the tool again. The format page moved into the addressable surface — `lean/bugfix/steps/format.njk` on the installed root and in the seed — and `write.njk` addresses it as `leap({ name: "lean", routine: "bugfix", step: "format" })`; before, the authored address named workflow `bugfix` (no workflow carries it) and the file sat at the routine root, a class no leap shape reaches, so the charter's empty-render guard hard-stopped every bugfix flight that reached `write`. No engine change: the `{step, routine}` shape in `seek` already served the moved path, and the entry inversion now lists the format as its own step entry.

## Cost

The old `at`-form workaround (`["workflows", "lean", "bugfix", "format"]`) no longer resolves; no live page used it — only historical records mention it. Nothing else pays: the format's frontmatter survives verbatim, so `loops` keeps listing it and the resolution order is unchanged.

## Decisions

- The plan survived grounding with one addition: `loopback` mirrors installed workflows into the seed but never deletes, so folding the move left the stale routine-root copy in the seed; removed by hand to keep the seed single-copy.
- The move broke one caller — the `prompts.spec.ts` frontmatter check reads the seed path directly; its path string followed the file.
- Verified live (the leap renders the five-section format through the running server) and by suite (180 tests green); a concurrent session's install/config edits shared the worktree and stayed untouched.
