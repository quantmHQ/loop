# Workflow Audit: Control Grammar, DX, and Product Fit

Audit of all 16 workflows under `.agents/quantm/workflows/` against the control grammar specification, JIT-versus-inline ergonomics, and the product scope defined in `post.md`.

## Control Grammar and DX Baseline

The control grammar defines three charter constructs: `step` for sequence, `cycle` for guarded repetition, and `condition` for declared selection. Dynamic `<step>` elements omit `inline` and must be self-closing because the runtime discards their body; `inline="true"` seals the body as the complete instruction.

Every JIT `leap` call costs a round-trip and a context hop. Reserve JIT loading for steps with gamification sensitivity, self-critique checklists, gates, dense schemas, or explicit context isolation. Inline trivial or linear steps with `inline="true"` to keep execution fast.

## Grammar and Shape Findings

| Workflow | Charter Shape Defects | Control Grammar Defects | Step Page Defects |
| --- | --- | --- | --- |
| `adrs/from-context` | None | `<cycle name="present">` shares `name` with inner `<step name="present">` | `lens.md`, `format.md`, `create.md` embed `<workflow>` / `<step>` / `<condition>`; `fidelity.md` uses retired `"raised"` |
| `core/eval` | None | `<cycle name="probes">` missing `limit` and `overflow` | `evaluate.md` wraps `<step>` tags in `<method>`; `report.md` checks prior baselines with no storage command |
| `core/workflow` | Missing `identity` and `mission` despite teaching them | Duplicate `order="3"` on `skill` and `charter` in both `create` and `refine` | `charter.njk` and `lint.njk` hardcode `.agents` / `~/.agents` |
| `lab` | Plain prose charter; missing `identity`, `forbidden`, `mission`, `<workflow>` | No control grammar | References retired `"ADR wiki index"` |
| `lean/bugfix` | Missing `mission` | All 5 dynamic `<step>` tags are non-self-closing | `format.njk` carries frontmatter; `.njk` used with no Nunjucks; uses `okfs` / `docs` old syntax |
| `lean/code` | None | None | `worktree.md` embeds `<condition>`; `write.md` embeds `<steps>` + `<step>` |
| `lean/commit` | None | None | None |
| `lean/pr` | None | None | None (`charter.md` references `lean.code` dot notation) |
| `okf/classify` | Missing `mission` | All 3 dynamic `<step>` tags are non-self-closing | None |
| `okf/compiler` | Missing `mission` | All 9 dynamic `<step>` tags are non-self-closing | `compile.njk` and `reroute.njk` call `domains`/`concepts`, while `charter.njk` names `distill` |
| `okf/concepts` | Missing `mission` | All 4 dynamic `<step>` tags are non-self-closing | Overlaps `okf/distill` (`lens: concept`) without `lint` |
| `okf/distill` | Missing `mission` | All 7 dynamic `<step>` tags are non-self-closing; prose loop in `lint` instead of `<cycle>` | `lint.njk` lacks `lens` guard; `draft.njk` hardcodes `ADR-00108` |
| `okf/domains` | Missing `mission` | All 3 dynamic `<step>` tags are non-self-closing | Overlaps `okf/distill` (`lens: domain`) |
| `okf/indexer` | Missing `mission` | All 5 dynamic `<step>` tags are non-self-closing | Uses retired `{*}.raised.md` |
| `okf/lint` | Missing `mission`; empty `<objectives>` block | All 8 dynamic `<step>` tags are non-self-closing | Charter forbids mechanical grading, yet `shape.njk` and `net-state.njk` grade it; `mechanical.py` hardcodes `adrs/wiki` and `src/` |
| `okf/specs` | Missing `mission` | Single dynamic `<step>` is non-self-closing | None |

## JIT vs Inline DX Optimization

| Workflow | Keep JIT | Candidate for `inline="true"` | Rationale |
| --- | --- | --- | --- |
| `adrs/from-context` | `lens`, `fidelity`, `redraft`, `create` | `draft` (9L), `format` (13L) | `fidelity` needs self-critique isolation; `draft` and `format` are 1-sentence prose |
| `core/eval` | `validate`, `evaluate`, `report` | `fly` (9L) | `fly` is a 1-sentence subagent launch; `evaluate` and `report` hold measurement contracts |
| `core/workflow` | `spec`, `charter`, `step`, `lint` | None (`validate`, `skill`, `remove` already inline) | All 4 JIT steps carry substantial composition or audit rules |
| `lab` | None | `observe` (2L), `transform` (7L), `report` (1L) | Total workflow is 10 lines across 3 steps |
| `lean/bugfix` | `record`, `trace`, `diagnose`, `write`, `format` | `reproduce` (7L) | `trace` and `diagnose` prevent premature fixing; `reproduce` is a bounded command run |
| `lean/code` | `ladder`, `worktree`, `write`, `sanity`, `one-test`, `changelog` | `scope` (5L), `plan` (5L), `enrich` (5L), `reach` (5L), `commit` (11L), `report` (5L) | Inlining `enrich` and `reach` removes 2 JIT hops per `ground` cycle round; `ladder` and `sanity` remain high-risk gates |
| `lean/commit` | None | All inline (`kind: inline`) | Already optimized |
| `lean/pr` | None | All inline (`kind: inline`) | Already optimized |
| `okf/classify` | `classify`, `route` | `catalog` (5L) | `catalog` is a simple index read; `route` carries the JSON output contract |
| `okf/compiler` | `compile`, `reroute`, `index`, `curator`, `log`, `report` | `classify` (3L), `aggregate` (5L), `lint` (1L) | Three 1–5 line delegation steps add round-trips with zero anti-gaming value |
| `okf/concepts` | `draft`, `filter`, `write` | `read` (3L) | `filter` requires isolation from drafting intent |
| `okf/distill` | `read`, `draft`, `filter`, `write`, `lint`, `audit`, `output` | None | All 7 steps are 14–55 lines with high schema and isolation requirements |
| `okf/domains` | `write`, `audit` | `read` (7L) | `read` is a straightforward file load |
| `okf/indexer` | `extract`, `compose`, `filter`, `finalize` | `read` (11L) | `filter` requires cold linting |
| `okf/lint` | `net-state`, `output` (optional) | `meta` (2L), `problem` (4L), `shape` (9L), `leakage` (5L), `evolution` (2L), `research` (4L) | 65 total lines split across 8 JIT calls creates unnecessary latency |
| `okf/specs` | None | `sync` (19L) | Single-step workflow gains nothing from a JIT hop |

## Product Alignment with `post.md`

`lean/commit`, `lean/pr`, `lean/code`, `core/workflow`, and `adrs/from-context` align cleanly with the four shipped pillars in `post.md`.

### Recommendations

1. Repair structural grammar errors first: duplicate `order="3"` in `core/workflow/charter.njk`, missing `limit` and `overflow` on `core/eval/charter.md` `<cycle name="probes">`, empty `<objectives>` in `okf/lint/charter.njk`, and frontmatter on `lean/bugfix/steps/format.njk`.
2. Make all 41 non-self-closing dynamic `<step>` tags self-closing across `okf/*` (36) and `lean/bugfix` (5), and strip nested `<workflow>`, `<step>`, and `<condition>` tags from step pages in `adrs/from-context`, `lean/code`, and `core/eval`.
3. Convert the identified low-gamification JIT steps to `inline="true"`, starting with `okf/lint` (8 JIT hops), `okf/specs` (1 JIT hop), `okf/compiler` (3 trivial hops), and `lean/code`'s `ground` cycle steps (`enrich`, `reach`).
4. Resolve `okf` surface overlap before shipping: decide whether `okf/distill` replaces `okf/concepts` and `okf/domains`, align `okf/compiler` to call the chosen workflow, retire `raised` / `adrs/wiki` / `src/` / `okfs` references, and decide whether `lab` is internal-only or migrated to control grammar.
