# Contributing

Quantm is a workflow engine in an MCP: it hides an agent's future steps and feeds them one at a time, so every transition reorients instead of drifting. This repository is its source, built and dogfooded on its own product — the `flywheel` agent flies the loops.

## The two planes

| Plane | Where | How it changes |
| --- | --- | --- |
| Control plane | `apps/loop/src/*.ts` | Deterministic work, flown through `lean` |
| Prompt plane | `apps/loop/src/prompts/` (seed) → `.agents/`, `.opencode/` (installed) | Agentic work, flown through `core`; edits land in the live tree and sync |

## The sync dx

The installed surfaces are generated; never hand-edit them. One writer per edge, all in `apps/loop/src/dx/sync.ts`:

| Edge | Command | Direction | Gate |
| --- | --- | --- | --- |
| Skills + flywheel agent | `pnpm nx opencode @quantm.io/loop` | seed → `.agents/skills/`, `.opencode/agents/flywheel.md` (rendered) | none — mechanical |
| Workflows | `pnpm nx loopback @quantm.io/loop` | `.agents/quantm/workflows/` → seed (as-is) | eval, human-sanctioned |

- Every sync act stamps source→destination sha256 hashes into the committed manifest `apps/loop/sync-manifest.json`; commit it with the sync.
- A commit touching `apps/loop/src/prompts/workflows/**` must carry manifest entries for the files it changes.
- `pnpm nx sync-status @quantm.io/loop` answers what's where in one command: files pending promotion (live ≠ seed), rendered-skill freshness, manifest coverage, plugin presence. Seed workflow files read `unstamped` until the next sanctioned promotion stamps them — the pre-manifest backlog, not a defect.
- The manifest records hashes only; it never mediates conflicts — git is the only undo.
- `standards` and `typescript` have no bundle source; edit them in place at `.agents/skills/`.

## Flying work

Work routes through quantm: `loops` finds a workflow, `leap` enters it. Deterministic code flies `lean`; agentic systems fly `core`; product memory lands in `docs/` ADR records and compiles into `.okfs/` through `okf` with a human sign-off.

## Skills

- `standards`, `typescript` — load before editing code.
- `instruct` — load before writing or editing prompts.
- `krisp` — load before writing or reviewing engineering docs.
- `qtm` — the engine helper; run when requested.

## References

- ADR records: `docs/<date>-<sequence>-<slug>/`
- The sync dx design: [docs/261219-03-install-wizard/03-sync-dx-design.md](docs/261219-03-install-wizard/03-sync-dx-design.md)
- The sync dx changelog: [docs/261219-03-install-wizard/05-sync-dx-changelog.md](docs/261219-03-install-wizard/05-sync-dx-changelog.md)
