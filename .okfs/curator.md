# Curator

## Deferred arcs

- Not reproducing: the linter's `ADR_LINK_RE` was `src/`-only only during its first hours on 2026-12-16 (a91ad79 → fixed at 4d9a352 the same morning, before the claimed observation); the shipped installed and bundle copies match `(?:src|docs)/[^/]+/index\.md$`, a full run over `.okfs` reports zero EVO.LINK findings, and the 2026-12-17 compile log records no lint failure (checked 2026-12-17).
- Distill/lint step templates name `docs/tools/lint_mechanical.py`; no such file exists — the linter ships at `.agents/quantm/workflows/okf/lint/_cmds/mechanical.py` and requires `--wiki .okfs` (observed 2026-12-17).
- Record `docs/20261217-03-build-failure/` holds only `01.claim` — in flight, unclassifiable; classify once documents land (observed 2026-12-17).
- A concurrent process restored `.okfs` pages to HEAD mid-campaign (bulk rewrite 07:24:15, second wipe 07:26:34); all five compile passes were re-flown and verified. Commit `.okfs` promptly after compilations (observed 2026-12-17).
