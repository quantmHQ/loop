# The Linked Skills Runtime Changelog

What shipped against the linked-skills decision ([12](12-skills-link-decision.md)): the last committed mirror is un-duplicated — the runtime renders at the build location and the repository carries links.

## What changed

- `.agents/skills/{instruct,krisp,qtm}` and `.opencode/agents/flywheel.md` are committed relative symlinks into `apps/loop/dist/`; the rendered copies they replaced left the repository.
- The build renders once: `rendered()` ([sync.ts](../../apps/loop/src/dx/sync.ts)) produces `skills/**` and the flywheel agent (the opencode template), and `compose` takes the rendered skills as the plugin's real copies — packaged skills sit inside the plugin root, which the [specification](https://agent-plugins.org/specification) requires — while the plugin subagent keeps the antigravity render. The assemble act writes both surfaces; 26 files land in `apps/loop/dist`.
- The down-sync writer died: the `down` act, the `opencode` nx target, and the skills manifest stamps (10 entries) are gone. The dx minimum stands: workflows flow up (eval-gated, unchanged), links as plumbing, `sync-status` as the witness.
- `sync-status` gained link health and render freshness: it names absent paths, real copies, and dangling links, and compares `dist` against a fresh render byte-stably; render freshness reports at the build location ([12](12-skills-link-decision.md)).
- CONTRIBUTING and AGENTS carry the norm: dependencies in, serve (or build) up, links resolve. `nx serve` re-renders while working; `nx build` produces the complete `apps/loop/dist` — compiled package, rendered skills, agent, plugin mirror.
- The pre-release check carries the witness: `preVersionCommand` runs the build and `sync-status` ([nx.json](../../nx.json)).

## What it cost

- Dangling links exist before the dev loop starts, and they bite the dogfood surface first: the harness lost the three skills until the first build resolved the links — the `node_modules` class, observed live rather than predicted.
- Whether Antigravity's workspace discovery follows `.agents/skills/` symlinks is fact only its execution can reveal, routed to the live session ([12](12-skills-link-decision.md), the risk-2 class). opencode reads links as files, observed.

## Decisions

- The plugin package keeps real copies rendered from the same seed: the specification rejects package paths resolving outside the plugin root, so links serve the repository's runtime and never the package ([12](12-skills-link-decision.md)).
- Link health names the violation class outright: a real directory where a link belongs reports as broken, keeping hand-editing loud by construction ([12](12-skills-link-decision.md)).
- The render-freshness report moved to the build location; the old `.agents` comparison died with the copies it compared.

## Verified

- jest 196/196 across 20 suites; `nx build` yields the complete `dist`; `sync-status` reads fresh and resolved; the harness re-scans the linked surface as it changes.

References: [12-skills-link-decision.md](12-skills-link-decision.md) · [11-mirror-lifecycle-changelog.md](11-mirror-lifecycle-changelog.md) · [10-mirror-lifecycle-feedback.md](10-mirror-lifecycle-feedback.md) · [03-sync-dx-design.md](03-sync-dx-design.md)
