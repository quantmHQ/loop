<step workflow="okf/compiler" name="reroute" n="3 of 9" params="folder=docs/261212-05-reusable-slugs"/>

Spawn one specialist per reroute flag in the specialist reports — never read a page or an ADR document to decide a target.

A flag is `{ "target": "<slug>", "from": "<source page>", "content": "<what belongs there>" }`. Group the flags by `target`; a target with no flag is never spawned.

Resolve each target against `.okfs/index.md`:

- a slug under `## Concepts` → spawn the distill workflow with `lens: concept`
- a slug under a domain heading → spawn the distill workflow with `lens: domain`, with the target leaf path

Commission: `okf/distill on docs/261212-05-reusable-slugs lens: concept` or `okf/distill on docs/261212-05-reusable-slugs lens: domain`, carrying the target, the source page, and the flags for that target verbatim.

Parallel across distinct parents; sequential within a shared parent. Same validation as the first fan-out — an invalid or missing Index Delta fails fast.

Fold `.okfs/removed.md` in: when it exists, read its `## [source-slug] → [target-slug]` headings, treat each as a flag, then delete the file.

Each flag lands in exactly one target or is reported as unresolved — never dropped.
