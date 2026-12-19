# Retrospective: the marker holds, the machinery goes

## Verdict

The read side described in [05-install-version-design-changelog.md](05-install-version-design-changelog.md) — `tree.ts` and the three-way resolver in `plan.ts` — is over-engineering against the direction proposed in [04-install-version-design.md](04-install-version-design.md). The marker and the config relocation hold. The machinery is debt: two files of planning logic with no consumer outside the change it landed with, carried across harness support and an auto-publishing release line.

## What was built

- `apps/loop/src/install/tree.ts` — materializes the marked version's workflow tree in-process (`npm pack` + `tar`)
- `apps/loop/src/install/plan.ts` — the workflows copy planned per file through an injected resolver: absent installs, baseline pulls forward, anything else keeps as a user override
- `run.ts` force plumbing, `stamped`/`marked` helpers in `sources.ts`, and spec coverage in `plan.spec.ts`

## Why it fails the direction

- The design names its consumer: a versioned install flow that reads the marker as its baseline, agent-side. The implementation re-hosted the flow inside the installer — the one place that cannot run it as written, and so had to wrap it in TypeScript.
- The pointer needs two shell lines: `npm pack @quantm.io/loop@<marked>` and an extraction of `package/dist/prompts/workflows`, diffed against `.agents/quantm/workflows`. Matches pull forward; anything else is the user's and stays.
- The resolution hierarchy — project over machine, the bundle never — exists so consumers can override. Update only has to refuse to clobber an edit; a diff answers that where it stands. The resolver parameter re-decides it inside the planner, a second copy of the same judgment.
- Every line in `apps/loop/src/install/` is shared surface across three harnesses and a release that publishes on every push to `main`. Maintenance machinery nothing calls is the debt the strict-YAGNI litmus test names: deleting `tree.ts` breaks only code from the same change — scaffolding, not a system.

## What holds

- `[install] version` — the minimal marker: written at install time, a pointer for the LLM that acts next.
- The config relocation — `quantm.toml` at the project root, `~/.config/quantm/config.toml` for the user: authored state out of the generated directory, visible where adoption and debugging start.
- Setup scripts are out of scope for now. When the setup skill lands, its prompt carries the two shell lines and the classification rule, and refines user workflows from what the shipped recipes provide.
- Hypothesis: the pointer plus the classification rule is all the update flow needs. Unvalidated until a setup skill flies against real installed trees.

## Disposition

| Artifact                             | Verdict             | Reason                                                                                            |
| ------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------- |
| `tree.ts`                            | cut                 | In-process materialization of what two shell lines produce; no consumer outside the landed change |
| `plan.ts` three-way resolver         | cut                 | The update judgment belongs to the agent-side flow; the installer returns to plain copying        |
| `tree.ts`/`plan.ts` specs            | cut with their code | Specs do not outlive the behavior they pin                                                        |
| `sources.ts` `stamped`/`marked`      | keep, minimal       | The write side stays installer-owned until setup supersedes it                                    |
| `[install]` stamp, config relocation | keep                | The starting direction: a pointer the next agent reads, a config at the root where it looks       |

## Rule

- Land the pointer; let the consumer define the machinery.
- When a design names an agent as its consumer, agent-executable shell does not get a wrapper.
- Scaffolding does not land: deletion that breaks only code of the same change is scaffolding.
