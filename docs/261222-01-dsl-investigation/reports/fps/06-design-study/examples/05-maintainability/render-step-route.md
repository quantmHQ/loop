# Rendered step artifact — route

`leap({ name: 'okf', routine: 'compiler', step: 'route' })` — a step nested in the settle cycle's guarding condition, and `inline = true`.

Two properties this render demonstrates:

1. Every step is leapable, inline or dynamic. In the current engine, `route` has no `steps/route.md` file — `seek` returns nothing and the call fails with `not_found`. In the proposed engine, the body has a home in the source regardless of its delivery mode, so the standalone leap works.
2. The standalone run is self-contained: the digest carries the contract, the body carries the order. Run one step, stop — the discipline no longer requires leaping the charter first.

---

<mission>
Deliver one record folder into the wiki.
Every changed page must be settled or halted with its findings verbatim.
</mission>

<forbidden>
- Never read a record document or write a wiki page.
- Never edit, summarize, or fill gaps in specialist reports, contracts, or lint findings.
- Never ask the human.
- Never fix, grade, or settle a page yourself.
- Never spawn a fresh lint session for a recheck.
</forbidden>

For each failing page, resume its owning distiller session with `okf/distill on <page path> mode: fix` and relay its standing findings verbatim.
