---
title: 'dev sync retrospective'
description: 'despite a clear ask, the agents assumed a sync direction the design never named — the record of the assumption, two workflow failures requiring investigation, and the restored contract'
---

# Dev sync retrospective

## The ask

> i want a little nx sync script .. just like opencode that will sync only my workflows back to src/prompts/workflows .. so that i can keep developing.

One command. Workflows only. Up, into the seed. The purpose was iteration: edit in the development tree, ship back when ready.

## What happened

The stage 01 flight added a workflows branch to the forward sync. Every `nx opencode` run wrote the seed into `.agents/quantm/workflows`. Always overwrite. No conflict check. Verified: `dx/opencode.ts` line 36, added in `6b427fe`.

The proposal scoped this file as unaffected. The execution added the branch anyway.

The owner's ruling on this record: the agents assumed a second direction — the design named two sync artifacts, and the okfs page names the same two.

## Why the directions differ

Some skills need the OS. A skill embeds the OS runtime, so the installed copy must be the rendered whole. A symlink cannot stand in for the render. Skills sync down, rendered, on every `nx opencode`.

The bundled workflows are a separate track. They are developed in isolation, in the installed tree. Only stable versions ship back. `nx loopback` controls when we ship back.

A down-sync of workflows breaks the track. Every skills sync overwrote live workflow edits in the development tree.

## How it surfaced

The developer ran `pnpm nx opencode @quantm.io/loop` and found the workflow edits at risk. `dx/opencode.ts` line 36 held the branch, added in `6b427fe`, still live in HEAD.

## The handoff failure

Failure one. A `from-context` run prepared the handoff to the working agent. The handoff gave `03-cmds-tables-design.md` one line. The design's settled decisions — the table shape, the resolution boundary, the never-drop rule — did not reach the handoff. The summarizing agent held the understanding. The document dropped it. Investigation required on `.agents/quantm/workflows/adrs/from-context/`.

## The inline over-reach

Failure two. The development flow ran inline — `lean/code`, in the main session, with the ask, the design, and the okfs contract in context. Full context did not restrain the agent. It over-reached into the forward sync. Investigation required on `.agents/quantm/workflows/lean/code/`.

## The quickfix

The developer experience works exactly as advertised. `dx/opencode.ts` returns to skills and the agent. `nx loopback` stays the only writer of `.agents/quantm/workflows`. A fresh clone needs no seed step: the installed tree is committed.

## The investigations

Two failures require investigation:

- `adrs/from-context` — handoff fidelity: a summary that understood the design still omitted it.
- `lean/code` — scope discipline: full context did not prevent over-reach.
