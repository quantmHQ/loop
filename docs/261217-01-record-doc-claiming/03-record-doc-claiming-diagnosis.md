# Diagnosis: the bugfix write step's format leap does not resolve, and no address shape reaches the routine-root format

## Symptom

The bugfix write step cannot load its own diagnosis format. `.agents/quantm/workflows/lean/bugfix/steps/write.njk:1` instructs `leap({ name: "bugfix", routine: "format" })`; the call returns `not_found` on every attempt, and no other call shape reaches the authored format at `.agents/quantm/workflows/lean/bugfix/format.njk` (657B, the five-section diagnosis format). A bugfix flight that reaches `write` cannot load its format through the tool, and the charter's guard — the format render is the contract, an empty render ends the work — turns that into a hard stop at the pipeline's delivery step.

## Traced path

- `.agents/quantm/workflows/lean/bugfix/steps/write.njk:1` — the authored address names workflow `bugfix`; `bugfix` is a routine of `lean`, not a workflow.
- `apps/loop/src/tools/loop/leap.ts:24-32` (`seek`) — mints exactly three candidate shapes: `{step, routine}` → `workflows/{wf}/{routine}/steps/{step}`, `{routine}` → `workflows/{wf}/{routine}/charter`, `{step}` → `workflows/{wf}/steps/{step}`. No shape produces a path to a routine-root non-charter page.
- Live reproduction on this machine, one probe per `seek` shape:

| Call                                                        | Result      | Engine suggestion                                      |
| ----------------------------------------------------------- | ----------- | ------------------------------------------------------ |
| `leap({ name: "bugfix", routine: "format" })`               | `not_found` | `{"name":"lean","routine":"bugfix"}`                   |
| `leap({ name: "lean", routine: "bugfix", step: "format" })` | `not_found` | `{"name":"lean","routine":"bugfix","step":"diagnose"}` |
| `leap({ name: "lean", routine: "format" })`                 | `not_found` | `{"name":"lean","routine":"commit"}`                   |

- The suggestions prove the resolver knows the workflow and routine namespaces; the miss is the page, not the names.
- `.agents/quantm/workflows/lean/bugfix/` — `format.njk` sits beside `charter.njk`, outside `steps/`.
- `apps/loop/src/tools/loop/entries.ts` — `walk` (`entries.ts:78-117`) enters every routine-root file, and the inversion's final branch (`entries.ts:69-71`) maps `format.njk` to `{ name: "lean", routine: "bugfix" }` — the same leap call the routine's charter carries.
- Origin: folder precedent, not an address-class gap. `seek` resolves `{ name, routine }` charter-first (`apps/loop/src/tools/loop/leap.ts:29-33`; its own comment: "folder precedent: the routine's charter outranks its sibling file"), so the sibling page is indexed but never retrieved through the tool.

## Root cause

The write step references a page no call retrieves, through a name the resolver rejects anyway. Two defects compose. First, the address names workflow `bugfix`; `seek` keys on the workflow name, and no workflow carries it. Second, and fatal even under the corrected name: `format.njk` inverts to the same leap call as its routine's charter — `{ name: "lean", routine: "bugfix" }` — and `seek` resolves that call charter-first, so the charter always wins and the sibling page is shadowed. The consequence lands on the pipeline itself: the bugfix charter forbids improvising the format render, so the write step — the step whose artifact is the diagnosis — terminates every bugfix flight that reaches it.

## Fix direction

Move the format into the addressable surface and point the write step at it: `.agents/quantm/workflows/lean/bugfix/format.njk` → `.agents/quantm/workflows/lean/bugfix/steps/format.njk`, and `write.njk:1` → `leap({ name: "lean", routine: "bugfix", step: "format" })`. The `{step, routine}` shape in `seek` already serves that path; no engine change. Rejected alternative: growing `entries`/`seek` to address routine-root pages — an engine change serving one consumer. Scale call: one file move, one line edit. The fix is described, not applied.

## Outside-scope findings

- The `not_found` suggestion for the authored address offers `{"name":"lean","routine":"bugfix"}` — the routine charter, not the format; a worker following it loads the wrong page and still lacks the format.
- The fixed record step (`lean/bugfix/steps/record.njk`) keeps search-as-identity as its middle branch; ranked relevance still decides hits, so a wrong-subject record sharing vocabulary can win — the trap ADR-261217-01 itself documents, deprioritized but alive inside the fix.
