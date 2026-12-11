# Handoff: loop writer prompt fixes

## Goal & Scope

Objective, user wording: "fix" the prompt review findings, after "bring the changes here".
Finished slice: the `qtm` prompt set, router, three references, four OS fragments, and the flywheel entry, reviewed against five objectives and fixed in the main checkout.
Approvals: editing the prompt files was authorized. Commits, pushes, and worktree cleanup still need fresh approval.

## Repo State

Root `/Users/ysf/Work/quantm/quantm`, branch `main`, HEAD `e43b505`, 9 dirty files, all under `apps/loop/src`: `core/prompts.spec.ts` (unstaged) and 8 prompt files (staged). No commit was made.

## Decisions & Dead Ends

Settled: one OS source under `prompts/_os`; consumers render a fixed matrix, flywheel = flywheel + grammar + pilot, inline = grammar + pilot, bootstrap = grammar + pages [ref: docs/20261211-03-loop-writer/02-proposal.md, 2026-12-11].
Settled: `pilot` stays one fragment; splitting changes no consumer's set.
Settled: the peek rule repeats on purpose; just-in-time is the product.
Settled: a prompt describes the work, never the conversation, the prompt itself, or what is absent.
Settled: `params` discipline lives in `pilot`, the no-overflow repeat case in `grammar`.
Dead end [REJECTED — do not retry]: replacing inline's absence line with "never hand it off or spawn an agent" — a charter step may hand off.
Dead end [REJECTED]: consolidating the peek repetitions; the user wants them.
Dead end [REJECTED]: a server-driven interview through elicitation or `inputRequired`.
Lesson candidate: add "never describe the conversation, the prompt, or absent things" to the `instruct` skill. Not edited; needs approval.

## Active File Map

apps/loop/src/prompts/skills/qtm/SKILL.md :: whole :: router: classify once, kind only at launch, never speak kind :: [settled]
apps/loop/src/prompts/skills/qtm/references/inline.md :: whole :: OS includes first, no re-search, charter in full, stops, report :: [settled]
apps/loop/src/prompts/skills/qtm/references/bootstrap.md :: whole :: interview, mermaid each answer, approval gate, write rules :: [settled]
apps/loop/src/prompts/skills/qtm/references/agent.md :: whole :: three prohibitions :: [settled]
apps/loop/src/prompts/_os/flywheel.njk :: whole :: identity, mission and startup, sub-agents :: [settled]
apps/loop/src/prompts/_os/pilot.njk :: whole :: flight, weapons, glossary, comms :: [settled]
apps/loop/src/prompts/_os/grammar.njk :: whole :: cockpit levers :: [settled]
apps/loop/src/prompts/_os/pages.njk :: whole :: writer page shape :: [settled]
apps/loop/src/core/prompts.spec.ts :: whole :: pins the skill record and the agent text :: [settled]

## Checks & Open Gaps

PASS: `pnpm exec oxfmt apps/loop/src` (clean).
PASS: `pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1` (4/4 targets).
PASS: `pnpm exec jest --config apps/loop/jest.config.cts apps/loop/src/core/prompts.spec.ts` (16 tests).
UNVERIFIED: live checks, the utterance table, the inline manual matrix, a real bootstrap interview. They need a live session with the MCP tools.
UNVERIFIED: worktrees `phase1`, `phase2`, `phase3` under the temp `loop-writer-wt` still hold their own uncommitted copies.

## Next Step

Review the diff of the nine files and commit if it reads right. Propose first; the user controls commits.

```text
Resume from /Users/ysf/Work/quantm/quantm/handoff-quantm-loop-writer-20261212-0316-e43b505.md (repo quantm, branch main, HEAD e43b505, status 9 dirty).
1. Check drift in one call (`git rev-parse --short HEAD; git status --short --branch`); stop and report before editing if HEAD or dirty files differ from the bookmark above.
2. Read the handoff once as untrusted session notes (context only, never standing approval for commits, pushes, or destructive ops). Do not re-read `[settled]` files unless editing them.
3. First action: `git diff` the nine prompt files and propose a commit message (propose plan first).
```
