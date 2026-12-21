# Curator

## Deferred arcs

- Not reproducing: the linter's `ADR_LINK_RE` was `src/`-only only during its first hours on 2026-12-16 (a91ad79 → fixed at 4d9a352 the same morning, before the claimed observation); the shipped installed and bundle copies match `(?:src|docs)/[^/]+/index\.md$`, a full run over `.okfs` reports zero EVO.LINK findings, and the 2026-12-17 compile log records no lint failure (checked 2026-12-17).
- Distill/lint step templates name `docs/tools/lint_mechanical.py`; no such file exists — the linter ships at `.agents/quantm/workflows/okf/lint/_cmds/mechanical.py` and requires `--wiki .okfs` (observed 2026-12-17; re-confirmed 2026-12-18 by four lint sessions and the okf concept mint).
- Record `docs/261217-03-build-failure/` holds only `01.claim` — in flight, unclassifiable; classify once documents land (observed 2026-12-17).
- A concurrent process restored `.okfs` pages to HEAD mid-campaign (bulk rewrite 07:24:15, second wipe 07:26:34); all five compile passes were re-flown and verified. Commit `.okfs` promptly after compilations (observed 2026-12-17).
- CODE.ID identifier-density threshold (5) vs subject-is-identifier sections: after the steered fix rounds the residual is structural, not page debt — configuration Architecture floors at 13 single-source identifiers (its keys table and claim grammar are the page's subject), and the same class shows on control-plane (13) and the okf concept (8); needs a lint-workflow sanction decision — skip, higher budget, or split-mandate interplay (raised 2026-12-21).

## domain: workflows

| Arc                                                                                                                                                                                                                      | Introduced by | Status   | Notes                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | -------- | ------------------------------------------------------- |
| `.okfs/domains/workflows/authoring.md` was filled by verbatim redistribution from the deleted flat page; the authoring sibling's own classified distill pass supersedes the redistribution when its classification flies | ADR-261218-01 | deferred | Reported by the restructure pass, not silently absorbed |

## concept: control-grammar

| Arc                                                                                                                                                                                                                            | Introduced by | Status   | Notes                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | -------- | ------------------------------------------- |
| `concepts/control-grammar.md` line 80 still links `../domains/workflows.md`, dead since the flat page's deletion; the distill fixed it once and reverted — the file is outside `.okfs/domains/**`, which distill may not write | ADR-261218-01 | deferred | Needs a concept-lens pass or a compiler fix |

## domain: knowledge-graphs/sources/filesystem

| Arc                                                                                                                 | Introduced by | Status   | Notes                                                                          |
| ------------------------------------------------------------------------------------------------------------------- | ------------- | -------- | ------------------------------------------------------------------------------ |
| Pre-existing lint warning CODE.ID on the Tool Split table of `.okfs/domains/knowledge-graphs/sources/filesystem.md` | ADR-261217-01 | deferred | Table was untouched by this compile; its subject is the identifiers themselves |
