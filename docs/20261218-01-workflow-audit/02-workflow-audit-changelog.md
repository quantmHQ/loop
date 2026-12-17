# Workflow audit applied

The audit's Recommendations, scoped to `.agents/quantm/workflows/` — the src seed untouched.

## What changed

**Structural grammar (Rec 1).** `core/workflow/charter.njk` no longer doubles `order="3"` — `create` runs 1–6, `refine` 1–7, strictly increasing per routine. `core/eval/charter.md`'s `probes` cycle is bounded: `limit="20"`, `overflow="halt and report the probe that did not fly"`. `okf/lint/charter.njk` carries a real objective: the findings JSON returned, verdict PASS or FAIL, one finding per failure. `lean/bugfix/steps/format.njk` lost its frontmatter — step pages carry none.

**Tag hygiene (Rec 2).** Every dynamic `<step>` tag in the nine defective charters is self-closing — 45 tags across `okf/*` and `lean/bugfix`, not the audit's counted 41 (its per-workflow table itself sums to 45; all fixed). The nested `<workflow>`/`<step>`/`<condition>` scaffolding in `adrs/from-context` (`lens`, `format`, `create`), `lean/code` (`worktree`, `write`), and `core/eval` (`evaluate`) is stripped; the pages carry their instructions as prose.

**JIT to inline (Rec 3).** `lean/code`'s `ground` steps (`enrich`, `reach`) and `commit`/`report` untouched — only the audited pair — plus `okf/specs`' `sync` and `okf/compiler`'s `classify`, `aggregate`, `lint` are sealed `inline="true"` in their charters; their six step pages are deleted. Each flight of these loops drops that many round-trips.

**Retired references (Rec 4).** `raised` is gone from the indexer's guard (charter and `read` step) and from `fidelity.md`'s objective. `lab/observe.njk` reads the knowledge store index, not the "ADR wiki index". `okf/lint/_cmds/mechanical.py` defaults `--wiki` to `.okfs` and drops the `adrs/wiki` wording from its docstring, examples, and help; its self-check passes unchanged (it always passes `--wiki` explicitly).

## What it cost

`okf/lint` keeps all eight checks just-in-time: the audit's latency concern for its checklists was declined (see decisions), so that loop's hop count is unchanged. The three converted loops net six fewer JIT hops per flight.

## Decisions

- **`okf/lint` stays JIT.** Mid-run correction: each checklist is its own just-in-time list; sealing them inline divided the linter's focus. The charter change there is limited to the objective and the self-closing tags. The same reasoning matches the audit's own baseline — self-critique checklists are what JIT is for.
- **`lean/bugfix`'s "old `okfs`/`docs` syntax" was left alone.** The claim does not reproduce: `main.ts` registers `okfs` and `docs`, and the steps' `search`/`show`/`next` modes match the current tool schemas.
- **Rec 4's product decisions were not made here.** Whether `okf/distill` replaces `okf/concepts` and `okf/domains`, which workflow `okf/compiler` should call, and whether `lab` goes internal-only or migrates to control grammar are the human's calls; nothing was deleted or retargeted.
- **The audit record entered the commit.** It was untracked in the base repo, so the folder was copied — not moved — into the worktree for this change to close against it.
