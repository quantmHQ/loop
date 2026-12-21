# The Sync DX Changelog

What shipped against the sync dx design ([03-sync-dx-design.md](03-sync-dx-design.md)): the contract's directions, truths, and eval gate are unchanged; what changed is enforcement — every sync act is mechanical, stamped, and reportable.

## What changed

- The two dev-sync scripts fold into one surface: [apps/loop/src/dx/sync.ts](../../apps/loop/src/dx/sync.ts) declares the surfaces and directions as data and dispatches `opencode`, `loopback`, and `status`; `opencode.ts` and `loopback.ts` are deleted.
- The nx targets keep their names and contract (`cache: false`, `cwd: {workspaceRoot}`, [261212-01/02-plan.md](../261212-01-opencode-sync/02-plan.md)); a new `sync-status` target runs the report.
- Every sync act stamps source→destination sha256 hashes into the committed manifest [apps/loop/sync-manifest.json](../../apps/loop/sync-manifest.json) — entries keyed by workspace-relative POSIX destination, each `{ source, source_hash, hash }`; keys sorted, bytes stable, so re-running a sync never dirties the manifest.
- The status report answers the design's three questions in one command (`pnpm nx sync-status @quantm.io/loop`): pending promotion (changed/added/gone, live vs seed), rendered-skill freshness (stale/missing against a fresh render), and manifest coverage (seed files with no entry). The plugin row reports presence only — absent, since the release-channel mirror is [04](04-antigravity-plugin-design.md)'s work.
- Edge behavior carries over from the folded scripts: directions, always-overwrite, symlink guards (top-level skill dir for the down sync, per-file for the up sync), and the exit-1-on-missing-live-tree contract.

## What it cost

- The manifest rides every act: a commit touching `apps/loop/src/prompts/workflows/**` must carry its manifest entries. The wiring that enforces this — commit hook or CI — is the design's open question; the report names violations, nothing prevents them yet.
- Until the next human-sanctioned promotion stamps them, every seed workflow file reports `unstamped` — the pre-manifest backlog, not a defect.
- Freshness covers only seed-produced artifacts: the in-place skills (`standards`, `typescript`) have no bundle source and are invisible to it by design ([AGENTS.md](../../AGENTS.md)).
- Bytecode is excluded from the report only; the up sync still copies `__pycache__/` and `*.py[cod]` as-is ([05-cmds-tables-changelog.md](../261215-02-cmds-tools-dir/05-cmds-tables-changelog.md)).

## Decisions

- Coverage checks entry presence only — the design names "no manifest entry" as the violation; hash staleness beyond presence is not checked.
- No extras list in the freshness report: sanctioned in-place skills would be false positives that train the report to be ignored.
- The plugin row is one presence line; assembly state arrives with the plugin design.
- Manifest keys are POSIX-normalized regardless of host separators.

## Handed over

- The down act stamped 10 entries (9 skill files, the flywheel agent) and refreshed three stale installed copies: `.agents/skills/qtm/references/inline.md`, `.agents/skills/qtm/references/setup.md`, `.opencode/agents/flywheel.md` — drift the old surface never reported.
- The up sync did not run: promotion stays eval-gated and human-sanctioned ([06-dev-sync-retrospective.md](../261215-02-cmds-tools-dir/06-dev-sync-retrospective.md)).
- Verified: jest 4/4 over the new logic (`skip`, `stamp`, `promotion`, `uncovered`), build green with `dist/dx/sync.js` shipping, both sync targets and the status target run.

References: [03-sync-dx-design.md](03-sync-dx-design.md) · [04-antigravity-plugin-design.md](04-antigravity-plugin-design.md) · [261212-01/02-plan.md](../261212-01-opencode-sync/02-plan.md) · [06-dev-sync-retrospective.md](../261215-02-cmds-tools-dir/06-dev-sync-retrospective.md) · [05-cmds-tables-changelog.md](../261215-02-cmds-tools-dir/05-cmds-tables-changelog.md)
