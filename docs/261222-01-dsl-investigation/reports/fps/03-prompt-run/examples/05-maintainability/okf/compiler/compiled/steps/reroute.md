---
name: reroute
loop: okf/compiler
about: Spawns one specialist per reroute flag, grouped by target; folds removed.md in.
---

Spawn one specialist per reroute flag in the specialist reports — never read a page or an ADR document to decide a target.

A flag is `{ "target": "<slug>", "from": "<source page>", "content": "<what belongs there>" }`. Group the flags by `target`; a target with no flag is never spawned.

Resolve each target against `{{ okf }}/index.md`:

- a slug under `## Concepts` → spawn the distill workflow with `lens: concept`
- a slug under a domain heading → spawn the distill workflow with `lens: domain`, with the target leaf path

Commission: `okf/distill on <folder> lens: concept` or `okf/distill on <folder> lens: domain`, carrying the target, the source page, and the flags for that target verbatim.

Parallel across distinct parents; sequential within a shared parent. Same validation as the first fan-out — an invalid or missing Index Delta fails fast.

Fold `{{ okf }}/removed.md` in: when it exists, read its `## [source-slug] → [target-slug]` headings, treat each as a flag, then delete the file.

Each flag lands in exactly one target or is reported as unresolved — never dropped.
