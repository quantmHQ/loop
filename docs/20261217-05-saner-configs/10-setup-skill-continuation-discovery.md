# Discovery: the setup skill is the undesigned half of the install

## Problem

`npx -y --install` places the skills; the setup skill (`qtm setup`) owns the rest — installing workflows, helping set up a project, and later pulling workflow updates (`03-install-version-discovery.md:5`). This record designed the marker half of that handshake (`04-install-version-design.md`) and cut the deterministic update machinery (`06`, `07`). The skill half is designed nowhere: `skills/references/setup.md` appears in no page of this record, and neither does per-repo `agents.md` or `claude.md`.

## Evidence

Settled by this record: config relocation to `<root>/quantm.toml` (`02-saner-configs-design.md:5,8`); the `[install]` marker as "the minimal marker: written at install time, a pointer for the LLM that acts next" (`06-install-version-retrospective.md:22`); the installer returns to plain copying — "any file that differs from it is a conflict that only `--force` overwrites" (`07-install-version-retrospective-changelog.md:5`).

Cut: "the read side … `tree.ts` and the three-way resolver in `plan.ts` — is over-engineering" (`06:5`); "update judgment returns to the agent-side flow the design named; the two shell lines stay agent-executable shell" (`07:5`).

The update flow the record leaves: "`npm pack @quantm.io/loop@<marked>` and an extraction of `package/dist/prompts/workflows`, diffed against `.agents/quantm/workflows`. Matches pull forward; anything else is the user's and stays" (`06:16`).

Open per the record: the update command's name; skills on update — "Skills are never user-edited by contract, which leans reinstall" (`04:30-34`); whether the marker needs more than `version`. The record marks its own hypothesis unvalidated: "Unvalidated until a setup skill flies against real installed trees" (`06:25`).

## Cost

The repo-level rules have no delivery vehicle. At rexun the repo guide carried the facts (folders, wiki) and the rules (pre-read, phase gates) — see `09-rexun-repo-wiring-discovery.md`. The port moved the facts into the tools and left the rules: read records through the tools, records are append-only, lazy work, no coercion, route work through qtm. An install without a repo-level guide still functions — the skills relay, the charters carry their own boundaries. What it loses is routing: no instruction sends loop-shaped work to the installed loops, and nothing stops an everyday agent from bypassing them.

## Root cause

The record scoped itself to the marker by design — "This record designs the marker, not the skill" (`04:5`) — and the skill was deferred before its repo-facing half was named.

## Direction

Open, for the owner: does the setup skill write the repo-level guide — the five discipline rules — into the target repository's `agents.md` or `claude.md` as part of project setup? The marker already assumes an agent acts next; writing the guide is within that agent's reach. The internal counterpart is the fold gate: agent-side judgment at both boundaries, nothing deterministic on either side.
