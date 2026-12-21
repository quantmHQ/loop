# Design: the sync dx surface

## Context

The sync contract between the repository's surfaces is memorial prose with no mechanism. Promotion of live workflows into the seed is invisible: nothing reports a pending gap, and git cannot distinguish a `loopback` promotion from a direct seed edit — `fa9dd80` wrote the seed by hand alongside the live tree and broke include resolution in both surfaces at once. The sole-writer ruling (`261215-02/07`) is unverifiable, and drift surfaces only as render failures.

The contract governs four surfaces:

| Surface | Writer | Source | Gate |
| --- | --- | --- | --- |
| `.agents/skills`, `.opencode/agents` | `nx opencode` — down, rendered | seed | none — mechanical |
| `src/prompts/workflows` (seed) | `nx loopback` — up | live tree (`.agents/quantm/workflows`) | eval, human-sanctioned |
| `dist/` | build | seed | release |
| `apps/loop/plugin/` (Antigravity) | assembly | seed | release |

The directions are deliberate. Skills are product content: they embed the OS, so the installed copy must be the rendered whole (`261212-01`). Workflows develop in the installed tree because users author workflows there — the repository dogfoods the exact user surface — and only stable versions ship back (`261215-02/06`). The plugin is this record's replacement of `01`'s Harness proposal: the installer never writes `~/.gemini` config; Antigravity users install a plugin assembled from the seed at release.

The plugin is the forcing function. It adds a fourth surface to a contract whose existing three leave no evidence; without provenance, every new surface multiplies the blind spot.

## Decision

- Decision: the two-plane design and its directions stand. What changes is enforcement — the contract becomes mechanical: provenance and visibility instead of memorial prose.
- Decision: one dx surface. A single module under `src/dx/` declares every surface, direction, source, and gate as data; nx targets remain thin entries over it. The rename path anticipated in `261212-01` is the precedent.
- Decision: every mechanical write stamps a committed sync manifest — source path, destination path, content hash, stamp. Promotion and render leave evidence.
- Decision: seed provenance is checkable. A changeset touching `src/prompts/workflows/**` without manifest entries names itself a contract violation.
- Decision: a status mode prints drift as lines — pending promotions (live ≠ seed), rendered-skill freshness, plugin assembly state.

## The contract's readers

| Role | Need from the contract | Mechanism |
| --- | --- | --- |
| Owner | Proof a seed change came from a sanctioned promotion; one command that shows what is pending or stale | Manifest entries + status mode |
| Flying agents | A declared vocabulary of legal writes, so scope discipline is checkable rather than remembered | The surface declarations in one module |
| Contributors and CI | A ledger that names violations instead of incidents discovered later | Manifest-vs-changeset check |

## The manifest

One committed file. Entries carry the surface, the source, the destination, the content hash at write time, and the stamp. The promotion updates entries when `loopback` runs; the down-sync updates render entries; the release assembly updates plugin entries. The status mode reads the manifest against the tree; a CI check compares it against changed paths. The manifest is the only artifact that can answer whether a given seed change came from a promotion.

## Boundaries

- The runtime resolution order (project → global → bundle) is a product feature; untouched.
- Nunjucks stays. It is the workflow authoring language users write against; the vocabulary audit measures our usage of that language, not its contract.
- The eval gate stays on `loopback`. Promotion remains human-sanctioned; what changes is that promotion leaves a trail.
- No user-facing installer behavior changes.

## Open questions

- Manifest home and format: one committed file at the loop project root is the working assumption; the format follows the repository's toml/json split.
- Status advisory or CI-blocking: advisory first, blocking once the manifest has survived real promotions.
- Plugin assembly wiring: its own target or folded into the release build — leaning release build, since its source is the release artifact.

## Assumption

The live workflow tree remains the authoring home for this repository's dogfood. A future ruling that moves authoring into the seed inverts the manifest's promotion entries; the design survives the inversion.
