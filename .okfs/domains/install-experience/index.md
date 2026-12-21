---
type: Domain
title: Install Experience
description: the install experience of the harness — capability survey, install UX, installed content, the setup handoff, the dev sync, the published bin, and the plugin mirror
donts: Not about authored workflows, not about control-plane runtime semantics, not about knowledge graphs.
timestamp: 2026-12-21
---

# Install Experience

> the install experience of the harness — capability survey, install UX, installed content, the setup handoff, the dev sync, the published bin, and the plugin mirror

## Problem

Installing the loop package into an agent harness means placing three coupled artifacts: the MCP server entry, the caller's skill, the worker's agent. Each harness stores them in different files, with different schemas and different abilities to scope one to the other. The three are one unit: a caller with no agent cannot send work anywhere, so a partial install strands half the caller–agent pair. Hand placement drifts: an entry collides with harness-managed content, and a plain JSON editor destroys a comment-bearing config file. The repository's harness needs them at development time; a raw copy delivers unrendered Nunjucks templates and a symlink write corrupts build output in `dist`.

## Subsystems

- [Installer](installer.md) (subsystem): the wizard that installs the three-artifact unit — detection, two questions, the write rules, the Done report, and the exit contract.
- [Installed Content](installed-content.md) (subsystem): what an install places and how it resolves — the workflows homes, the install marker, and the setup handoff.
- [Dev Sync](dev-sync.md) (subsystem): the development pipeline — build-and-links rendering, the up-edge loopback, the manifest, the status report, and the release mirrors (the plugin and the published bin).
