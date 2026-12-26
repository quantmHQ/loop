# Svelte tooling at the workspace root: rsvelte and tsrs enter through pnpm

## What changed

The workspace root gains the Svelte tooling the coming phases scaffold against. `@rsvelte/cli` and `tsrs` are workspace-root devDependencies, both written by pnpm. No other surface moves.

| Where                                                   | Content                                                                                                                                                                                                                |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`package.json`](../../package.json), `devDependencies` | `@rsvelte/cli: ^0.9.0`, `tsrs: ^7.1.0`                                                                                                                                                                                 |
| [`pnpm-lock.yaml`](../../pnpm-lock.yaml)                | `@rsvelte/cli@0.9.0` with its five platform binaries (only `@rsvelte/cli-darwin-arm64@0.9.0` installs on this host), `tsrs@7.1.0` with `@tsrs/darwin-arm64@7.1.0`; eleven peer-suffix re-annotations, no version moves |

`rsvelte lint`, `rsvelte format` and `rsvelte typecheck` resolve from the workspace root — the three commands the later phases' `lint`, `format` and `check` targets run. The root `typescript` entry stays `~6.0.3`, so `apps/loop` keeps `tsc` 6 while `tsrs` runs beside it as the TypeScript 7.1 checker, the arrangement rexun carries.

No `project.json`, no `nx.json` inference exclusion, no `vite.config.ts`, no `svelte.config.js`, no new config file: those belong to the phase that creates each project.

## What it cost

| Paid by             | Cost                                                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| the lockfile        | two pnpm runs: `@rsvelte/cli` 10.4 s, `tsrs` 3.3 s, 99% reused from the store                                          |
| this host           | about 28 MB of platform binaries: `@rsvelte/cli-darwin-arm64@0.9.0` (15.7 MB) and `@tsrs/darwin-arm64@7.1.0` (11.7 MB) |
| every clean install | the four non-host `@rsvelte/cli` platform binaries are lockfile-only optional entries; the host-matching one installs  |

## Decisions

- `tsrs` is an **optional** peer of `@rsvelte/cli` (`peerDependenciesMeta`), and pnpm with `autoInstallPeers` never auto-installs optional peers — the first round installed only the CLI and its platform binary. The bench ruled the peer belongs in the tree, so `tsrs` entered as its own entry in the fix round. This is not TypeScript 7 at the root: the root `typescript` entry is untouched.
- Both entries entered through pnpm; `package.json` was never edited by hand.
- Versions are the latest at install time, resolved 2026-12-26: `@rsvelte/cli@0.9.0`, `tsrs@7.1.0`.
- The `devtools` add-on, ESLint, Prettier, tests and new tooling beyond what the source names are declined.
- No verification was run by the builder — every check below was supplied by the bench.

## The record's open items

| Item in the record                                           | Answer | Evidence                                                                                                                               |
| ------------------------------------------------------------ | ------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| does `rsvelte` resolve from the root                         | yes    | bench: `pnpm exec rsvelte --version` → `rsvelte 0.9.0`                                                                                 |
| does the root TypeScript entry move                          | no     | bench: manifest byte-identical except the two insertions; lockfile `typescript@6.0.3` byte-identical; `tsc --version` → 6.0.3          |
| does `rsvelte format` follow the workspace's `.oxfmtrc.json` | yes    | bench scratch probe: single quotes, semicolons, 2-space indent, printWidth 120; second pass byte-identical                             |
| is the tree stable under a clean install                     | yes    | bench: node_modules wiped, plain `pnpm install` left manifest and lockfile byte-identical; frozen install passes supply-chain policies |
| does `apps/loop` still build, lint and type check            | yes    | bench, cache bypassed: build 2/2, lint 1/1, typecheck 1/1                                                                              |
| are the `glob@10`/`glob@13` deprecation warnings new         | no     | bench: pre-existing entries at base `bd1eac9`; this diff added none                                                                    |

## Facts for the phases that follow

- `svelte-kit sync` does **not** resolve from the workspace root (`Command "svelte-kit" not found`); Phase 2's `check` target owns it once a project exists.
- `rsvelte typecheck` reads `rsvelte.config.*`; none exists yet — Phase 2 authors it.
- `rsvelte lint` and `rsvelte format` read the workspace's existing `.oxlintrc.json` and `.oxfmtrc.json`; no `rsvelte.config.*` is needed for them.
- `tsrs@7.1.0` satisfies `@rsvelte/cli`'s declared range `>=7.1.0-beta.tsrs2 <7.2.0`.

## Risks

- No recon dump exists for this node: the spawn hit the harness subagent-depth limit, so the ordered baseline record was reconstructed by the bench from base `bd1eac9` rather than recorded by the loop.
- The builder shipped the change set unverified; every green exists because the bench ran it. The bench's process finding — gate a builder's hand-off on the ordered moves, or have the builder run them — is unresolved and belongs to the loop, not this diff.

## Opportunities

- The `quantm` namespace withdraws from a session that moves into a worktree, so the loop's step pages become unreachable mid-flight; this flight closed on the charter already in context. The engine could reconnect on session move.
- Phase 2 inherits the `tsrs`-as-optional-peer lesson: any optional peer the boundary needs must be named as its own entry, or it silently stays out of the tree.

## Verification

Run by the bench, rounds 1 and 2, 2026-12-26, on the worktree off base `bd1eac9`, pnpm 12.29.0:

| #   | Check                                                       | Result                                                                                                                                                                       |
| --- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `pnpm exec rsvelte --version` from the workspace root       | `rsvelte 0.9.0`, exit 0                                                                                                                                                      |
| 2   | `rsvelte lint` on a scratch `.svelte` file outside the tree | planted `no-unused-vars` violation reported, exit 1                                                                                                                          |
| 3   | `rsvelte format` on the same file                           | rewritten to `.oxfmtrc.json` settings; second pass byte-identical; scratch deleted after observation                                                                         |
| 4   | standing bench on `@quantm.io/loop`, cache bypassed         | build 2/2, lint 1/1, typecheck 1/1                                                                                                                                           |
| 5   | clean install: node_modules wiped, plain `pnpm install`     | manifest and lockfile byte-identical before and after; supply-chain policies pass                                                                                            |
| 6   | manifest and lockfile diff                                  | manifest: two inserted devDependency entries, pnpm-sorted; lockfile: additions plus eleven peer-suffix re-annotations, no version moves; no config file anywhere in the diff |

## References

- [01-sveltekit-modern-tooling.md](01-sveltekit-modern-tooling.md) — the governing proposal
- [02-implementation-plan-plan.md](02-implementation-plan-plan.md), Phase 1 — the governing plan
- [02-implementation-plan-plan.01.brief.md](02-implementation-plan-plan.01.brief.md) — the node brief
- rexun ADR-00209 — the rsvelte/tsrs toolchain this follows
