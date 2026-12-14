---
title: Runtime Authority Split
description: Renames the flying grammar to interpreter and gives the authoring path one composition authority
dependency: 11-runtime-authoring-split-diagnosis.md
---

# Changelog: Runtime Authority Split

## Summary

`_os/grammar.njk` is now `_os/interpreter.njk`, content unchanged. The bootstrap authoring path gains `workflows/bootstrap/steps/spec.njk`, which carries `docs/20261210-01-control-grammer/01-spec.md` verbatim as the only statement of composition grammar in that path. The two writing steps and the lint point at the spec instead of restating it.

Rendered bytes do not change. The interpreter is byte-identical to the grammar it replaces, so `references/inline.md` and the three harness agents render the same text as before. No reinstall is needed for existing agents.

## Interface

| Surface                            | Before                                                    | After                                    |
| ---------------------------------- | --------------------------------------------------------- | ---------------------------------------- |
| Runtime fragment                   | `_os/grammar.njk`                                         | `_os/interpreter.njk`                    |
| Include sites                      | 5                                                         | 5, path changed                          |
| Bootstrap workflow                 | `charter`, `steps` cycle, `lint`                          | `spec`, `charter`, `steps` cycle, `lint` |
| Composition authority in authoring | prose bullets in `steps/charter.njk` and `steps/step.njk` | `steps/spec.njk` only                    |
| Bootstrap steps                    | 3                                                         | 4                                        |

Include sites updated: `agents/flywheel/claude.njk`, `agents/flywheel/cursor.njk`, `agents/flywheel/opencode.njk`, `skills/qtm/references/inline.md`, `workflows/bootstrap/charter.njk`.

## Bootstrap workflow

```xml
<workflow>
  <step name="spec" order="1">read the composition spec</step>
  <step name="charter" order="2">write the charter page</step>
  <cycle name="steps" order="3" each="every step in the approved picture" ...>
    <step name="step" order="1">write the step page</step>
  </cycle>
  <step name="lint" order="4">render, check, and pass or send back</step>
</workflow>
```

The `<pages>` block states that the spec step writes nothing and is not part of the loop, so the writer does not create a `steps/spec.md` for it.

## Writing steps

| Page                | Change                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `steps/spec.njk`    | New. The body of `01-spec.md`, starting at `## Control Grammar`, with no frontmatter.                                 |
| `steps/charter.njk` | `<write-grammar>` deleted. Replaced by `<placement>`: the spec read at step 1 is the only authority on control shape. |
| `steps/step.njk`    | `<write-grammar>` deleted. Replaced by `<spec>`: keep this page valid against the spec, repeat nothing it states.     |
| `steps/lint.njk`    | Checks control shape against the spec read at step 1, never against a restatement of it.                              |

Diff: 41 insertions, 68 deletions across 10 tracked files, plus the renamed and new prompt files.

## Tests

`core/prompts.spec.ts`:

- Fragment key `grammar` → `interpreter`; the marker `<cockpit>` is unchanged.
- The workflow test asserts `<workflow>`, that `name="spec"` precedes `name="charter"`, and that all four step pages render.
- The composition test asserts `MUST NOT nest` and `An instance omits what its flow cannot hit` appear in `steps/spec.njk`, and that `MUST NOT nest`, `Guarding`, and `Closure authority` appear in none of `charter`, `step`, `lint`, `references/inline.md`, or the rendered opencode agent.

## Decisions

- Rename, do not rewrite. The runtime fragment is correct for flying; only its name collided with authoring. Its content stays byte-identical so no consumer re-renders differently.
- One authority, one copy. The spec page is a verbatim copy of `01-spec.md` rather than a new text. Trade-off: two copies drift. Accepted until the spec moves into the prompt tree and the doc cites it.
- Lint by reference, not enumeration. The lint names the spec once instead of listing the rules a second time; the rule count no longer grows with the grammar.
- The writing steps drop their rules instead of qualifying them. A qualified restatement under the same vocabulary reintroduces the name collision the split exists to remove.

## Deferred

- Inline steps and the interview's form and scope questions belong to `12-authoring-run-diagnosis.md`.
- `steps/lint.njk:5` requires one page per part, which blocks inline steps. That rule needs its own decision.
- `01-spec.md` remains the source outside the prompt tree. Removing the duplicate copy is a follow-up.

## Verification

```sh
pnpm nx run-many -t build test typecheck lint -p @quantm.io/loop --skip-nx-cache --parallel=1
```

Four targets pass. The test run is 16 suites and 127 tests.
