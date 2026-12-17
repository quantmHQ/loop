# Curator

## Deferred arcs

- The mechanical linter's `ADR_LINK_RE` hardcodes a `src/` records root; records moved to `docs/` in ADR-20261215-01 — Evolution rows false-fail EVO.LINK under the stale copy (observed 2026-12-17, compile of docs/adr-2026).
- Distill/lint step templates name `docs/tools/lint_mechanical.py`; no such file exists — the linter ships at `.agents/quantm/workflows/okf/lint/_cmds/mechanical.py` and requires `--wiki .okfs` (observed 2026-12-17).
- Record `docs/20261217-03-build-failure/` holds only `01.claim` — in flight, unclassifiable; classify once documents land (observed 2026-12-17).
- A concurrent process restored `.okfs` pages to HEAD mid-campaign (bulk rewrite 07:24:15, second wipe 07:26:34); all five compile passes were re-flown and verified. Commit `.okfs` promptly after compilations (observed 2026-12-17).
