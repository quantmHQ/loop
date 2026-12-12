---
title: Runtime Authority in Authoring
description: Retrospective of a fix proposal that reused the runtime grammar as the authoring instruction
---

## Symptom

The first fix proposal reused the runtime grammar as the authoring instruction. It restated the flying grammar's tags in the writing steps, kept `_os/grammar.njk` in the bootstrap charter, and named the missing artifact "the grammar" — the same word for the artifact that was present and the artifact that was absent.

Each revision changed the text and left the condition in place.

## Traced path

No file changed in the proposal, so the evidence is its text against the files it cited.

- It opened `_os/grammar.njk:1-22` and the unified example in `docs/20261210-01-control-grammer/01-spec.md`.
- It wrote "the writer only ever received the grammar". The writer had received a grammar: the runtime one, included at `workflows/bootstrap/charter.njk:46`.
- It put an XML skeleton under `<grammar>` in `workflows/bootstrap/steps/charter.njk:13-21`. The write path then held a grammar, and no name separated the two.
- It proposed `name` and `order` as additions to `01-spec.md`. The spec already carries both in its example, so the proposal treated the authority as a document to patch.
- It left `{% include '_os/grammar.njk' %}` in `workflows/bootstrap/charter.njk`. The writer still read the flying rules while composing.
- After the correction it moved the composition rules into the writing steps and still called them "the grammar".
- Each revision changed the text and left the name in place.

## Root cause

The authoring path has no naming authority. Two artifacts with different authority share one word:

- `_os/grammar.njk` — runtime authority: how to fly a loop.
- `docs/20261210-01-control-grammer/01-spec.md` — authoring authority: how to compose a loop.

No name in the path states which is which. A prose instruction ("read the grammar, then write the workflow") cannot disambiguate: both artifacts answer to "grammar", and the path contains only the first.

### Why agents conflate

An agent resolves a name to the artifact present in its path. In this session the proposal did that: it read the one grammar in the path and reused it. The runtime grammar teaches flying as a complete instruction, and nothing in its text marks it as unusable for authoring. The composition spec was absent, so nothing competed with it.

A prose disclaimer does not repair this. The proposal added prose under the same name, so the name kept resolving to the same file. Only a distinct name changes the resolution: `interpreter` for flying, `spec` for composing.

## Fix direction

- `_os/grammar.njk` becomes `_os/interpreter.njk`. The content does not change. The five include sites follow the rename: three agent templates, `skills/qtm/references/inline.md`, and `workflows/bootstrap/charter.njk`.
- `workflows/bootstrap/steps/spec.njk` carries `01-spec.md` verbatim. It is the only composition authority in the authoring path.
- The bootstrap workflow gains the `spec` step first. The two writing steps drop their `<write-grammar>` blocks and point at the spec.
- The lint checks composition against the spec, not against a restatement.

Scale: one rename, one page, five includes, two step rewrites, one test change. No engine change.

## Outside-scope findings

- The run's nine-plan failure is a different bug with its own retrospective. This document covers only the proposal that followed it.
- `workflows/bootstrap/charter.njk:34-44` still describes the charter as "steps in order, one line each". That prose shape invites prose control.
- The interview never asks the workflow form or the scope. Both belong to the interview, not the writer.
- `steps/lint.njk` requires one page per part. That rule blocks inline steps and needs its own decision.
- The writing steps restate the spec's rules in prose. That restatement is what let the proposal keep the word "grammar".
