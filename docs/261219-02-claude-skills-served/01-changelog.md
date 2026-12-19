# Changelog

## Claude plans server and agent only

`apps/loop/src/install/plan.ts`:

- `Paths.skill` is optional: undefined when the harness reads skills over the wire.
- The claude branch drops the `skill` entry — no `.claude/skills` copy. A guard comment marks the site: skills are served by the quantm server itself (`main.ts`, `extensions: [skills]`), and claude's client reads them over MCP; the copy only duplicated the served catalog and was never intentional.
- `plan()` adds the skill folder action only when the target defines one.

Opencode and cursor keep the shared `.agents/skills` copy — neither speaks the skills extension as a client, so the folder remains their only delivery path.

`apps/loop/src/install/plan.spec.ts`: the mixed-harness kinds expectation loses claude's skill action; the skills-root test pins one shared skill path and asserts `.claude/skills` never appears; a new spec pins a claude plan to exactly `server, agent, config, workflows`. 183 tests pass; `tsc --noEmit` clean.

## Why

The server serves the rendered bundled skills over MCP via `SkillsExtension.load(memorySkillFiles(...), { prefix: 'quantm' })` — the same files the installer copied. For a harness that speaks the extension as a client, the copy was redundant at best and a stale-catalog hazard at worst: an old folder copy shadowing the served skills.
