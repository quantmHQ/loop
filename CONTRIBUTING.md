# Contributing

This repository is Quantm's source — a workflow engine in an MCP that hides an agent's future steps and feeds them one at a time. It is developed and dogfooded on flywheel, its own agent.

## The two planes

| Plane         | Where                                                                  | How it changes                                                           |
| ------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Control plane | `apps/loop/src/*.ts`                                                   | Deterministic work, flown through `lean`                                 |
| Prompt plane  | `apps/loop/src/prompts/` (seed) → `.agents/`, `.opencode/` (installed) | Agentic work, flown through `core`; edits land in the live tree and sync |

## The sync dx

The seed is the single truth; derived content is build output. `.agents/skills/` and `.opencode/agents/flywheel.md` are committed links into `apps/loop/dist/` — never hand-edit them, and never commit their targets. One writer per edge, all in `apps/loop/src/dx/sync.ts`:

| Edge      | Command                            | Direction                                                                                                                     | Gate                   |
| --------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Render    | `pnpm nx build @quantm.io/loop`    | seed → `apps/loop/dist/skills/`, `dist/agents/flywheel.md`, `dist/plugin/` (one render; the plugin mirror rides the same act) | none — mechanical      |
| Workflows | `pnpm nx loopback @quantm.io/loop` | `.agents/quantm/workflows/` → seed (as-is)                                                                                    | eval, human-sanctioned |

The norm: dependencies in, serve (or build) up, links resolve. `nx serve` re-renders while working; dangling links exist only before the dev loop starts — the `node_modules` class. Three incidents named the cost of prose over mechanism ([06-dev-sync-retrospective](docs/261215-02-cmds-tools-dir/06-dev-sync-retrospective.md)); the mechanism now is:

- A commit touching `apps/loop/src/prompts/workflows/**` must carry manifest entries for the files it changes.
- `pnpm nx sync-status @quantm.io/loop` answers what's where in one command: files pending promotion (live ≠ seed), render freshness at the build location, link health, manifest coverage (seed files with no manifest entry), plugin presence. Seed workflow files read `unstamped` until the next sanctioned promotion stamps them — the pre-manifest backlog, not a defect.
- The manifest records hashes only; it never mediates conflicts — git is the only undo.

`standards` and `typescript` have no bundle source; edit them in place at `.agents/skills/`.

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
