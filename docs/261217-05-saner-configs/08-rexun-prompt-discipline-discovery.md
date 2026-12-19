# Discovery: rexun's charter discipline held on five techniques

Roots: `R = /Users/ysf/Work/rexun`; rexun workflows at `R/apps/flywheel/src/templates/workflows/`, cited as `<family>/…`; quantm workflows at `.agents/quantm/workflows/`, cited as `<family>/…`.

## Problem

Rexun's flywheel enforced role separation — discovery, implementation, verification, attestation — with no harness permissions. `R/.claude/settings.json` contains one MCP server entry and no allow/deny lists; the only tool-level boundary is a deny on `opendesign_*` (`R/opencode.json:22`). The enforcement lived in charter text, and the charters leaned on repo-level settings their text cited without re-teaching. This page records the techniques that made the text hold, what software work each side covers, and where the settings dependency went in the port.

## Evidence

Five techniques carry the discipline:

- Owner-named bans. A ban states which role owns the work, so the banned agent is redirected rather than restrained: "Probes, pins, harnesses, fixtures, scripts, and CLIs belong to the bench and must not appear in your diff" (`smith/charter.njk:24`); "Never write or update code documentation. `docblock` owns that" (`smith/charter.njk:27`).
- Reading as a role. recon reads; smith receives a dump and is told "Treat the dump as final" (`smith/charter.njk:18`). The writer's charter contains no reading, so the read/write split holds without permissions: "A read with no edit behind it is discovery. Discovery belongs to `recon`, and the dump is the only channel" (`smith/charter.njk:46`).
- Drift tripwires. "When implementation hits a pointer that is wrong, stale, or missing, stop. … Resume `recon` with the exact delta: `expected X, found Y`… Never resolve drift by exploring. Never adapt silently" (`smith/charter.njk:50-53`).
- A named human role. "operator — Reserved: record attestation, halt rulings. Agents MUST NOT improvise it" (`R/apps/flywheel/docs/261207-sdlc-execution/01-spec.md:80-82`).
- Issued closure. "Closure is a condition: every verdict in and no red stands. Foreman signals it" (`01-spec.md:30`); "Bench rounds are limited to three. The third standing red halts the node" (`01-spec.md:31`).

## Coverage by software concern

Role names are pointers into each side's workflow set, not the organizing principle. The port's state is a property of the concern:

| Concern                     | rexun                                                                                                                        | quantm                                                                                                       | State after the port                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| Ask → structured plan       | `raise` (verbatim artifact intake), `architect` (plan and briefs per node)                                                   | `core/spec`, `core/charter`, `core/step`                                                                     | Covered, rebuilt                                              |
| Grounded read before change | `recon`: wiki through `okfs`, enumerated document set, dump artifact                                                         | `lean/code` ground cycle (self-serve, `limit="5"`); `lean/bugfix` trace (tool-gated records, unbounded code) | Covered, unbounded, no escalation channel                     |
| The code change             | `smith`: dump-bounded edits, no commands, no verification code                                                               | `lean/code`: free read, self-verify, self-run                                                                | Covered, fused with the concerns around it                    |
| Independent judgment        | `bench` judges: quality, conformist, blast-radius, reductionist — instruments owned by the judges, report-only, three rounds | `core/eval` (loops by checklist and cost); the hold cycle is self-issued                                     | Partial; no judge issues verdicts on landings                 |
| Landing and concurrency     | `foreman`: file-level serialization, `finalize` provision lands commits and deletes worktrees, closure signal                | `lean/commit`, `lean/pr`; worktree and commit self-managed                                                   | Landing covered; orchestration and the closure signal dropped |
| Failure → diagnosis         | `bugfix`: diagnosis states the fix direction, never applies it                                                               | `lean/bugfix`: record, trace, reproduce, diagnose, write, format                                             | Covered, near 1:1                                             |
| Docs-only maintenance       | `docblock`: docs-only diff, markers preserved, invoked from smith's closure                                                  | none; folded into lean landing duties                                                                        | Dropped as a distinct concern                                 |
| Records → knowledge         | `adrs/*`: compiler, distill, indexer, classify, lint, specs                                                                  | `okf/*`: same pipeline; concepts and domains folded into `distill`                                           | Covered, the faithful port                                    |

The okf pipeline is the faithful port: identical forbidden block (`okf/compiler/charter.njk:8-10` against `adrs/compiler/charter.njk:4-6`) and the fan-out contract relocated from charter to step page (`okf/compiler/steps/compile.njk:11`).

## How the origin's charters played with global settings

The charters cited repo-level settings their text never re-taught:

- Charters cite what the globals own. bugfix's record step writes `adrs/src/<nnnnn>-<slug>/` blind (`bugfix/steps/record.njk`, claim step); `R/CLAUDE.md:255` owns the convention. recon's ground step reads "The wiki through the flywheel `okfs` tool. Never grep, never read files" (`recon/steps/ground.njk:1`); the wiki mandate is global (`R/AGENTS.md:84,99`). The compiler treats `adrs/src/` as immutable pipeline sources (`R/AGENTS.md:100`).
- One rule is echoed rather than cited: architect restates YAGNI verbatim in its forbidden list (`architect/charter.njk:15`; source `R/AGENTS.md:63,70`).
- Globals bind the agents not flying workflows. The phase rules apply to everyday agents: "Discovery … Reading or generating code is forbidden" / "Planning … Code generation is still forbidden" (`R/CLAUDE.md:259-263`). Charters never restate phases; the layers do not overlap.
- Globals supply preconditions. "Run `sh .agents/prepare` until it is green" (`bench/_base.njk:27`); foreman's steering implements the repo's verbatim-relay convention (`R/.agents/skills/steering/SKILL.md:16-17`); routing loads skills by domain before any deliverable (`R/AGENTS.md:13,31-47`).
- The globals were the permission story. Phase rules for the agents around the loops, forbidden blocks for the roles inside them — two layers, no third.

## How ours play with settings

The facts half moved into the product: `docs next` allocates the record folder, `path` resolves roots, `okf` indexes the store. Our charters call tools rather than cite repo conventions, which is why their citations resolve in any repository.

Two echoes of the rexun pattern survive at repo level here: the deterministic discipline ("Zero speculative code … self-justifying island. Delete it.", root `AGENTS.md`) appears as `lean/code`'s charter bans (`lean/code/charter.md:13-19`); the generated-surfaces rule appears as the sync agreements in root `AGENTS.md` and as "Skills are never user-edited by contract" (`04-install-version-design.md:30-34`).

Missing: an equivalent of the phase rules for agents that are not flying workflows. Root `AGENTS.md` carries the routing line once; nothing else binds that population.

## Cost

The single-agent charter carries no tripwires and no delta recipient — when plan and code disagree, `lean/code` reconciles the plan itself ("change the plan here, not the code later", `lean/code/charter.md:40`) instead of escalating an exact delta. And a charter that cites global settings is only half the artifact: the port carried the charter half into a product that had no surface for the settings half, so the dependency was invisible to a port measured by role survival.

## Root cause

The port traded rexun's roster for lean's speed — the techniques that depend on a second recipient (delta channels, issued closure) went with the roster. The facts half of the globals became product tools, so the settings dependency looked satisfied on inspection; the rules half had no product surface, so its absence left nothing to inspect.

## Direction

Open, for the owner: which of the five techniques translate into a single-agent charter — owner-named bans, the operational read definition, and the named human slot translate without a roster; the tripwire form needs a recipient a single agent does not have. And the five discipline rules are this repository's counterpart of rexun's phase rules — they bind the agents around the loops, have a surface here once written into root `AGENTS.md`, and no delivery vehicle to an installing repository (`10-setup-skill-continuation-discovery.md`).
