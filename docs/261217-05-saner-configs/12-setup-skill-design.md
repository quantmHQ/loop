# Design: the setup skill writes the repository guide

## Context

The install experience splits the work: `npx -y --install` places only the skills, and the setup skill (`qtm setup`) owns the rest — workflows, project setup, later updates (`03:5`). `04` designed the marker and left the skill undesigned; `10` carried the open decision. This page closes it.

The gap is activation, not installation. `npx` places a server entry, a router skill, workflows, and a version marker. The charters are self-contained (`11`) and the tools own the facts. What no surface tells the installing repository is the one sentence that makes the install pay: route loop-shaped work through `qtm`. An install without a repo-level guide ships loops that receive no commissions (`11`).

## Decision

The setup skill writes one rules block into the repository's guide file. The installer's only change is one printed line: `next: qtm setup`. The agent writes the block; nothing deterministic touches the guide.

## The block

Rules only, ~5 lines, between exact begin/end markers:

- one sentence of what quantm is
- route loop-shaped work through `qtm`
- installed surfaces are generated; never hand-edit them — skills reinstall on update by contract (`04:30-34`), so a hand edit is data loss
- read records through the tools
- records are append-only

This is the rules half of rexun's repo guide (`09`) minus the facts that became tools and the phase rules that became charter rules. Nothing else earns a line.

The block text ships inside the reference; `same` and `conflict` match the repository's block against that text. No separate artifact carries it.

## The flow

Agent-side, ask-before-write. One home file: `AGENTS.md` if present, else `CLAUDE.md`, else create `AGENTS.md`. Both present: one question, the user picks. Never write both — two files is a drift engine maintained forever.

| State      | Detection                              | Action                                                                               |
| ---------- | -------------------------------------- | ------------------------------------------------------------------------------------ |
| `new`      | no block between the markers           | append the block                                                                     |
| `same`     | block matches the shipped text exactly | say so, stop                                                                         |
| `conflict` | block differs                          | show both, one question: keep the repository's text or replace with the shipped text |

The guide file is user property: on `conflict` the repository's text stands unless the owner chooses the shipped one. Either answer ends the flow; no second question. The states reuse the installer's vocabulary, so the report reads uniform next to what `plan.ts` already prints.

The reference is `apps/loop/src/prompts/skills/qtm/references/setup.md`, reached through one index row in the router's `SKILL.md`. `qtm setup` is a named reference; the router's existing named-reference discipline handles it — no new routing concept. The bundle source is the authored surface; the reference renders down with the skills sync.

Workflow install and update keep their settled `07` shape — the two shell lines plus agent judgment. The guide was the undesigned piece; it is now one reference file.

## Boundaries

- No deterministic guide-writer in the installer. `AGENTS.md` is user property the agent appends to; appending from a shell script is coercion — the exact thing the product refuses.
- No per-harness guide variants. One home file, chosen by detection at run time.
- No block versioning, no resolver for the block, no doctor, no uninstall. The three-way resolver was cut for workflows (`06:5`); rebuilding it for a ten-line block is a self-justifying island. Exact string match is the whole mechanism. Rules change rarely; re-running setup catches drift on demand.
- No facts section in the block. Tools own facts, the router owns mechanics, the charters own the loops' rules.

## Open questions

- `AGENTS.md` vs `CLAUDE.md` precedence per harness — resolves at run time by detection, not in this design.
- Unvalidated until a setup skill flies against real installed trees (`06:25`); a dogfood run in a scratch repo is the test.

## Assumption

Setup runs inside a harness, per the marker's "an agent acts next" (`06:22`). Bare setup is the same flow minus the harness; nothing to rework.
