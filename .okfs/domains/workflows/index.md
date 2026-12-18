---
type: Domain
title: Workflows
description: writing, authoring and configuring workflows
donts: Not about how workflows are served or consumed.
timestamp: 2026-12-18
---

# Workflows

> writing, authoring and configuring workflows

## Problem

Agents drift in long sessions because instructions arrive all at once, and recency bias lets the latest context dominate. The failure modes: cold starts rebuild context from scratch; lossy compaction follows generic harness rules; context rot accumulates noise until the agent drifts and hallucinates. Context gravity grows the output that feeds the rot; prompt gaming: agents rush a long step-by-step prompt, completing steps instead of solving the problem. A workflow is the control mechanism that turns that bias into control: the engine hides future steps and feeds them one at a time. This domain's problem: a flyable workflow must come from what the repository already has or from one interview in the user's own words.

## Subsystems

- [Authoring](authoring.md) (subsystem): the writing path and the template substrate workflows are authored in.
- [Recipes](recipes.md) (subsystem): the deterministic recipes: lean discipline, pull requests, step commands, probes, and loop evaluation.
