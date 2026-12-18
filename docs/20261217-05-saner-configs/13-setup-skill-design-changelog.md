# Changelog: the setup skill, added

## Summary

`qtm setup` is a named reference in the router's index: `references/setup.md` carries the guide flow — home-file rule, `new`/`same`/`conflict`, ask-before-write — the rules block between exact begin/end markers, and the workflow-update shape (the `[install]` marker as baseline, `npm pack` plus extraction, matches pull forward, anything else stays). The installer prints `next: qtm setup`.

## Changed

- `apps/loop/src/prompts/skills/qtm/references/setup.md` — new reference: the guide flow, the shipped block, the workflow update shape.
- `apps/loop/src/prompts/skills/qtm/SKILL.md` — one index row: `setup`.
- `apps/loop/src/install/run.ts` — `next()` prints `next: qtm setup` after the restart line.
- `.agents/skills/qtm/` — the rendered copies, via the skills sync.

## Cost

The pointer prints whenever the write phase is reached, including a run whose every action conflicted. Dry run, cancel, and already-installed return before it.

## Decisions

- The block is runtime rules, not product description: the guide file sets the runtime environment, so every line is a gate or a boundary with its trigger and its consequence. The design's identity sentence is cut — to the reading agent it answers nothing.
- The never-edit line names the installed skills and agent files, not "installed surfaces" as the design words it: the design's reason clause cites the skills contract (`04:30-34`), and workflow overrides are a designed capability (`03:11`).
- The reference pins the block's placement — a new home file is the block alone, an existing one appends at its end — and gates workflow update on request: a fresh install has nothing to update.
- The printed line is unconditional inside `next()`: one line, no guard logic the design does not ask for.
- Markers are HTML comments — `<!-- quantm:begin -->` and `<!-- quantm:end -->`: invisible in rendered markdown, greppable, no existing marker convention to follow.

## Verification

- Flight in a scratch repo: `node dist/main.js --install opencode --project` prints `next: qtm setup`, exits 0, writes the rendered skills, and stamps `[install] version` in `quantm.toml`.
- The guide flow flown on that tree: `new` appends the block byte-exact; `same` matches the whole block including markers; a reworded rule reads `conflict` and the repository's text stands.
- Flight on a foreign repository (`vinpatel/aeorank`, cloned): the published `0.0.34` installs without the setup surface; the local build updates it through the `--force` reinstall, `next: qtm setup` prints, `qtm setup` creates `AGENTS.md` as a fresh home file carrying the block, and `docs next` allocates `20261219-01-<name>` in the repository's docs root.
- `pnpm nx test @quantm.io/loop`: 18 suites, 181/181 pass. `tsc --noEmit` clean. `pnpm nx lint @quantm.io/loop` clean. `oxfmt` clean on every authored file; the repo carries pre-existing markdown format debt elsewhere.
