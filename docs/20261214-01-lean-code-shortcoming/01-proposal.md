---
title: The lean/code shortcoming — over-asking is handled; under-specifying is not
description: 'Close the missing branches and criteria in the lean/code workflow'
---

# The lean/code shortcoming: over-asking is handled; under-specifying is not

## The flow and its premise

`lean/code` is a loop that changes code. One charter, one page per step: `scope`, `ladder`, `plan`, `enrich`, `reach`, `write`, `sanity`, `one-test`, `report`. The shape of the loop is the shape of the engine it runs on, and the engine exists because long agent work fails in known ways: a new session holds the wrong context; compaction filters by harness rules, not by what the job requires; the longer a session runs, the more noise it carries; and a long prompt with step-by-step instructions gets gamed, because the agent optimizes for the next step instead of the current one.

The engine answers with one move: the charter loads whole at entry, each step page loads when its step starts, and the worker holds nothing else. The worker flies blind to the next step, so there is nothing to game. Fresh instructions arrive at the exact moment of work, and the freshest instructions are the ones an LLM obeys.

The charter teaches the world the loop operates in: what is allowed, what is forbidden, and the purpose that justifies it. It names the steps and their order. Each page carries everything its step needs, and nothing about any other step.

The loop's own disciplines, stated so the gaps below can be judged against them:

- **The ladder.** Seven rungs, first one that holds wins: skip it, reuse the codebase, standard library, platform, installed dependency, one line, minimum code. It rules over-asking: anything nobody asked for gets skipped and named.
- **The pairing.** Leanness is never allowed to travel alone. Every cut rule pairs with a keep rule: validation at trust boundaries, data-loss handling, security, accessibility, calibration, and anything the user asked for are never cut. And code cutting always pairs with test discipline: leanness without its paired test degrades safety, because the pressure to shrink a diff is exactly the pressure that drops a guard.
- **Correspondence.** A test counts only when its case is the use case the change adds or the edge case the change fixes. A test that passes but exercises different behavior is decoration, and decoration is what makes suites lie.
- **The contract form.** A known limit gets a comment in a fixed form: the limit, and when to upgrade. A convention without a fixed form is prose, and prose cannot be found by a tool.

## Problem

Against those disciplines, four gaps stand. Each is stated with the event that exposed it and the rule that would have closed it.

### One. Vague requests build at full size

The ladder rules over-asking: "does it need to exist" skips anything nobody asked for, and the skip names what was left out. But under-specifying has no rule. A request like "build me a rate limiter" routes to rung one, and every part of it is the ask: nothing is skippable, so nothing is skipped. The loop builds at full size against a request that named no surface at all.

The missing rule is small: a vague request gets the smallest version that does the core job. What makes it dangerous is visibility. The writer decides what the core job is, and if that decision stays inside the writer, the user cannot see what was built versus what was left. The fix therefore pairs a default with a disclosure: the smallest version is built, and the report names what a fuller build would have contained.

### Two. The test gate has a shape hole

The test guard fires on new logic with a branch, a loop, a parser, money, or security. The list is shape-based, and a whole new script can contain none of those shapes: a flat migration runner, a config generator, a report formatter. Such a script closes with no test, legally.

The gate also leaves its own boundary implied. "Non-trivial logic needs a test" tells the worker that trivial changes skip, but nothing states where trivial ends. Two workers infer two lines.

The first-principles fix has two halves, and they only work paired. Widen the trigger to include a whole new script or app. State the exemption flat: trivial changes need none. And keep the gate honest by the correspondence rule: widening what must be tested does not license coverage theater, because a test only counts when its case is the use case added or the edge case fixed. The pressure to skip is answered by making the test cheap and pointed, not by exempting more code.

### Three. The limit comment is paraphrase, not contract

The write step says known limits get a comment that names the limit and when to upgrade. The instruction is right and the form is missing. Without a fixed form, two things fail. A limit marker cannot be told apart from any other comment that uses the word, so no tool, lint, or refinement pass can mechanically collect the loop's known debts. And each worker phrasing drifts: the same limit reads differently in every file it marks.

The first-principles fix: a contract has a form. `shortcut: <limit>, <when to upgrade>` — one template, greppable, so the loop's deferred work is as findable as its bugs.

### Four. The flow declines; it never offers

When rung one holds, `stop_skip` ends the lane: it names what nobody asked for and halts. That is the settled design, and single intensity is part of it: the loop has no modes. The gap is narrower than it looks. The loop can decline, but it cannot offer. When a smaller option existed, the user never hears of it, because the only surface that could carry the information, the report, is not required to state it.

The fix keeps the halt and adds the surface: the report line states what was built and what a smaller build would have been. The decision stays with the user, where it belongs, at zero cost to the single-intensity design.

## The shortening behind all four

One pattern produces every gap. The loop is strict where it was ruled and silent where it was not. Over-asking got ruled, so over-asking is handled. The test boundary, the limit form, the vague-request default, and the offer never got ruled, so each is inferred by whoever is flying. An agent system does not leave its contracts implied: whatever the flow must decide, the flow must state, in a form a worker and a tool can both hold.

## Appetite

One `kind: refine` pass over `lean/code`, plus a `write.md` touch.

## Solution

- **ladder, rung 1** gains the vague-request default: a vague request gets the smallest version that does the core job, and the report states what a fuller build would have contained.
- **charter, the test guard** gains _or a whole new script or app_, and states the exemption flat: trivial changes need none.
- **write.md / shortcut** carries the exact form: `shortcut: <limit>, <when to upgrade>`.
- **stop_skip stays a halt**, and the report line gains the smaller-build disclosure.

## Rabbit holes

- **Scoping invention.** The vague-request default lets the writer decide what the core job is. Guard: the report names what was built and what was left, every time.
- **Test inflation.** A wider trigger invites coverage theater. Guard: the correspondence rule. A test whose case is not the added use case or the fixed edge does not count.
- **Template drift.** The shortcut form can drift back into paraphrase. Guard: the template is the only form on the page.
- **Intensity creep.** The offer of smaller builds invites modes. Guard: it is one report line, not a mode.

## No-gos

- No levels, no intensity settings.
- No engine changes. This is a `kind: refine` pass and one page touch.
