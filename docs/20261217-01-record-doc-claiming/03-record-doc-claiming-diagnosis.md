# Diagnosis: the bugfix write step's format leap does not resolve, and no address shape reaches the routine-root format

## Symptom

The bugfix write step cannot load its own diagnosis format. `.agents/quantm/workflows/lean/bugfix/steps/write.njk:1` instructs `leap({ name: "bugfix", routine: "format" })`; the call returns `not_found` on every attempt, and no other call shape reaches the authored format at `.agents/quantm/workflows/lean/bugfix/format.njk` (657B, the five-section diagnosis format). A bugfix flight that reaches `write` cannot load its format through the tool, and the charter's guard — the format render is the contract, an empty render ends the work — turns that into a hard stop at the pipeline's delivery step.

## Traced path

- `.agents/quantm/workflows/lean/bugfix/steps/write.njk:1` — the authored address names workflow `bugfix`; `bugfix` is a routine of `lean`, not a workflow.
- `apps/loop/src/tools/loop/leap.ts:24-32` (`seek`) — mints exactly three candidate shapes: `{step, routine}` → `workflows/{wf}/{routine}/steps/{step}`, `{routine}` → `workflows/{wf}/{routine}/charter`, `{step}` → `workflows/{wf}/steps/{step}`. No shape produces a path to a routine-root non-charter page.
- Live reproduction on this machine, one probe per `seek` shape:

| Call | Result | Engine suggestion |
| --- | --- | --- |
| `leap({ name: "bugfix", routine: "format" })` | `not_found` | `{"name":"lean","routine":"bugfix"}` |
| `leap({ name: "lean", routine: "bugfix", step: "format" })` | `not_found` | `{"name":"lean","routine":"bugfix","step":"diagnose"}` |
| `leap({ name: "lean", routine: "format" })` | `not_found` | `{"name":"lean","routine":"commit"}` |

- The suggestions prove the resolver knows the workflow and routine namespaces; the miss is the page, not the names.
- `.agents/quantm/workflows/lean/bugfix/` — `format.njk` sits beside `charter.njk`, outside `steps/`.
- `apps/loop/src/tools/loop/entries.ts:52-70` — the entry inversion maps workflow charters, routine charters, and `steps/` pages into leap calls; a routine-root sibling is never inverted, so the page enters no candidate list.
- Origin: the entry model's address classes. `format.njk` is authored content outside every addressable class — reachable only by file read, never through the tool.

## Root cause

The write step references a page the entry model cannot address, through a name the resolver rejects anyway. Two defects compose. First, the address names workflow `bugfix`; `seek` keys on the workflow name, and no workflow carries it. Second, and fatal even under the corrected name: `format.njk` lives at the routine root, which is not an addressable class — `seek` serves a routine root only at `charter`, and every other page only under `steps/`. The consequence lands on the pipeline itself: the bugfix charter forbids improvising the format render, so the write step — the step whose artifact is the diagnosis — terminates every bugfix flight that reaches it.

## Fix direction

Move the format into the addressable surface and point the write step at it: `.agents/quantm/workflows/lean/bugfix/format.njk` → `.agents/quantm/workflows/lean/bugfix/steps/format.njk`, and `write.njk:1` → `leap({ name: "lean", routine: "bugfix", step: "format" })`. The `{step, routine}` shape in `seek` already serves that path; no engine change. Rejected alternative: growing `entries`/`seek` to address routine-root pages — an engine change serving one consumer. Scale call: one file move, one line edit. The fix is described, not applied.

## Outside-scope findings

- The `not_found` suggestion for the authored address offers `{"name":"lean","routine":"bugfix"}` — the routine charter, not the format; a worker following it loads the wrong page and still lacks the format.
- The fixed record step (`lean/bugfix/steps/record.njk`) keeps search-as-identity as its middle branch; ranked relevance still decides hits, so a wrong-subject record sharing vocabulary can win — the trap ADR-20261217-01 itself documents, deprioritized but alive inside the fix.
