# Diagnosis: render TypeError names an app.ts this repository never had

## Symptom

Report: `TypeError: cannot read properties of undefined at render (app.ts:42)`. One frame, no repository attribution, no triggering input, no further stack.

## Traced path

- Evidence frame `render (app.ts:42)` — the named file does not exist: `find /Users/ysf/Work/quantm -name 'app.ts'` (node_modules excluded) matches nothing. Frame unresolved; stated so, not guessed.
- `git ls-files | grep 'app\.ts'`: no tracked match. `git log --all -- '*app.ts'`: empty — no commit in this repository's history ever touched a file of that name.
- Nearest namesake `apps/loop/src/core/renderer.ts`: 20 lines total, exports `renderer` (line 17), a nunjucks `Environment` factory. No function named `render`, no line 42, no member access that could throw this TypeError.
- `rg '^\s*(export\s+)?(function|const)\s+render\b' apps/loop/src`: no definition named `render` anywhere in the project.
- Archive: `okfs { search }` on the error text and its terms returns only unrelated domains (workflows, control-plane, install-experience); `docs { search }` returns no earlier diagnosis on this surface.
- The reproduce condition did not hold: nothing in this repository can produce the frame, so no reproduction was attempted.

## Root cause

No cause in this codebase — the evidence is unattributable. The frame cites a file that has never existed here, on disk or in any commit, so the trace originates outside this repository: another project, a stale or misattributed report, or a paraphrased trace. The negative is proven: the find, ls-files, and log probes above, plus `renderer.ts`, the only render-adjacent surface, which cannot throw at line 42 in a 20-line file.

## Fix direction

No construct in this repository changes. The direction runs on the evidence: re-collect the trace with its source — all frames, the repository and commit the `app.ts` came from, and the input that triggered the call — then re-fly this routine against the resolved evidence. Scale call: zero code lines, one evidence re-collection.

## Outside-scope findings

- `lean/bugfix/steps/write.njk:1` — the format address `leap({ name: "bugfix", routine: "format" })` still returns `not_found` (reproduced this run); the format page at `lean/bugfix/format.njk` serves only by file read, as already recorded in `20261217-01-record-doc-claiming`.
