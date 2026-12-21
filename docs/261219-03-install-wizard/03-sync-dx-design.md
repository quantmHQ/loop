# Design: the sync dx surface

The dev-sync contract becomes mechanism: one dx module declares every surface and direction, a committed manifest carries write provenance, and a status command reports drift. The two-plane design, the loopback promotion, and the eval gate hold unchanged.

## Problem

Three failures share one cause — the contract lives in prose, and nothing verifies it.

| Failure | What happened | Ground |
| --- | --- | --- |
| Forward-sync overwrite | The skills sync gained a workflows branch and overwrote live workflow edits on every run; the reversal restored the contract by hand | [06-dev-sync-retrospective](../261215-02-cmds-tools-dir/06-dev-sync-retrospective.md), [07-dev-sync-reversal-changelog](../261215-02-cmds-tools-dir/07-dev-sync-reversal-changelog.md) |
| Seed hand-sync | [fa9dd80](https://github.com/quantmHQ/loop/commit/fa9dd80) wrote the seed outside `loopback` and broke include resolution in both workflow surfaces; the breakage surfaced only when the install-wizard merge [59cb420](https://github.com/quantmHQ/loop/commit/59cb420) united branches that had diverged underneath it, and the repair landed as [bcd7b99](https://github.com/quantmHQ/loop/commit/bcd7b99) | [dx/loopback.ts](../../apps/loop/src/dx/loopback.ts) is the contract's named writer; the commit bypassed it |
| Invisible lag | Nothing reports live-tree versus seed drift; the eval gate guards a border nobody can see | [project.json](../../apps/loop/project.json) has no status target — `opencode` and `loopback` write, nothing reads |

## What holds

The direction contract encodes who authors what, and it is correct:

| Content | Truth | Flow | Because |
| --- | --- | --- | --- |
| Skills, flywheel agent | Seed ([src/prompts](../../apps/loop/src/prompts/skills/qtm/SKILL.md)) | Down, rendered, overwrite ([dx/opencode.ts](../../apps/loop/src/dx/opencode.ts)) | Product content; skills embed the OS, so the installed copy must be the rendered whole |
| Workflows | Live tree ([.agents/quantm/workflows](../../.agents/quantm/workflows/lean/handoff/charter.md)) | Up, promoted by [dx/loopback.ts](../../apps/loop/src/dx/loopback.ts), eval-gated | The installed tree is the user-authoring surface; the repository dogfoods it at parity |

Nunjucks stays. It is the workflow authoring language users write against — charters, steps, fragments, and config interpolation in their own `.agents/quantm/workflows`. Quantm's own templates exercise a small slice of it (three variables, thirty-three includes across [fifty-four templates](../../apps/loop/src/prompts/workflows/)), which measures our usage, not the language contract. The [resolution semantics](../../apps/loop/src/core/renderer.ts) are product surface, not incidental machinery. [261212-01](../261212-01-opencode-sync/01-brief.md) fixed the render-from-repository-templates rule that keeps the seed authoritative over stale global installs.

## The mechanism

### One dx module

[Surfaces and directions become data](../../AGENTS.md): each entry names a source root, a destination, and a transform (`render` for skills and agents, `copy` for workflows, `assemble` for mirrors like the plugin). `dx/opencode.ts` and `dx/loopback.ts` become declared invocations of it. A writer cannot exist for a direction the table does not name — the class of failure in the forward-sync incident becomes unwritable. [261212-01](../261212-01-opencode-sync/02-plan.md) already anticipated the rename to `sync.ts`.

### The sync manifest

A committed file stamps every promotion and render as source-to-destination content hashes. Seed provenance becomes checkable: a commit touching `src/prompts/workflows/**` without matching manifest entries is a contract violation a repository check can name at commit time, instead of an incident named after the next merge. The manifest also answers the question git cannot — whether a seed change was a promotion or a hand edit.

### The status command

One command reads the manifest and the working tree and prints: files pending promotion (live tree differing from seed), rendered-copy freshness against the seed, and mirror assembly state. Drift becomes a printed line instead of a discovery.

## Failure to guard

| Failure | Guard |
| --- | --- |
| A writer for an undeclared direction | The dx table — no writer exists outside it |
| A hand edit of the seed | Manifest provenance — seed changes without manifest entries fail the check |
| Silent promotion lag | The status command — the promotion gap prints |
| Mirror drift (skills, plugin) | The same manifest stamps every render and assembly |

## The Antigravity plugin's place

The plugin is a release-channel mirror assembled from the seed, beside `dist/` — the same provenance chain as the npm package. Its skills render from the seed the package ships, `mcp.json` points at the published package, and its version comes from the release flow; the manifest carries its assembly like every other write. The grounding record is [261217-06-antigravity-mcp](../261217-06-antigravity-mcp/01-antigravity-mcp-design.md); its pending plugin design supersedes the harness proposal there and inherits its sync place from this design.

## Boundaries

- The eval gate stays at promotion. The mechanism adds visibility and provenance, not a second gate.
- Runtime resolution precedence (project, then global, then bundle) is untouched — installed users' override semantics are a product feature, out of scope here.
- No workflow content and no installer behavior change.
- Unvalidated until the mechanism survives the retrospective's two failures as acceptance cases: the undeclared-direction write, and the overwrite of live edits by a forward sync.
